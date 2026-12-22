"use client";

import { useMemo, useRef } from "react";
import { Button, InputGroup, Label, TextField } from "@heroui/react";
import type { PublicQuestion } from "@/lib/contracts/content";
import type { QuestionSubmissionAnswer } from "@/lib/contracts/attempt";
import { GermanCharBar } from "@/components/molecules/exercise/german-char-bar";
import { ChoiceExercise } from "@/components/organisms/exercises/choice-exercise";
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
}: {
  question: PublicQuestion;
  kind: string;
  response: RawResponse | null;
  onResponse: (value: RawResponse) => void;
  disabled?: boolean;
  videoUrl?: string;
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
        />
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
        className="text-start font-semibold"
      >
        {question.prompt}
      </p>
      {effectiveKind === "vocabulary-match" ? (
        <div className="flex flex-wrap gap-2" data-no-drag>
          {options.map((option) => (
            <Button
              key={option.id}
              isDisabled={disabled}
              data-no-drag
              variant={
                response &&
                "choiceId" in response &&
                response.choiceId === option.id
                  ? "primary"
                  : "secondary"
              }
              onPress={() => onResponse({ choiceId: option.id })}
            >
              {option.text}
            </Button>
          ))}
        </div>
      ) : effectiveKind === "grammar-order" ? (
        <>
          <div
            className="flex min-h-12 flex-wrap gap-2"
            dir="ltr"
            aria-label="ترتیب انتخاب‌شده"
            data-no-drag
          >
            {tokenIds.map((id) => (
              <Button
                key={id}
                size="sm"
                isDisabled={disabled}
                data-no-drag
                aria-label={`حذف ${options.find((option) => option.id === id)?.text ?? id}`}
                onPress={() =>
                  onResponse({
                    tokenIds: tokenIds.filter((token) => token !== id),
                  })
                }
              >
                {options.find((option) => option.id === id)?.text}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" dir="ltr" data-no-drag>
            {options
              .filter((option) => !tokenIds.includes(option.id))
              .map((option) => (
                <Button
                  key={option.id}
                  size="sm"
                  variant="secondary"
                  isDisabled={disabled}
                  data-no-drag
                  onPress={() =>
                    onResponse({ tokenIds: [...tokenIds, option.id] })
                  }
                >
                  {option.text}
                </Button>
              ))}
          </div>
        </>
      ) : effectiveKind === "dictation" ||
        (effectiveKind === "" && question.gradingType === undefined) ? (
        <div className="flex flex-col gap-2" data-no-drag>
          <TextField
            value={response && "text" in response ? response.text : ""}
            onChange={(text) => onResponse({ text })}
            isDisabled={disabled}
          >
            <Label>پاسخ</Label>
            <InputGroup>
              <InputGroup.Input
                ref={dictationInputRef}
                dir="ltr"
                lang="de"
                autoComplete="off"
                spellCheck={false}
                data-no-drag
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
        <p>ارزیابی معتبر این تمرین در دسترس نیست؛ امتیازی ثبت نمی‌شود.</p>
      )}
    </div>
  );
}
