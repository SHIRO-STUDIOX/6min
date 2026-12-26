"use client";

import { Button, Chip } from "@heroui/react";
import { AlertCircle, CheckCircle2, PlayCircle, RotateCcw } from "lucide-react";
import type { QuestionFeedback } from "@/lib/contracts/content";

export type GradedFeedbackItem = {
  questionId: string;
  prompt?: string;
  correct: boolean;
  userAnswerText?: string;
  feedback?: QuestionFeedback;
};

export interface AttemptFeedbackPanelProps {
  items: GradedFeedbackItem[];
  onRetry?: () => void;
  onJumpToTimestamp?: (ms: number) => void;
  className?: string;
}

export function AttemptFeedbackPanel({
  items,
  onRetry,
  onJumpToTimestamp,
  className = "",
}: AttemptFeedbackPanelProps) {
  if (items.length === 0) {
    return null;
  }

  const correctCount = items.filter((item) => item.correct).length;
  const wrongItems = items.filter((item) => !item.correct);
  const allCorrect = wrongItems.length === 0;

  return (
    <div
      data-no-drag
      data-feedback-panel
      dir="rtl"
      role="status"
      className={`flex flex-col gap-3 rounded-2xl border p-3.5 text-xs ${
        allCorrect
          ? "border-success/45 bg-success/10"
          : "border-warning/45 bg-surface-secondary/70"
      } ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          {allCorrect ? (
            <CheckCircle2 className="size-4 text-success shrink-0" />
          ) : (
            <AlertCircle className="size-4 text-warning shrink-0" />
          )}
          <span>{allCorrect ? "همهٔ پاسخ‌ها درست بود" : "بازخورد تلاش"}</span>
        </div>
        <Chip
          size="sm"
          variant="soft"
          color={allCorrect ? "success" : "warning"}
          className="font-tabular"
        >
          <Chip.Label>
            {correctCount} از {items.length}
          </Chip.Label>
        </Chip>
      </div>

      {wrongItems.length > 0 && (
        <ul className="flex flex-col gap-2">
          {wrongItems.map((item) => (
            <li
              key={item.questionId}
              className="flex flex-col gap-1.5 rounded-xl border border-separator/70 bg-surface p-3 text-start"
            >
              {item.userAnswerText && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                  <span>پاسخ شما:</span>
                  <span
                    dir="ltr"
                    style={{ fontFeatureSettings: "normal" }}
                    className="rounded-lg border border-danger/25 bg-danger/10 px-2 py-0.5 font-medium text-danger"
                  >
                    {item.userAnswerText}
                  </span>
                </div>
              )}
              {item.feedback?.explanationFa && (
                <p className="text-xs leading-relaxed text-foreground">
                  {item.feedback.explanationFa}
                </p>
              )}
              {item.feedback?.commonMistakeHintFa && (
                <p className="rounded-lg bg-surface-secondary/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-muted">
                  نکته: {item.feedback.commonMistakeHintFa}
                </p>
              )}
              {item.feedback?.reviewTimestampMs !== undefined &&
                onJumpToTimestamp && (
                  <div className="pt-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      data-no-drag
                      onPress={() =>
                        onJumpToTimestamp(item.feedback!.reviewTimestampMs!)
                      }
                      className="min-h-10 px-2.5 text-xs text-accent"
                    >
                      <PlayCircle className="size-4" />
                      <span>دیدن توضیح مدرس</span>
                    </Button>
                  </div>
                )}
            </li>
          ))}
        </ul>
      )}

      {onRetry && (
        <div className="flex justify-end pt-0.5">
          <Button
            size="sm"
            variant="secondary"
            data-no-drag
            onPress={onRetry}
            className="min-h-11 rounded-xl border border-separator/70 px-4"
          >
            <RotateCcw className="size-4" />
            <span>تلاش مجدد</span>
          </Button>
        </div>
      )}
    </div>
  );
}
