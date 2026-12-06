import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../../lib/client/api";
import { invalidateLearnerCache, loadLearner } from "../../lib/client/learner";

function jsonResponse(data: unknown, ok = true) {
  return new Response(JSON.stringify({ data }), {
    status: ok ? 200 : 401,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  invalidateLearnerCache();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("caches loadLearner across page transitions and invalidates on state mutations", async () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/me")) {
      return jsonResponse({ id: "u1", displayName: "Ali", avatarKey: null, authMode: "otp" });
    }
    if (url.endsWith("/me/progress")) {
      return jsonResponse({
        needsReview: [],
        subject: { id: "u1", kind: "user" },
        lessons: [],
        currentLesson: "de-01",
        lastActivity: null,
        selectedContext: null,
        activityDays: [],
        exercises: [],
      });
    }
    return jsonResponse({ saved: true });
  });
  vi.stubGlobal("fetch", fetchMock);

  await loadLearner();
  expect(fetchMock).toHaveBeenCalledTimes(2);

  // Second navigation reads from cache without network roundtrips.
  await loadLearner();
  expect(fetchMock).toHaveBeenCalledTimes(2);

  // Non-invalidating mutation (drafts) keeps the cache intact.
  await api("/drafts", "PUT", { value: "x" });
  expect(fetchMock).toHaveBeenCalledTimes(3);
  await loadLearner();
  expect(fetchMock).toHaveBeenCalledTimes(3);

  // State-changing mutation invalidates the cache.
  await api("/attempts", "POST", { stageId: "s1" });
  expect(fetchMock).toHaveBeenCalledTimes(4);
  await loadLearner();
  expect(fetchMock).toHaveBeenCalledTimes(6);

  // Explicit force refresh bypasses cache.
  await loadLearner({ force: true });
  expect(fetchMock).toHaveBeenCalledTimes(8);
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function progressPayload(id: string) {
  return {
    needsReview: [],
    subject: { id, kind: "user" },
    lessons: [],
    currentLesson: "de-01",
    lastActivity: null,
    selectedContext: null,
    activityDays: [],
    exercises: [],
  };
}

it("bypasses stale in-flight fetches when loadLearner({ force: true }) runs concurrently", async () => {
  const firstMe = deferred<Response>();
  const secondMe = deferred<Response>();
  let meCall = 0;

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/me")) {
        meCall += 1;
        return meCall === 1 ? firstMe.promise : secondMe.promise;
      }
      if (url.endsWith("/me/progress")) {
        return jsonResponse(progressPayload("u1"));
      }
      return jsonResponse({ saved: true });
    }),
  );

  const stalePromise = loadLearner();
  const forcedPromise = loadLearner({ force: true });

  secondMe.resolve(
    jsonResponse({ id: "u1", displayName: "New", avatarKey: null, authMode: "otp" }),
  );
  const forcedResult = await forcedPromise;
  expect(forcedResult.user?.displayName).toBe("New");

  firstMe.resolve(
    jsonResponse({ id: "u1", displayName: "Old", avatarKey: null, authMode: "otp" }),
  );
  await stalePromise;

  const cachedResult = await loadLearner();
  expect(cachedResult.user?.displayName).toBe("New");
});

it("discards stale in-flight responses if invalidateLearnerCache() runs before completion", async () => {
  const firstMe = deferred<Response>();
  let meCall = 0;

  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/me")) {
      meCall += 1;
      if (meCall === 1) return firstMe.promise;
      return jsonResponse({
        id: "u1",
        displayName: "Fresh",
        avatarKey: null,
        authMode: "otp",
      });
    }
    if (url.endsWith("/me/progress")) {
      return jsonResponse(progressPayload("u1"));
    }
    return jsonResponse({ saved: true });
  });
  vi.stubGlobal("fetch", fetchMock);

  const pending = loadLearner();
  invalidateLearnerCache();

  firstMe.resolve(
    jsonResponse({ id: "u1", displayName: "Stale", avatarKey: null, authMode: "otp" }),
  );
  await pending;

  const fresh = await loadLearner();
  expect(fresh.user?.displayName).toBe("Fresh");
  expect(meCall).toBe(2);
});

it("loads returning guests in parallel without calling /guest/bootstrap when identity hint is present", async () => {
  const store = new Map<string, string>([["shish:has-identity", "1"]]);
  vi.stubGlobal("window", {
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  });

  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/me")) {
      return new Response(
        JSON.stringify({ error: { code: "AUTHENTICATION_REQUIRED" } }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.endsWith("/me/progress")) {
      return jsonResponse({
        ...progressPayload("guest-1"),
        subject: { id: "guest-1", kind: "guest" },
      });
    }
    return jsonResponse({ guestId: "should-not-run" });
  });
  vi.stubGlobal("fetch", fetchMock);

  const learner = await loadLearner();
  expect(learner.kind).toBe("guest");
  expect(learner.scope).toBe("guest-1");
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(
    fetchMock.mock.calls.some(([url]) => String(url).includes("/guest/bootstrap")),
  ).toBe(false);
});
