import { api } from "./api";
import {
  getCachedLearner,
  getLearnerCacheEpoch,
  hasIdentityHint,
  invalidateLearnerCache,
  setCachedLearner,
  setIdentityHint,
} from "./learner-cache";
import type { Learner, ProgressDTO } from "../contracts/experience";

let pending: Promise<Learner> | null = null;

export { invalidateLearnerCache };

export function loadLearner(options?: { force?: boolean }): Promise<Learner> {
  const force = Boolean(options?.force);
  if (!force) {
    const cached = getCachedLearner();
    if (cached) return Promise.resolve(cached);
  }
  if (force) {
    invalidateLearnerCache();
    pending = null;
  }
  if (!pending) {
    const startEpoch = getLearnerCacheEpoch();
    const request = buildLearner()
      .then((learner) => {
        if (getLearnerCacheEpoch() === startEpoch) {
          setCachedLearner(learner);
          setIdentityHint(true);
        }
        return learner;
      })
      .finally(() => {
        if (pending === request) pending = null;
      });
    pending = request;
  }
  return pending;
}

function isAuthError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.message === "AUTHENTICATION_REQUIRED" ||
      error.message === "IDENTITY_REQUIRED")
  );
}

async function buildLearner(retry = false): Promise<Learner> {
  if (hasIdentityHint()) {
    const [meResult, progressResult] = await Promise.allSettled([
      api<NonNullable<Learner["user"]>>("/me"),
      api<ProgressDTO>("/me/progress"),
    ]);

    if (
      meResult.status === "rejected" &&
      !isAuthError(meResult.reason)
    ) {
      throw meResult.reason;
    }

    const user = meResult.status === "fulfilled" ? meResult.value : null;
    if (progressResult.status === "fulfilled") {
      const progress = progressResult.value;
      const scope = user?.id ?? progress.subject.id;
      if (
        (user && progress.subject.id === user.id) ||
        (!user && progress.subject.kind === "guest")
      ) {
        return { kind: user ? "user" : "guest", user, scope, progress };
      }
      if (!retry) return buildLearner(true);
      throw new Error("AUTHENTICATION_REQUIRED");
    }

    if (!isAuthError(progressResult.reason)) {
      throw progressResult.reason;
    }
    setIdentityHint(false);
  }

  let user: Learner["user"] = null;
  try {
    user = await api<NonNullable<Learner["user"]>>("/me");
  } catch (error) {
    if (
      !(error instanceof Error) ||
      error.message !== "AUTHENTICATION_REQUIRED"
    )
      throw error;
  }
  const guest = user
    ? null
    : await api<{ guestId: string }>("/guest/bootstrap", "POST");
  const scope = user?.id ?? guest!.guestId;
  const progress = await api<ProgressDTO>("/me/progress");
  if (progress.subject.id !== scope) {
    if (!retry) return buildLearner(true);
    throw new Error("AUTHENTICATION_REQUIRED");
  }
  return { kind: user ? "user" : "guest", user, scope, progress };
}
