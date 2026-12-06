import { afterEach, expect, it } from "vitest";
import { invalidateLearnerCache } from "../../lib/client/learner-cache";
import { getCachedLesson, setCachedLesson } from "../../lib/client/lesson-cache";
import type { LessonDTO } from "../../lib/contracts/experience";

function fakeLesson(id: string): LessonDTO {
  return {
    id,
    sequenceNumber: 1,
    title: "Lesson",
    currentRevisionId: `${id}-v1`,
    demoOnly: true,
    progress: { videoCredited: false, lessonScore: 0 },
    video: {
      assetId: `${id}-video`,
      url: "/demo/sample.mp4",
      durationMs: 1000,
      captionsUrl: "/demo/synthetic.vtt",
    },
    stages: [],
  };
}

afterEach(() => {
  invalidateLearnerCache();
});

it("caches lessons per subject scope and invalidates when learner cache invalidates", () => {
  const lesson = fakeLesson("de-01");
  setCachedLesson("de-01", lesson, "scope-a");

  expect(getCachedLesson("de-01", "scope-a")).toEqual(lesson);
  expect(getCachedLesson("de-01", "scope-b")).toBeNull();

  invalidateLearnerCache();
  expect(getCachedLesson("de-01", "scope-a")).toBeNull();
});
