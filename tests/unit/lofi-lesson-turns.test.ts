import { beforeEach, expect, it, vi } from "vitest";
import type { PublicStage } from "../../lib/contracts/content";
import type { RealLessonDTO } from "../../components/lofi/lofi-real-types";
import { initialTurn, submitTurn } from "../../components/lofi/lesson-turns";

const api = vi.hoisted(() => vi.fn());
vi.mock("../../lib/client/api", () => ({ scopedApi: () => api }));
const lesson = { id: "de-01", currentRevisionId: "sample" } as RealLessonDTO;
const stage: PublicStage = {
  id: "first",
  kind: "exercise",
  order: 1,
  exerciseKind: "choice",
  activityLocked: false,
  questions: ["greeting", "order"].map((id) => ({
    id,
    revision: 1,
    prompt: id,
    gradingType: "choice",
  })),
};
const wrong = { choiceId: "night" };
const right = { choiceId: "morning" };
const phrase = { tokenIds: ["ich", "lerne"] };

beforeEach(() => api.mockReset());

it("keeps the first answer in the full attempt, then submits the correction as review", async () => {
  api
    .mockResolvedValueOnce({ correct: false, hint: "time" })
    .mockResolvedValueOnce({ correct: true })
    .mockResolvedValueOnce({
      gradedResults: [
        { questionId: "order", correct: true },
        { questionId: "greeting", correct: false },
      ],
    })
    .mockResolvedValueOnce({
      gradedResults: [{ questionId: "greeting", correct: true }],
    });
  const miss = await submitTurn(
    "guest",
    lesson,
    stage,
    initialTurn(),
    wrong,
    "one",
  );
  expect(miss.next).toMatchObject({ questionIndex: 0, retry: true });
  const fix = await submitTurn("guest", lesson, stage, miss.next, right, "two");
  expect(fix.next.questionIndex).toBe(1);
  expect(api.mock.calls.map((c) => c[0])).toEqual([
    "/attempts/check",
    "/attempts/check",
  ]);
  const end = await submitTurn(
    "guest",
    lesson,
    stage,
    fix.next,
    phrase,
    "three",
  );
  expect(end.stageDone).toBe(true);
  expect(api.mock.calls[2]![2]).toMatchObject({
    kind: "full",
    answers: [{ response: wrong }, { response: phrase }],
  });
  expect(api.mock.calls[3]![2]).toMatchObject({
    kind: "review",
    answers: [{ questionId: "greeting", response: right }],
  });
  expect(api.mock.calls[2]![3]).not.toBe(api.mock.calls[3]![3]);
});

it("reviews just the missed question even when it isn't last in its stage", async () => {
  api.mockResolvedValueOnce({
    gradedResults: [{ questionId: "greeting", correct: true }],
  });
  const result = await submitTurn(
    "guest",
    lesson,
    stage,
    { ...initialTurn(), reviewOnly: true },
    right,
    "retry",
  );
  expect(result.stageDone).toBe(true);
  expect(api).toHaveBeenCalledOnce();
  expect(api.mock.calls[0]![2]).toMatchObject({
    kind: "review",
    answers: [{ response: right }],
  });
});

it("a second miss finishes the turn without a second full score", async () => {
  const single = { ...stage, questions: stage.questions.slice(0, 1) };
  api.mockResolvedValue({
    gradedResults: [
      {
        questionId: "greeting",
        correct: false,
        feedback: { commonMistakeHintFa: "hint", explanationFa: "example" },
      },
    ],
  });
  const miss = await submitTurn(
    "guest",
    lesson,
    single,
    initialTurn(),
    wrong,
    "one",
  );
  expect(miss.stageDone).toBe(false);
  const retry = await submitTurn(
    "guest",
    lesson,
    single,
    miss.next,
    wrong,
    "two",
  );
  expect(retry.stageDone).toBe(true);
  expect(retry.check.explanation).toBe("example");
  expect(api.mock.calls.map((c) => c[2].kind)).toEqual(["full", "review"]);
});
