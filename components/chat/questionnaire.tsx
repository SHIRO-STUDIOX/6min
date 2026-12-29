"use client";

/**
 * Adapted equivalent of AI Elements / shadcn/ui Chat `questionnaire` pattern (MIT).
 * Built on `react-aria-components` + HeroUI v3 Button with NO hardcoded answer keys
 * or grading logic. Designed to plug straight into `grading.ts` / `/api/v1/attempts`.
 */

import type { ComponentPropsWithRef } from "react";
import type {
  QuestionnaireAnswerValue,
  QuestionnaireState,
  QuestionnaireStep,
} from "./chat-types";

import { Button } from "@heroui/react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Checkbox,
  CheckboxGroup,
  Input,
  Label,
  Radio,
  RadioGroup,
  TextField,
} from "react-aria-components";

import { cn } from "./cn";

export interface QuestionnaireProps extends Omit<
  ComponentPropsWithRef<"section">,
  "onSubmit"
> {
  title?: string;
  steps: QuestionnaireStep[];
  state?: QuestionnaireState;
  answers?: Record<string, QuestionnaireAnswerValue>;
  onAnswersChange?: (answers: Record<string, QuestionnaireAnswerValue>) => void;
  onSubmit?: (answers: Record<string, QuestionnaireAnswerValue>) => void;
  onStepChange?: (stepIndex: number) => void;
  activeStepIndex?: number;
  summaryText?: string;
  feedbackText?: string;
  onExpand?: () => void;
  submitLabel?: string;
  nextLabel?: string;
  prevLabel?: string;
}

function toPersianDigits(value: number): string {
  return value.toLocaleString("fa-IR");
}

export function Questionnaire({
  title,
  steps,
  state = "ready",
  answers: controlledAnswers,
  onAnswersChange,
  onSubmit,
  onStepChange,
  activeStepIndex: controlledStepIndex,
  summaryText,
  feedbackText,
  onExpand,
  submitLabel = "ثبت پاسخ",
  nextLabel = "گام بعد",
  prevLabel = "قبلی",
  className,
  ...props
}: QuestionnaireProps) {
  const [internalStep, setInternalStep] = useState(0);
  const [internalAnswers, setInternalAnswers] = useState<
    Record<string, QuestionnaireAnswerValue>
  >({});

  const stepIndex = controlledStepIndex ?? internalStep;
  const answers = controlledAnswers ?? internalAnswers;
  const totalSteps = steps.length;
  const currentStep =
    steps[Math.min(Math.max(stepIndex, 0), Math.max(totalSteps - 1, 0))];

  const setStep = (next: number) => {
    const clamped = Math.min(Math.max(next, 0), Math.max(totalSteps - 1, 0));

    if (controlledStepIndex === undefined) {
      setInternalStep(clamped);
    }

    onStepChange?.(clamped);
  };

  const setStepAnswer = (stepId: string, value: QuestionnaireAnswerValue) => {
    const next = { ...answers, [stepId]: value };

    if (controlledAnswers === undefined) {
      setInternalAnswers(next);
    }

    onAnswersChange?.(next);
  };

  const isLocked =
    state === "submitting" || state === "correct" || state === "incorrect";

  const hasCurrentAnswer = useMemo(() => {
    if (!currentStep) return false;

    const val = answers[currentStep.id];

    if (Array.isArray(val)) return val.length > 0;

    return typeof val === "string" && val.trim().length > 0;
  }, [answers, currentStep]);

  if (state === "collapsed-summary") {
    return (
      <section
        aria-label={title ?? "خلاصه تمرین"}
        className={cn(
          "flex w-full min-w-0 items-center justify-between gap-2 rounded-2xl border border-separator/70 bg-surface-secondary/75 px-3.5 py-2.5",
          className,
        )}
        data-chat-questionnaire="collapsed-summary"
        data-no-drag=""
        {...props}
      >
        <div className="flex min-w-0 items-center gap-2">
          <CheckCircle2
            aria-hidden="true"
            className="size-4 shrink-0 text-success"
          />
          <div className="flex min-w-0 flex-col">
            {title && (
              <span className="truncate text-xs font-semibold text-foreground">
                {title}
              </span>
            )}
            <span className="truncate text-[11px] text-muted">
              {summaryText ?? `${toPersianDigits(totalSteps)} پرسش تکمیل شد`}
            </span>
          </div>
        </div>

        {onExpand && (
          <Button
            className="min-h-11 shrink-0 rounded-xl px-3 text-xs font-medium"
            data-no-drag=""
            size="sm"
            variant="ghost"
            onPress={onExpand}
          >
            نمایش
          </Button>
        )}
      </section>
    );
  }

  if (!currentStep) return null;

  const currentValue = answers[currentStep.id];
  const isLastStep = stepIndex >= totalSteps - 1;
  const statusRing =
    state === "correct"
      ? "border-success/60 bg-success/5"
      : state === "incorrect"
        ? "border-danger/60 bg-danger/5"
        : "border-separator/80 bg-surface";

  return (
    <section
      aria-label={title ?? "پرسشنامه تعاملی"}
      className={cn(
        "flex w-full min-w-0 flex-col gap-3 rounded-2xl border p-3.5 text-start",
        statusRing,
        className,
      )}
      data-chat-questionnaire={state}
      data-no-drag=""
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold text-muted">
          {title ?? "تمرین تعاملی"}
        </span>
        {totalSteps > 1 && (
          <span
            className="shrink-0 rounded-full border border-separator/70 bg-surface-secondary px-2.5 py-0.5 text-[11px] font-medium text-foreground font-tabular"
            data-chat-questionnaire-progress=""
          >
            {`${toPersianDigits(stepIndex + 1)} از ${toPersianDigits(totalSteps)}`}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <p
          className={cn(
            "text-sm font-semibold leading-relaxed text-foreground",
            currentStep.promptDir === "ltr" ? "text-left" : "text-start",
          )}
          dir={currentStep.promptDir}
          lang={currentStep.promptLang}
          style={
            currentStep.promptDir === "ltr"
              ? { fontFeatureSettings: "normal" }
              : undefined
          }
        >
          {currentStep.prompt}
        </p>
        {currentStep.helperText && (
          <p className="text-xs text-muted">{currentStep.helperText}</p>
        )}
      </div>

      {currentStep.kind === "single-choice" && (
        <RadioGroup
          aria-label={currentStep.prompt}
          className="flex flex-col gap-2"
          data-no-drag=""
          isDisabled={isLocked}
          value={typeof currentValue === "string" ? currentValue : ""}
          onChange={(val) => setStepAnswer(currentStep.id, val)}
        >
          {(currentStep.options ?? []).map((option) => (
            <Radio
              key={option.id}
              className={({ isSelected, isFocusVisible }) =>
                cn(
                  "flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition-colors motion-reduce:transition-none",
                  isSelected
                    ? "border-accent bg-accent/10 text-foreground"
                    : "border-separator/70 bg-surface-secondary/50 text-foreground hover:border-accent/50",
                  isFocusVisible && "ring-2 ring-accent/50 ring-offset-1",
                  isLocked && "cursor-not-allowed opacity-80",
                )
              }
              data-no-drag=""
              dir={option.dir}
              lang={option.lang}
              style={
                option.dir === "ltr"
                  ? { fontFeatureSettings: "normal" }
                  : undefined
              }
              value={option.id}
            >
              {({ isSelected }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-full border",
                      isSelected
                        ? "border-accent bg-accent"
                        : "border-separator bg-surface",
                    )}
                  >
                    {isSelected && (
                      <span className="size-1.5 rounded-full bg-accent-foreground" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 break-words">
                    {option.label}
                  </span>
                </>
              )}
            </Radio>
          ))}
        </RadioGroup>
      )}

      {currentStep.kind === "multi-choice" && (
        <CheckboxGroup
          aria-label={currentStep.prompt}
          className="flex flex-col gap-2"
          data-no-drag=""
          isDisabled={isLocked}
          value={Array.isArray(currentValue) ? currentValue : []}
          onChange={(vals) => setStepAnswer(currentStep.id, vals)}
        >
          {(currentStep.options ?? []).map((option) => (
            <Checkbox
              key={option.id}
              className={({ isSelected, isFocusVisible }) =>
                cn(
                  "flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition-colors motion-reduce:transition-none",
                  isSelected
                    ? "border-accent bg-accent/10 text-foreground"
                    : "border-separator/70 bg-surface-secondary/50 text-foreground hover:border-accent/50",
                  isFocusVisible && "ring-2 ring-accent/50 ring-offset-1",
                  isLocked && "cursor-not-allowed opacity-80",
                )
              }
              data-no-drag=""
              dir={option.dir}
              lang={option.lang}
              style={
                option.dir === "ltr"
                  ? { fontFeatureSettings: "normal" }
                  : undefined
              }
              value={option.id}
            >
              {({ isSelected }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-md border",
                      isSelected
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-separator bg-surface",
                    )}
                  >
                    {isSelected && (
                      <span className="text-[10px] leading-none">✓</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1 break-words">
                    {option.label}
                  </span>
                </>
              )}
            </Checkbox>
          ))}
        </CheckboxGroup>
      )}

      {currentStep.kind === "short-text" && (
        <TextField
          className="flex flex-col gap-1.5"
          data-no-drag=""
          isDisabled={isLocked}
          value={typeof currentValue === "string" ? currentValue : ""}
          onChange={(val) => setStepAnswer(currentStep.id, val)}
        >
          <Label className="text-xs font-medium text-muted">پاسخ کوتاه</Label>
          <Input
            className="min-h-[44px] w-full rounded-2xl border border-separator/80 bg-surface-secondary/50 px-3.5 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none disabled:cursor-not-allowed"
            data-no-drag=""
            dir={currentStep.inputDir ?? "auto"}
            lang={currentStep.inputLang}
            placeholder={currentStep.placeholder ?? "اینجا بنویسید..."}
            style={
              currentStep.inputDir === "ltr"
                ? { fontFeatureSettings: "normal" }
                : undefined
            }
          />
        </TextField>
      )}

      {(state === "correct" || state === "incorrect") && feedbackText && (
        <div
          className={cn(
            "flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed",
            state === "correct"
              ? "border-success/50 bg-success/10 text-foreground"
              : "border-danger/50 bg-danger/10 text-foreground",
          )}
          data-chat-questionnaire-feedback=""
          role="status"
        >
          {state === "correct" ? (
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-success"
            />
          ) : (
            <XCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-danger"
            />
          )}
          <span>{feedbackText}</span>
        </div>
      )}

      <div
        className="flex flex-wrap items-center justify-between gap-2 pt-1"
        data-no-drag=""
      >
        {totalSteps > 1 ? (
          <Button
            className="min-h-[44px] gap-1 rounded-xl px-3 text-xs font-medium"
            data-no-drag=""
            isDisabled={stepIndex === 0 || state === "submitting"}
            size="sm"
            variant="ghost"
            onPress={() => setStep(stepIndex - 1)}
          >
            <ChevronRight aria-hidden="true" className="size-4" />
            <span>{prevLabel}</span>
          </Button>
        ) : (
          <span />
        )}

        {isLastStep ? (
          <Button
            className="min-h-[44px] gap-1.5 rounded-xl px-4 text-xs font-semibold"
            data-no-drag=""
            isDisabled={isLocked || !hasCurrentAnswer}
            size="sm"
            variant="primary"
            onPress={() => onSubmit?.(answers)}
          >
            {state === "submitting" && (
              <Loader2
                aria-hidden="true"
                className="size-3.5 motion-safe:animate-spin"
              />
            )}
            <span>{submitLabel}</span>
          </Button>
        ) : (
          <Button
            className="min-h-[44px] gap-1 rounded-xl px-4 text-xs font-semibold"
            data-no-drag=""
            isDisabled={state === "submitting" || !hasCurrentAnswer}
            size="sm"
            variant="secondary"
            onPress={() => setStep(stepIndex + 1)}
          >
            <span>{nextLabel}</span>
            <ChevronLeft aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
    </section>
  );
}
