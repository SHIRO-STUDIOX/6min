import type { LessonDTO } from "../contracts/experience";
import { getLearnerCacheEpoch } from "./learner-cache";

const LESSON_CACHE_TTL_MS = 30_000;

type LessonCacheEntry = {
  value: LessonDTO;
  at: number;
  epoch: number;
};

const lessonCache = new Map<string, LessonCacheEntry>();

function cacheKey(lessonId: string, scope?: string): string {
  return `${scope ?? "anon"}:${lessonId}`;
}

export function getCachedLesson(
  lessonId: string,
  scope?: string,
): LessonDTO | null {
  const key = cacheKey(lessonId, scope);
  const entry = lessonCache.get(key);
  if (!entry) return null;
  if (
    entry.epoch !== getLearnerCacheEpoch() ||
    Date.now() - entry.at >= LESSON_CACHE_TTL_MS
  ) {
    lessonCache.delete(key);
    return null;
  }
  return entry.value;
}

export function setCachedLesson(
  lessonId: string,
  value: LessonDTO,
  scope?: string,
  epoch = getLearnerCacheEpoch(),
): void {
  if (epoch !== getLearnerCacheEpoch()) return;
  lessonCache.set(cacheKey(lessonId, scope), {
    value,
    at: Date.now(),
    epoch,
  });
}
