"use client";

import { useRef } from "react";
import { Button } from "@heroui/react";
import type { PublicQuestion } from "@/lib/contracts/content";
import { QuestionMediaBar } from "@/components/molecules/exercise/question-media-bar";

export interface ChoiceExerciseProps {
  question: PublicQuestion;
  value: string | null;
  onChange: (choiceId: string) => void;
  videoUrl?: string;
  isDisabled?: boolean;
  className?: string;
}

export function ChoiceExercise({
  question,
  value,
  onChange,
  videoUrl,
  isDisabled = false,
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
      className={`flex flex-col gap-3 ${className}`.trim()}
    >
      {question.media && (
        <QuestionMediaBar
          media={question.media}
          videoUrl={videoUrl}
          isDisabled={isDisabled}
        />
      )}

      <div className="flex flex-col gap-1 text-start" dir="rtl">
        <p className="text-sm font-semibold text-foreground leading-relaxed">
          {question.prompt}
        </p>
        {question.instruction && (
          <p className="text-xs text-muted">{question.instruction}</p>
        )}
      </div>

      <div
        role="group"
        aria-label={question.prompt}
        className="flex flex-col gap-2"
        data-no-drag
      >
        {options.map((option, index) => {
          const isSelected = value === option.id;
          return (
            <Button
              key={option.id}
              ref={(el: HTMLButtonElement | null) => {
                buttonRefs.current[index] = el;
              }}
              aria-pressed={isSelected}
              variant={isSelected ? "primary" : "secondary"}
              isDisabled={isDisabled}
              data-no-drag
              onKeyDown={(event) => handleKeyDown(index, event.key)}
              onPress={() => onChange(option.id)}
              className={`w-full justify-start rounded-2xl border px-3.5 py-2.5 text-start transition-colors ${
                isSelected
                  ? "border-accent bg-accent/15 text-foreground"
                  : "border-separator/70 bg-surface-secondary/60 text-foreground hover:bg-surface-secondary"
              }`}
            >
              <span
                dir="ltr"
                lang="de"
                style={{ fontFeatureSettings: "normal" }}
                className="font-medium"
              >
                {option.text}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
