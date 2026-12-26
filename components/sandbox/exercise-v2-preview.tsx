"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { BaseCard } from "@/components/molecules/base-card";
import {
  QuestionRenderer,
  type RawResponse,
} from "@/components/molecules/question-renderer";
import {
  AttemptFeedbackPanel,
  type GradedFeedbackItem,
} from "@/components/molecules/exercise/attempt-feedback-panel";
import type { PublicQuestion } from "@/lib/contracts/content";

export type ExerciseV2PreviewState =
  | "ready"
  | "locked"
  | "graded-success"
  | "graded-error";

export type ExerciseV2PreviewProps = {
  exerciseKind?:
    | "choice"
    | "vocabulary-match"
    | "grammar-order"
    | "fill-blank"
    | "context-response";
  previewState?: ExerciseV2PreviewState;
  mobileWidth?: boolean;
};

const SAMPLE_QUESTIONS: Record<
  NonNullable<ExerciseV2PreviewProps["exerciseKind"]>,
  {
    title: string;
    cardLabel: string;
    description: string;
    question: PublicQuestion;
    sampleWrongFeedback: GradedFeedbackItem;
    sampleRightFeedback: GradedFeedbackItem;
  }
> = {
  choice: {
    title: "انتخاب عبارت درست",
    cardLabel: "گام ۱ · تشخیص در موقعیت",
    description: "کلیپ کوتاه را بشنو و گزینهٔ مناسب را انتخاب کن.",
    question: {
      id: "sandbox-choice-1",
      revision: 1,
      conceptId: "de.a1.greeting.time-of-day",
      prompt: "برای سلام صبحگاهی کدام عبارت درست است؟",
      gradingType: "choice",
      media: {
        kind: "video-segment",
        assetId: "de-01-video",
        startMs: 0,
        endMs: 4500,
      },
      options: [
        { id: "opt-a", text: "Guten Morgen" },
        { id: "opt-b", text: "Gute Nacht" },
      ],
    },
    sampleWrongFeedback: {
      questionId: "sandbox-choice-1",
      correct: false,
      userAnswerText: "Gute Nacht",
      feedback: {
        explanationFa: "«Guten Morgen» برای صبح به‌کار می‌رود.",
        commonMistakeHintFa: "«Gute Nacht» برای شب و موقع خواب است.",
        reviewTimestampMs: 1200,
      },
    },
    sampleRightFeedback: {
      questionId: "sandbox-choice-1",
      correct: true,
    },
  },
  "vocabulary-match": {
    title: "تطبیق معنی واژه",
    cardLabel: "گام ۱ · یادآوری واژه",
    description: "برای هر واژهٔ آلمانی معادل فارسی درست را پیدا کن.",
    question: {
      id: "sandbox-vocab-1",
      revision: 1,
      conceptId: "de.a1.vocab.hallo",
      prompt: "Hallo",
      gradingType: "choice",
      options: [
        { id: "opt-1", text: "سلام" },
        { id: "opt-2", text: "خداحافظ" },
      ],
    },
    sampleWrongFeedback: {
      questionId: "sandbox-vocab-1",
      correct: false,
      userAnswerText: "خداحافظ",
      feedback: {
        explanationFa: "«Hallo» به معنای «سلام» است.",
        reviewTimestampMs: 800,
      },
    },
    sampleRightFeedback: {
      questionId: "sandbox-vocab-1",
      correct: true,
    },
  },
  "grammar-order": {
    title: "ساخت جملهٔ آلمانی",
    cardLabel: "گام ۲ · ترتیب کلمات",
    description: "کلمات را به ترتیب درست کنار هم بگذار.",
    question: {
      id: "sandbox-order-1",
      revision: 1,
      conceptId: "de.a1.verb-position.v2",
      prompt: "جملهٔ «من امروز آلمانی یاد می‌گیرم» را بساز.",
      instruction: "هر دو شروع درست با «Ich» یا «Heute» پذیرفته می‌شود.",
      gradingType: "token-order",
      options: [
        { id: "t-ich", text: "Ich" },
        { id: "t-lerne", text: "lerne" },
        { id: "t-heute", text: "heute" },
        { id: "t-deutsch", text: "Deutsch" },
      ],
    },
    sampleWrongFeedback: {
      questionId: "sandbox-order-1",
      correct: false,
      userAnswerText: "Ich heute lerne Deutsch",
      feedback: {
        explanationFa: "در آلمانی فعل صرف‌شده همیشه در جایگاه دوم می‌ماند.",
        reviewTimestampMs: 5000,
      },
    },
    sampleRightFeedback: {
      questionId: "sandbox-order-1",
      correct: true,
    },
  },
  "fill-blank": {
    title: "تکمیل جمله",
    cardLabel: "گام ۲ · تمرین هدایت‌شده",
    description: "بخش‌های خالی جمله را با انتخاب و تایپ کامل کن.",
    question: {
      id: "sandbox-slots-1",
      revision: 1,
      conceptId: "de.a1.separable-verb",
      prompt: "جمله را کامل کنید: من ساعت ۷ بیدار می‌شوم.",
      gradingType: "slots",
      media: {
        kind: "video-segment",
        assetId: "de-01-video",
        startMs: 4500,
        endMs: 9500,
      },
      template: "Ich {{s1}} um 7 Uhr {{s2}}.",
      slots: [
        {
          id: "s1",
          label: "فعل",
          inputMode: "choice",
          options: [
            { id: "stehe", text: "stehe" },
            { id: "stehst", text: "stehst" },
          ],
        },
        {
          id: "s2",
          label: "پیشوند",
          inputMode: "text",
        },
      ],
    },
    sampleWrongFeedback: {
      questionId: "sandbox-slots-1",
      correct: false,
      userAnswerText: "stehst / auf",
      feedback: {
        explanationFa:
          "فعل «aufstehen» جداشدنی است؛ بخش «stehe» جایگاه دوم و «auf» در پایان جمله می‌آید.",
        commonMistakeHintFa: "برای «ich» شناسهٔ فعل «-e» است.",
        reviewTimestampMs: 6000,
      },
    },
    sampleRightFeedback: {
      questionId: "sandbox-slots-1",
      correct: true,
    },
  },
  "context-response": {
    title: "پاسخ در مکالمه",
    cardLabel: "گام ۳ · استفاده در گفت‌وگو",
    description: "با توجه به مکالمهٔ کوتاه، پاسخ مناسب را بنویس.",
    question: {
      id: "sandbox-context-1",
      revision: 1,
      conceptId: "de.a1.umlaut.schoen",
      prompt: "کلمهٔ «زیبا» در آلمانی را بنویسید.",
      gradingType: "text",
      contextTurns: [
        { speaker: "Anna", text: "Wie findest du das Haus?" },
        { speaker: "Ali", text: "Es ist sehr ...!" },
      ],
      allowLocalRecording: true,
    },
    sampleWrongFeedback: {
      questionId: "sandbox-context-1",
      correct: false,
      userAnswerText: "schon",
      feedback: {
        explanationFa:
          "اوملاوت «ö» در آلمانی معنا را تغییر می‌دهد؛ «schon» به معنی «دیگر/قبلاً» است.",
        commonMistakeHintFa: "از نوار کاراکترهای آلمانی برای درج «ö» استفاده کنید.",
        reviewTimestampMs: 8000,
      },
    },
    sampleRightFeedback: {
      questionId: "sandbox-context-1",
      correct: true,
    },
  },
};

export function ExerciseV2Preview({
  exerciseKind = "fill-blank",
  previewState = "ready",
  mobileWidth = false,
}: ExerciseV2PreviewProps) {
  const [responses, setResponses] = useState<Record<string, RawResponse>>({});
  const [lastJumpMs, setLastJumpMs] = useState<number | null>(null);
  const spec = SAMPLE_QUESTIONS[exerciseKind];
  const isLocked = previewState === "locked";
  const currentResponse = responses[spec.question.id] ?? null;
  const reviewState =
    previewState === "graded-success"
      ? "correct"
      : previewState === "graded-error"
        ? "wrong"
        : "idle";

  const feedbackItems: GradedFeedbackItem[] =
    previewState === "graded-success"
      ? [spec.sampleRightFeedback]
      : previewState === "graded-error"
        ? [spec.sampleWrongFeedback]
        : [];

  return (
    <div
      className={`mx-auto flex w-full flex-col gap-3 p-3 sm:p-4 ${mobileWidth ? "max-w-[390px]" : "max-w-[540px]"}`}
    >
      <BaseCard
        cardLabel={spec.cardLabel}
        title={spec.title}
        description={spec.description}
        isLocked={isLocked}
        naturalHeight
        isCompleted={previewState === "graded-success"}
        progressPercentage={previewState === "graded-success" ? 100 : 40}
        className="w-full"
        footerEnd={
          <Button
            size="sm"
            variant="primary"
            isDisabled={isLocked}
            className="min-h-11 rounded-xl px-5"
            data-no-drag
          >
            بررسی پاسخ
          </Button>
        }
      >
        <div className="flex flex-col gap-3.5">
          <QuestionRenderer
            question={spec.question}
            kind={exerciseKind}
            response={currentResponse}
            disabled={isLocked}
            reviewState={reviewState}
            onResponse={(next) =>
              setResponses((prev) => ({ ...prev, [spec.question.id]: next }))
            }
          />

          {feedbackItems.length > 0 && (
            <AttemptFeedbackPanel
              items={feedbackItems}
              onRetry={() =>
                setResponses((prev) => {
                  const next = { ...prev };
                  delete next[spec.question.id];
                  return next;
                })
              }
              onJumpToTimestamp={(ms) => setLastJumpMs(ms)}
            />
          )}

          {lastJumpMs !== null && (
            <p className="text-[11px] text-muted font-tabular" role="status">
              پرش به توضیح مدرس: {Math.round(lastJumpMs / 1000)} ثانیه
            </p>
          )}
        </div>
      </BaseCard>
    </div>
  );
}
