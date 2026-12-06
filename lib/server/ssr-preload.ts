import { sql } from "drizzle-orm";
import { db } from "./db";
import { optionalIdentity } from "./identity";
import { profile } from "./profile";
import { subjectProgress } from "./progress-query";
import { lessonPublic } from "./content";
import { ContentError, type Subject } from "./errors";
import { resumePath } from "../client/resume-path";
import type { Learner, LessonDTO, ProgressDTO } from "../contracts/experience";

export type CookieReader = {
  get(name: string): { value: string } | undefined;
};

function cookieRequest(store: CookieReader): {
  request: Request;
  hasIdentityCookie: boolean;
} {
  const pairs: string[] = [];
  const session = store.get("shish_session")?.value;
  const guest = store.get("shish_guest")?.value;
  if (session) pairs.push(`shish_session=${session}`);
  if (guest) pairs.push(`shish_guest=${guest}`);
  const request = new Request("http://localhost", {
    headers: pairs.length ? { cookie: pairs.join("; ") } : undefined,
  });
  return { request, hasIdentityCookie: pairs.length > 0 };
}

function normalizeProgress(
  raw: Awaited<ReturnType<typeof subjectProgress>>,
): ProgressDTO {
  const last = raw.lastActivity as {
    lesson_id?: unknown;
    stage_id?: unknown;
    source_route?: unknown;
  } | null;
  const selected = raw.selectedContext as {
    lesson_id?: unknown;
    stage_id?: unknown;
  } | null;

  return {
    needsReview: raw.needsReview.map(String),
    subject: raw.subject,
    lessons: raw.lessons,
    currentLesson: raw.currentLesson,
    lastActivity: last?.lesson_id
      ? {
          lesson_id: String(last.lesson_id),
          stage_id: last.stage_id ? String(last.stage_id) : null,
          ...(last.source_route
            ? { source_route: String(last.source_route) }
            : {}),
        }
      : null,
    selectedContext: selected?.lesson_id
      ? {
          lesson_id: String(selected.lesson_id),
          stage_id: String(selected.stage_id ?? ""),
        }
      : null,
    activityDays: raw.activityDays,
    exercises: raw.exercises.map((ex) => ({
      stageId: String(ex.stageId),
      earnedFraction: ex.earnedFraction,
      bestFullScore: ex.bestFullScore,
      lastFullScore: ex.lastFullScore,
    })),
  };
}

async function loadLearnerForSubject(subject: Subject): Promise<Learner> {
  const [user, rawProgress] = await Promise.all([
    subject.kind === "user"
      ? profile(subject.id).catch((error) => {
          if (error instanceof ContentError && error.status === 401) {
            return null;
          }
          throw error;
        })
      : Promise.resolve(null),
    subjectProgress(subject),
  ]);
  const progress = normalizeProgress(rawProgress);
  return {
    kind: user ? "user" : "guest",
    user: user
      ? {
          id: String(user.id),
          displayName: String(user.displayName ?? ""),
          avatarKey: user.avatarKey ? String(user.avatarKey) : null,
          authMode: String(user.authMode ?? "otp"),
        }
      : null,
    scope: user ? String(user.id) : subject.id,
    progress,
  };
}

export async function preloadEntryState(store: CookieReader): Promise<{
  redirectPath: string | null;
  skipInitialFetch: boolean;
}> {
  const { request, hasIdentityCookie } = cookieRequest(store);
  if (!hasIdentityCookie) {
    return { redirectPath: null, skipInitialFetch: true };
  }
  try {
    const subject = await optionalIdentity(request);
    if (!subject) {
      return { redirectPath: null, skipInitialFetch: true };
    }
    const activity = await db.execute(
      sql`SELECT lesson_id,stage_id,source_route FROM last_activity WHERE subject_id=${subject.id} LIMIT 1`,
    );
    const row = activity.rows[0] as
      | { lesson_id?: unknown; stage_id?: unknown; source_route?: unknown }
      | undefined;
    if (row?.lesson_id) {
      return {
        redirectPath: resumePath({
          currentLesson: String(row.lesson_id),
          lastActivity: {
            lesson_id: String(row.lesson_id),
            stage_id: row.stage_id ? String(row.stage_id) : null,
            ...(row.source_route
              ? { source_route: String(row.source_route) }
              : {}),
          },
        }),
        skipInitialFetch: false,
      };
    }
    return { redirectPath: null, skipInitialFetch: true };
  } catch {
    return { redirectPath: null, skipInitialFetch: false };
  }
}

export async function preloadLearner(
  store: CookieReader,
): Promise<Learner | null> {
  const { request, hasIdentityCookie } = cookieRequest(store);
  if (!hasIdentityCookie) return null;
  try {
    const subject = await optionalIdentity(request);
    if (!subject) return null;
    return await loadLearnerForSubject(subject);
  } catch {
    return null;
  }
}

export async function preloadClassroomState(
  lessonId: string,
  store: CookieReader,
): Promise<{
  initialLearner: Learner | null;
  initialLesson: LessonDTO | null;
}> {
  const { request, hasIdentityCookie } = cookieRequest(store);
  if (!hasIdentityCookie) {
    return { initialLearner: null, initialLesson: null };
  }
  try {
    const subject = await optionalIdentity(request);
    if (!subject) {
      return { initialLearner: null, initialLesson: null };
    }
    const [initialLearner, initialLesson] = await Promise.all([
      loadLearnerForSubject(subject),
      lessonPublic(lessonId, subject).catch((error) => {
        if (error instanceof ContentError) return null;
        throw error;
      }),
    ]);
    return { initialLearner, initialLesson };
  } catch {
    return { initialLearner: null, initialLesson: null };
  }
}
