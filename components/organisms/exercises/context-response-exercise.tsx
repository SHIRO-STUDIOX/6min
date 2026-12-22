"use client";

import type { PublicQuestion } from "@/lib/contracts/content";
import type { QuestionSubmissionAnswer } from "@/lib/contracts/attempt";
import { QuestionMediaBar } from "@/components/molecules/exercise/question-media-bar";
import { LocalVoiceCompare } from "@/components/molecules/exercise/local-voice-compare";
import { ChoiceExercise } from "./choice-exercise";
import { FillBlankExercise } from "./fill-blank-exercise";

export interface ContextResponseExerciseProps {
  question: PublicQuestion;
  response: QuestionSubmissionAnswer | null;
  onResponse: (value: QuestionSubmissionAnswer) => void;
  videoUrl?: string;
  isDisabled?: boolean;
  className?: string;
}

export function ContextResponseExercise({
  question,
  response,
  onResponse,
  videoUrl,
  isDisabled = false,
  className = "",
}: ContextResponseExerciseProps) {
  const effectiveGrading = question.gradingType ?? (question.options?.length ? "choice" : "text");
  const contextTurns = question.contextTurns ?? [];

  return (
    <div
      data-no-drag
      data-exercise-view="context-response"
      className={`flex flex-col gap-3 ${className}`.trim()}
    >
      {contextTurns.length > 0 && (
        <div
          dir="ltr"
          lang="de"
          style={{ fontFeatureSettings: "normal" }}
          className="flex flex-col gap-2 rounded-2xl border border-separator/70 bg-surface-secondary/50 p-3"
        >
          {contextTurns.map((turn, idx) => (
            <div key={`${turn.speaker}-${idx}`} className="flex flex-col gap-0.5 text-start">
              <span className="text-[11px] font-semibold text-accent">
                {turn.speaker}
              </span>
              <p className="text-xs leading-relaxed text-foreground">{turn.text}</p>
            </div>
          ))}
        </div>
      )}

      {question.media && (
        <QuestionMediaBar
          media={question.media}
          videoUrl={videoUrl}
          isDisabled={isDisabled}
        />
      )}

      {effectiveGrading === "choice" ? (
        <ChoiceExercise
          question={{ ...question, media: undefined }}
          value={response && "choiceId" in response ? response.choiceId : null}
          onChange={(choiceId) => onResponse({ choiceId })}
          isDisabled={isDisabled}
        />
      ) : (
        <FillBlankExercise
          question={{ ...question, media: undefined }}
          textValue={response && "text" in response ? response.text : ""}
          slotsValue={response && "slots" in response ? response.slots : {}}
          onTextChange={(text) => onResponse({ text })}
          onSlotsChange={(slots) => onResponse({ slots })}
          isDisabled={isDisabled}
        />
      )}

      <LocalVoiceCompare
        allowLocalRecording={Boolean(question.allowLocalRecording)}
        isDisabled={isDisabled}
      />
    </div>
  );
}
