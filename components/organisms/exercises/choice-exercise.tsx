"use client";

import { useRef } from "react";
import { Button } from "@heroui/react";
import { CheckCircle2, XCircle } from "lucide-react";
import type { PublicQuestion } from "@/lib/contracts/content";
import { QuestionMediaBar } from "@/components/molecules/exercise/question-media-bar";

export type ExerciseReviewState = "idle" | "correct" | "wrong";

export interface ChoiceExerciseProps {
  question: PublicQuestion;
  value: string | null;
  onChange: (choiceId: string) => void;
  videoUrl?: string;
  isDisabled?: boolean;
  reviewState?: ExerciseReviewState;
  className?: string;
}

export function ChoiceExercise({
  question,
  value,
  onChange,
  videoUrl,
  isDisabled = false,
  reviewState = "idle",
  className = "",
}: ChoiceExerciseProps) {
  const options = question.options ?? [];
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (index: number, key: string) => {
    if (isDisabled || options.length === 0) return;
    let nextIndex = -1;
    if (key === "ArrowDown" || key === "ArrowRight") {
      nextIndex = (index + 1) % options.length;
    } else if (key === "ArrowUp" || key === "ArrowLeft") {
      nextIndex = (index - 1 + options.length) % options.length;
    }
    if (nextIndex >= 0) {
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      data-no-drag
      data-exercise-view="choice"
      className={`flex flex-col gap-3.5 ${className}`.trim()}
    >
      {question.media && (
        <QuestionMediaBar
          media={question.media}
          videoUrl={videoUrl}
          isDisabled={isDisabled}
        />
      )}

      <div className="flex flex-col gap-1 text-start" dir="rtl">
        <p className="text-sm sm:text-[15px] font-semibold text-foreground leading-relaxed">
          {question.prompt}
        </p>
        {question.instruction && (
          <p className="text-xs text-muted leading-relaxed">{question.instruction}</p>
        )}
      </div>

      <div
        role="group"
        aria-label={question.prompt}
        className="flex flex-col gap-2.5"
        data-no-drag
      >
        {options.map((option, index) => {
          const isSelected = value === option.id;
          const isCorrectChoice = isSelected && reviewState === "correct";
          const isWrongChoice = isSelected && reviewState === "wrong";
          const isDimmed = reviewState !== "idle" && !isSelected;

          const stateClass = isCorrectChoice
            ? "border-success bg-success/12 text-foreground ring-1 ring-success/30"
            : isWrongChoice
              ? "border-danger bg-danger/10 text-foreground ring-1 ring-danger/30"
              : isSelected
                ? "border-accent bg-accent/12 text-foreground ring-1 ring-accent/30"
                : isDimmed
                  ? "border-separator/50 bg-surface-secondary/35 text-muted opacity-70"
                  : "border-separator/70 bg-surface-secondary/55 text-foreground hover:border-accent/50 hover:bg-surface-secondary";

          const badgeClass = isCorrectChoice
            ? "border-success bg-success text-success-foreground"
            : isWrongChoice
              ? "border-danger bg-danger text-danger-foreground"
              : isSelected
                ? "border-accent bg-accent text-accent-foreground"
                : "border-separator bg-surface text-muted";

          return (
            <Button
              key={option.id}
              ref={(el: HTMLButtonElement | null) => {
                buttonRefs.current[index] = el;
              }}
              aria-pressed={isSelected}
              variant="secondary"
              isDisabled={isDisabled}
              data-no-drag
              onKeyDown={(event) => handleKeyDown(index, event.key)}
              onPress={() => onChange(option.id)}
              className={`min-h-12 w-full justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-start shadow-none transition-all motion-reduce:transition-none ${stateClass}`}
            >
              <span className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold font-tabular transition-colors motion-reduce:transition-none ${badgeClass}`}
                >
                  {isCorrectChoice ? (
                    <CheckCircle2 className="size-4" />
                  ) : isWrongChoice ? (
                    <XCircle className="size-4" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  dir="ltr"
                  lang="de"
                  style={{ fontFeatureSettings: "normal" }}
                  className="text-sm font-medium leading-snug"
                >
                  {option.text}
                </span>
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
