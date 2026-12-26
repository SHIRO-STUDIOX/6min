"use client";

import { useMemo, useRef } from "react";
import { Button, InputGroup, Label, TextField } from "@heroui/react";
import { CheckCircle2, Link2, RotateCcw, XCircle } from "lucide-react";
import type { PublicQuestion } from "@/lib/contracts/content";
import type { QuestionSubmissionAnswer } from "@/lib/contracts/attempt";
import { GermanCharBar } from "@/components/molecules/exercise/german-char-bar";
import {
  ChoiceExercise,
  type ExerciseReviewState,
} from "@/components/organisms/exercises/choice-exercise";
import { FillBlankExercise } from "@/components/organisms/exercises/fill-blank-exercise";
import { ContextResponseExercise } from "@/components/organisms/exercises/context-response-exercise";

export type RawResponse = QuestionSubmissionAnswer;

function resolveEffectiveKind(question: PublicQuestion, kind: string): string {
  if (kind) return kind;
  if (question.gradingType === "choice") return "choice";
  if (question.gradingType === "token-order") return "grammar-order";
  if (question.gradingType === "slots") return "fill-blank";
  if (question.gradingType === "text") return "dictation";
  return "";
}

export function QuestionRenderer({
  question,
  kind,
  response,
  onResponse,
  disabled = false,
  videoUrl,
  reviewState = "idle",
}: {
  question: PublicQuestion;
  kind: string;
  response: RawResponse | null;
  onResponse: (value: RawResponse) => void;
  disabled?: boolean;
  videoUrl?: string;
  reviewState?: ExerciseReviewState;
}) {
  const options = question.options ?? [];
  const tokenIds = response && "tokenIds" in response ? response.tokenIds : [];
  const dictationInputRef = useRef<HTMLInputElement | null>(null);
  const effectiveKind = useMemo(
    () => resolveEffectiveKind(question, kind),
    [question, kind],
  );

  if (effectiveKind === "choice") {
    return (
      <div data-question-id={question.id}>
        <ChoiceExercise
          question={question}
          value={response && "choiceId" in response ? response.choiceId : null}
          onChange={(choiceId) => onResponse({ choiceId })}
          videoUrl={videoUrl}
          isDisabled={disabled}
          reviewState={reviewState}
        />
      </div>
    );
  }

  if (effectiveKind === "fill-blank") {
    return (
      <div data-question-id={question.id}>
        <FillBlankExercise
          question={question}
          textValue={response && "text" in response ? response.text : ""}
          slotsValue={response && "slots" in response ? response.slots : {}}
          onTextChange={(text) => onResponse({ text })}
          onSlotsChange={(slots) => onResponse({ slots })}
          videoUrl={videoUrl}
          isDisabled={disabled}
          reviewState={reviewState}
        />
      </div>
    );
  }

  if (effectiveKind === "context-response") {
    return (
      <div data-question-id={question.id}>
        <ContextResponseExercise
          question={question}
          response={response}
          onResponse={onResponse}
          videoUrl={videoUrl}
          isDisabled={disabled}
          reviewState={reviewState}
        />
      </div>
    );
  }

  if (effectiveKind === "vocabulary-match") {
    const selectedChoiceId =
      response && "choiceId" in response ? response.choiceId : null;
    return (
      <div
        className="flex flex-col gap-3.5"
        data-question-id={question.id}
        data-exercise-view="vocabulary-match"
        data-no-drag
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-muted text-start">
              واژهٔ آلمانی
            </span>
            <div
              lang="de"
              dir="ltr"
              style={{ fontFeatureSettings: "normal" }}
              className={`flex min-h-14 items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-base font-bold text-foreground ${
                selectedChoiceId
                  ? reviewState === "correct"
                    ? "border-success/60 bg-success/10"
                    : reviewState === "wrong"
                      ? "border-danger/60 bg-danger/10"
                      : "border-accent/50 bg-accent/10"
                  : "border-separator/70 bg-surface-secondary/50"
              }`}
            >
              <span>{question.prompt}</span>
              <Link2
                className={`size-4 shrink-0 ${
                  selectedChoiceId ? "text-accent" : "text-muted/60"
                }`}
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-muted text-start">
              معادل فارسی را انتخاب کن
            </span>
            <div className="flex flex-col gap-2" role="group" aria-label={question.prompt} data-no-drag>
              {options.map((option, index) => {
                const isSelected = selectedChoiceId === option.id;
                const isCorrectChoice = isSelected && reviewState === "correct";
                const isWrongChoice = isSelected && reviewState === "wrong";
                const stateClass = isCorrectChoice
                  ? "border-success bg-success/12 text-foreground ring-1 ring-success/30"
                  : isWrongChoice
                    ? "border-danger bg-danger/10 text-foreground ring-1 ring-danger/30"
                    : isSelected
                      ? "border-accent bg-accent/12 text-foreground ring-1 ring-accent/30"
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
                    isDisabled={disabled}
                    aria-pressed={isSelected}
                    data-no-drag
                    variant="secondary"
                    onPress={() => onResponse({ choiceId: option.id })}
                    className={`min-h-11 w-full justify-between rounded-2xl border px-3.5 py-2.5 text-start shadow-none transition-all motion-reduce:transition-none ${stateClass}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold font-tabular ${badgeClass}`}
                      >
                        {isCorrectChoice ? (
                          <CheckCircle2 className="size-3.5" />
                        ) : isWrongChoice ? (
                          <XCircle className="size-3.5" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span className="text-sm font-medium">{option.text}</span>
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (effectiveKind === "grammar-order") {
    const builderStateClass =
      reviewState === "correct"
        ? "border-success/60 bg-success/10 ring-1 ring-success/25"
        : reviewState === "wrong"
          ? "border-danger/60 bg-danger/10 ring-1 ring-danger/25"
          : tokenIds.length > 0
            ? "border-accent/45 bg-surface-secondary/55"
            : "border-dashed border-separator bg-surface-secondary/35";

    return (
      <div
        className="flex flex-col gap-3.5"
        data-question-id={question.id}
        data-exercise-view="grammar-order"
        data-no-drag
      >
        <div className="flex flex-col gap-1 text-start" dir="rtl">
          <p className="text-sm sm:text-[15px] font-semibold text-foreground leading-relaxed">
            {question.prompt}
          </p>
          {question.instruction && (
            <p className="text-xs text-muted leading-relaxed">{question.instruction}</p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-muted">
              جملهٔ ساخته‌شده
            </span>
            {tokenIds.length > 0 && !disabled && (
              <Button
                size="sm"
                variant="ghost"
                data-no-drag
                onPress={() => onResponse({ tokenIds: [] })}
                className="min-h-8 px-2 text-xs text-muted hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
                <span>پاک کردن</span>
              </Button>
            )}
          </div>
          <div
            className={`flex min-h-[64px] flex-wrap items-center gap-2 rounded-2xl border p-3 transition-colors motion-reduce:transition-none ${builderStateClass}`}
            dir="ltr"
            lang="de"
            style={{ fontFeatureSettings: "normal" }}
            aria-label="ترتیب انتخاب‌شده"
            data-no-drag
          >
            {tokenIds.length === 0 ? (
              <span
                dir="rtl"
                className="w-full text-center text-xs text-muted/80"
              >
                کلمات را به ترتیب انتخاب کن
              </span>
            ) : (
              tokenIds.map((id) => {
                const label = options.find((option) => option.id === id)?.text ?? id;
                return (
                  <Button
                    key={id}
                    size="sm"
                    variant="primary"
                    isDisabled={disabled}
                    data-no-drag
                    aria-label={`حذف ${label}`}
                    onPress={() =>
                      onResponse({
                        tokenIds: tokenIds.filter((token) => token !== id),
                      })
                    }
                    className="min-h-11 rounded-xl px-3.5 text-sm font-semibold shadow-none transition-all motion-reduce:transition-none"
                  >
                    {label}
                  </Button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium text-muted">
            بانک کلمات
          </span>
          <div
            className="flex flex-wrap gap-2"
            dir="ltr"
            lang="de"
            style={{ fontFeatureSettings: "normal" }}
            data-no-drag
          >
            {options.map((option) => {
              const used = tokenIds.includes(option.id);
              if (used) {
                return (
                  <span
                    key={`ghost-${option.id}`}
                    aria-hidden="true"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-dashed border-separator/70 bg-surface-secondary/25 px-3.5 text-sm font-medium text-transparent select-none"
                  >
                    {option.text}
                  </span>
                );
              }
              return (
                <Button
                  key={option.id}
                  size="sm"
                  variant="secondary"
                  isDisabled={disabled}
                  data-no-drag
                  onPress={() =>
                    onResponse({ tokenIds: [...tokenIds, option.id] })
                  }
                  className="min-h-11 rounded-xl border border-separator/80 bg-surface px-3.5 text-sm font-semibold text-foreground shadow-none transition-all motion-reduce:transition-none hover:border-accent/60 hover:bg-accent/10"
                >
                  {option.text}
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3"
      data-question-id={question.id}
      data-no-drag
    >
      <p
        lang="de"
        dir="ltr"
        style={{ fontFeatureSettings: "normal" }}
        className="text-start text-sm font-semibold text-foreground"
      >
        {question.prompt}
      </p>
      {effectiveKind === "dictation" ||
      (effectiveKind === "" && question.gradingType === undefined) ? (
        <div
          className="flex flex-col gap-2 rounded-2xl border border-separator/70 bg-surface-secondary/40 p-3"
          data-no-drag
        >
          <TextField
            value={response && "text" in response ? response.text : ""}
            onChange={(text) => onResponse({ text })}
            isDisabled={disabled}
          >
            <Label className="text-xs font-medium text-muted">پاسخ</Label>
            <InputGroup>
              <InputGroup.Input
                ref={dictationInputRef}
                dir="ltr"
                lang="de"
                autoComplete="off"
                spellCheck={false}
                data-no-drag
                className="min-h-11 text-sm"
                style={{ fontFeatureSettings: "normal" }}
              />
            </InputGroup>
          </TextField>
          <GermanCharBar
            inputRef={dictationInputRef}
            value={response && "text" in response ? response.text : ""}
            onChange={(next) => onResponse({ text: next })}
            isDisabled={disabled}
          />
        </div>
      ) : (
        <p className="text-xs text-muted">
          ارزیابی معتبر این تمرین در دسترس نیست؛ امتیازی ثبت نمی‌شود.
        </p>
      )}
    </div>
  );
}
