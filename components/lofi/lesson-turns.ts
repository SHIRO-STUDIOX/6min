import type { PublicQuestion, PublicStage } from "@/lib/contracts/content";
import type { QuestionSubmissionAnswer as Answer } from "@/lib/contracts/attempt";
import type { AttemptOutcomeDTO, RealLessonDTO } from "./lofi-real-types";

import { scopedApi } from "@/lib/client/api";

export type Answers = Record<string, Answer>;
export type CheckResult = {
  correct: boolean;
  hint?: string;
  explanation?: string;
  time?: number;
};

export function promptFor(question: PublicQuestion) {
  switch (question.conceptId) {
    case "de.a1.greeting.time-of-day":
      return "فرض کن صبح همدیگه رو می‌بینیم. چی بهم می‌گی؟";
    case "de.a1.verb-position.v2":
      return "با این کلمه‌ها بگو «امروز آلمانی یاد می‌گیرم».";
    case "de.a1.separable-verb":
      return "حالا بگو «ساعت هفت بیدار می‌شم». اول فعل رو انتخاب کن، بعد آخر جمله رو بنویس.";
    case "de.a1.umlaut.schoen":
      return "علی می‌خواد بگه «خیلی زیباست». کلمهٔ «زیبا» رو براش بنویس.";
    default:
      return question.prompt;
  }
}

export function successFor(q: PublicQuestion, retry: boolean) {
  if (retry) return "آفرین، این بار درستش کردی!";
  switch (q.conceptId) {
    case "de.a1.greeting.time-of-day":
      return "دقیقاً! صبح‌ها می‌گیم Guten Morgen.";
    case "de.a1.verb-position.v2":
      return "درسته! توی این جمله فعل جای دومه.";
    case "de.a1.separable-verb":
      return "درست چیدی! بخش auf رفت آخر جمله.";
    case "de.a1.umlaut.schoen":
      return "آره، با ö می‌نویسیم schön.";
    default:
      return "درست گفتی!";
  }
}

export type Turn = {
  questionIndex: number;
  first: Answers;
  corrections: Answers;
  retry: boolean;
  reviewOnly?: boolean;
};

export const initialTurn = (): Turn => ({
  questionIndex: 0,
  first: {},
  corrections: {},
  retry: false,
});

// Keep first answers intact for scoring. Corrections may only be recorded
// after the full attempt establishes a reviewable question on the server.
export async function submitTurn(
  scope: string,
  lesson: RealLessonDTO,
  stage: PublicStage,
  turn: Turn,
  value: Answer,
  key: string,
) {
  const api = scopedApi(scope);
  const context = {
    lessonId: lesson.id,
    revisionId: lesson.currentRevisionId,
    stageId: stage.id,
  };
  const q = stage.questions[turn.questionIndex]!;
  const answer = { questionId: q.id, revision: q.revision, response: value };
  const first = turn.retry ? turn.first : { ...turn.first, [q.id]: value };
  const corrections = turn.retry
    ? { ...turn.corrections, [q.id]: value }
    : turn.corrections;
  const last = turn.questionIndex === stage.questions.length - 1;
  let check: CheckResult;
  let outcome: AttemptOutcomeDTO | undefined;
  if (!last && !turn.reviewOnly) {
    check = await api<CheckResult>("/attempts/check", "POST", {
      ...context,
      answer,
    });
  } else {
    const send = (kind: "full" | "review", values: Answers) =>
      api<AttemptOutcomeDTO>(
        "/attempts",
        "POST",
        {
          ...context,
          kind,
          completed: true,
          answers: stage.questions
            .filter((x) => Object.hasOwn(values, x.id))
            .map((x) => ({
              questionId: x.id,
              revision: x.revision,
              response: values[x.id],
            })),
        },
        key + "-" + kind,
      );
    const result =
      turn.retry || turn.reviewOnly
        ? await send("review", { [q.id]: value })
        : await send("full", first);
    const grade = result.gradedResults.find((g) => g.questionId === q.id);
    if (!grade) throw new Error("GRADING_UNAVAILABLE");
    check = {
      correct: grade.correct,
      hint: grade.feedback?.commonMistakeHintFa,
      explanation: grade.feedback?.explanationFa,
      time: grade.feedback?.reviewTimestampMs,
    };
    outcome = result;
    if (!turn.retry && Object.keys(corrections).length) {
      outcome = await send("review", corrections);
    }
  }
  const retry = !check.correct && !turn.retry;
  const next: Turn = {
    first,
    corrections,
    reviewOnly: turn.reviewOnly,
    retry,
    questionIndex: turn.questionIndex + (retry ? 0 : 1),
  };
  return {
    next,
    check,
    outcome,
    stageDone: (last || !!turn.reviewOnly) && !retry,
  };
}
