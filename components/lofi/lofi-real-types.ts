import type { QuestionSubmissionAnswer } from "@/lib/contracts/attempt";
import type {
  CognitiveStep,
  PublicQuestion,
  PublicStage,
  QuestionFeedback,
} from "@/lib/contracts/content";

export type NextLessonStatus = "available" | "locked" | "coming_soon" | "none";

export type RealLessonDTO = {
  id: string;
  sequenceNumber: number;
  title: string;
  currentRevisionId: string;
  demoOnly: boolean;
  nextLessonStatus?: NextLessonStatus;
  progress: { videoCredited: boolean; lessonScore: number };
  video: {
    assetId: string;
    url: string;
    durationMs: number;
    captionsUrl: string;
    segments?: { id: string; startMs: number; endMs: number; label?: string }[];
  };
  stages: PublicStage[];
};

export type GradedResultDTO = {
  questionId: string;
  revision: number;
  correct: boolean;
  feedback?: QuestionFeedback;
};

export type AttemptOutcomeDTO = {
  attemptId: string;
  exerciseScore: number;
  gradedResults: GradedResultDTO[];
  lessonScore?: number;
  currentLessonScore?: number;
  unlockEvent?: { lessonId: string } | null;
};

export type MistakeListItemDTO = {
  questionId: string;
  revision: number;
  status: string;
  stageId: string;
  lessonId: string;
  revisionId: string;
  prompt: string;
};

export type StageFlowStatus =
  | "active"
  | "retry"
  | "completed-correct"
  | "needs-review";

export type GuidedMistakeEntry = {
  stageId: string;
  stageTitle: string;
  questionId: string;
  prompt: string;
  userAnswerText: string;
  feedback?: QuestionFeedback;
};

export type OverlaySeekTarget = {
  ms: number;
  label?: string;
  nonce: number;
};

export function resolveQuestionRendererKind(
  question: PublicQuestion,
  stageExerciseKind: string | null,
): string {
  const gradingType = question.gradingType;

  if (gradingType === "token-order") return "grammar-order";
  if (gradingType === "slots") return "fill-blank";

  if (gradingType === "text") {
    if (
      stageExerciseKind === "context-response" ||
      stageExerciseKind === "fill-blank" ||
      stageExerciseKind === "dictation"
    ) {
      return stageExerciseKind;
    }

    return "dictation";
  }

  if (gradingType === "choice") {
    if (
      stageExerciseKind === "vocabulary-match" ||
      stageExerciseKind === "context-response" ||
      stageExerciseKind === "choice"
    ) {
      return stageExerciseKind;
    }

    return "choice";
  }

  return stageExerciseKind ?? "";
}

export function isQuestionAnswered(
  question: PublicQuestion,
  response: QuestionSubmissionAnswer | undefined,
): boolean {
  if (!response) return false;

  const gradingType = question.gradingType;

  if (gradingType === "choice" || "choiceId" in response) {
    return "choiceId" in response && response.choiceId.trim().length > 0;
  }

  if (gradingType === "token-order" || "tokenIds" in response) {
    const expectedLen = question.options?.length ?? 0;

    return (
      "tokenIds" in response &&
      response.tokenIds.length > 0 &&
      (expectedLen === 0 || response.tokenIds.length === expectedLen)
    );
  }

  if (gradingType === "slots" || "slots" in response) {
    if (!("slots" in response)) return false;
    const defs = question.slots ?? [];

    if (defs.length === 0) return false;

    return defs.every((slot) => (response.slots[slot.id] ?? "").trim() !== "");
  }

  if ("text" in response) {
    return response.text.trim().length > 0;
  }

  return false;
}

export type ActiveTextTarget =
  | {
      mode: "text";
      question: PublicQuestion;
      value: string;
      placeholder: string;
      allowLocalRecording: boolean;
    }
  | {
      mode: "slot-text";
      question: PublicQuestion;
      slotId: string;
      slotLabel: string;
      value: string;
      placeholder: string;
      allowLocalRecording: boolean;
    };

export function findQuestionTextTarget(
  question: PublicQuestion,
  stageExerciseKind: string | null,
  response: QuestionSubmissionAnswer | undefined,
): ActiveTextTarget | null {
  const effectiveKind = resolveQuestionRendererKind(
    question,
    stageExerciseKind,
  );

  if (
    question.gradingType === "text" ||
    effectiveKind === "dictation" ||
    (effectiveKind === "fill-blank" && question.gradingType !== "slots")
  ) {
    return {
      allowLocalRecording: Boolean(question.allowLocalRecording),
      mode: "text",
      placeholder: "پاسخ آلمانی را بنویس…",
      question,
      value: response && "text" in response ? response.text : "",
    };
  }

  if (question.gradingType === "slots" && question.slots) {
    const textSlot = question.slots.find((slot) => slot.inputMode === "text");

    if (textSlot) {
      const currentSlots = response && "slots" in response ? response.slots : {};

      return {
        allowLocalRecording: Boolean(question.allowLocalRecording),
        mode: "slot-text",
        placeholder: textSlot.label
          ? `تکمیل «${textSlot.label}»…`
          : "جای خالی متنی را بنویس…",
        question,
        slotId: textSlot.id,
        slotLabel: textSlot.label ?? textSlot.id,
        value: currentSlots[textSlot.id] ?? "",
      };
    }
  }

  return null;
}

export function formatUserAnswerSummary(
  question: PublicQuestion,
  response: QuestionSubmissionAnswer | undefined,
): string {
  if (!response) return "—";

  if ("choiceId" in response) {
    return (
      question.options?.find((opt) => opt.id === response.choiceId)?.text ??
      response.choiceId
    );
  }

  if ("tokenIds" in response) {
    const optionMap = new Map(
      (question.options ?? []).map((opt) => [opt.id, opt.text]),
    );

    return response.tokenIds.map((id) => optionMap.get(id) ?? id).join(" ");
  }

  if ("text" in response) {
    return response.text.trim() || "—";
  }

  if ("slots" in response) {
    const defs = question.slots ?? [];

    return defs
      .map((slot) => {
        const raw = response.slots[slot.id] ?? "";

        if (slot.inputMode === "choice") {
          return (
            slot.options?.find((opt) => opt.id === raw)?.text ?? (raw || "___")
          );
        }

        return raw || "___";
      })
      .join(" / ");
  }

  return "—";
}

export function cognitiveStepLabelFa(
  step: CognitiveStep | null | undefined,
): string | null {
  if (step === "noticing") return "تشخیص الگو";
  if (step === "guided") return "تمرین هدایت‌شده";
  if (step === "transfer") return "کاربرد در مکالمه";

  return null;
}

export function formatMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
