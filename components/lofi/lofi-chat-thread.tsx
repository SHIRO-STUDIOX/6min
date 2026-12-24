"use client";

import { Button } from "@heroui/react";

import { LofiExerciseWidget } from "./lofi-exercise-widgets";
import {
  formatMmSs,
  padLessonNumber,
  type LofiChatBubble,
  type LofiLesson,
  type LofiLessonState,
} from "./lofi-mock-data";

export interface LofiPreCardThreadProps {
  lesson: LofiLesson;
  mobileFrame: boolean;
}

export interface LofiPostCardThreadProps {
  lesson: LofiLesson;
  state: LofiLessonState;
  mobileFrame: boolean;
  onStartExercises: () => void;
  onSubmitExerciseAnswer: (
    exerciseId: string,
    payload: { isCorrect: boolean; summaryText: string; ltrSummary?: string },
  ) => void;
  onSkipToNextExercise: (exerciseId: string) => void;
  onGoNextLesson: () => void;
}

/** Pure editorial stream row — zero chat bubbles, tails, or avatars. */
function StreamEntry({ entry }: { entry: LofiChatBubble }) {
  if (entry.role === "lupi") {
    const toneClass =
      entry.tone === "success"
        ? "text-success"
        : entry.tone === "error"
          ? "text-danger"
          : "text-foreground/90";

    return (
      <div
        className="flex flex-col gap-1.5 rounded-2xl bg-surface/65 px-4 py-3 text-start backdrop-blur-xl"
        data-entry="lupi"
      >
        <p className={`text-[15px] leading-[1.85] ${toneClass}`}>
          {entry.text}
        </p>
        {entry.ltrText && (
          <p
            className="text-sm font-medium text-foreground"
            dir="ltr"
            lang="de"
            style={{ fontFeatureSettings: "normal" }}
          >
            {entry.ltrText}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-start rounded-2xl bg-surface/80 px-4 py-3 text-sm text-foreground backdrop-blur-xl"
      data-entry="user"
    >
      {entry.kind === "voice" ? (
        <p className="font-tabular text-xs font-medium text-muted">
          ویس تستی · {formatMmSs(entry.durationSec ?? 3)}
        </p>
      ) : entry.ltrText ? (
        <p dir="ltr" lang="de" style={{ fontFeatureSettings: "normal" }}>
          {entry.ltrText}
        </p>
      ) : (
        <p>{entry.text}</p>
      )}
    </div>
  );
}

/** Editorial context/chat text rendered ABOVE the vertically centered video card. */
export function LofiPreCardThread({
  lesson,
  mobileFrame,
}: LofiPreCardThreadProps) {
  const columnStyle = {
    maxWidth: mobileFrame ? "350px" : "min(500px, calc(100vw - 40px))",
  };

  if (lesson.status === "coming-soon") {
    return null;
  }

  const introLines = lesson.lupiWelcome;

  if (introLines.length === 0) return null;

  return (
    <div
      data-lofi-pre-card
      className="mx-auto flex w-full flex-col justify-end gap-2 pt-3 pb-3"
      dir="rtl"
      style={{
        ...columnStyle,
        minHeight: mobileFrame
          ? "max(0px, calc((100% - 350px - 80px) / 2))"
          : "max(0px, calc((100% - min(500px, calc(100vw - 40px)) - 80px) / 2))",
      }}
    >
      <div className="flex flex-col gap-2">
        {introLines.map((msg, idx) => (
          <StreamEntry
            key={`welcome-${lesson.number}-${idx}`}
            entry={{
              id: `welcome-${lesson.number}-${idx}`,
              role: "lupi",
              text: msg,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/** Continuation editorial prose, exercises, and feedback rendered BELOW the video card. */
export function LofiPostCardThread({
  lesson,
  state,
  mobileFrame,
  onStartExercises,
  onSubmitExerciseAnswer,
  onSkipToNextExercise,
  onGoNextLesson,
}: LofiPostCardThreadProps) {
  const columnStyle = {
    maxWidth: mobileFrame ? "350px" : "min(500px, calc(100vw - 40px))",
  };

  if (lesson.status === "coming-soon") {
    return (
      <div
        data-lofi-chat-thread
        className="mx-auto flex w-full flex-col gap-2 pt-4 pb-28"
        dir="rtl"
        style={columnStyle}
      >
        <div className="flex flex-col gap-2 rounded-3xl bg-surface/65 p-5 backdrop-blur-xl">
          <p className="text-base font-semibold text-foreground">
            این قسمت در فاز دوم اضافه می‌شود
          </p>
          <p className="text-sm leading-relaxed text-muted">
            درس‌های ۰۱ تا ۳۰ برای تست جریان ویدیو و تمرین فعال هستند.
          </p>
        </div>
      </div>
    );
  }

  const visibleExercises = state.videoCompleted
    ? lesson.exercises.slice(0, state.stepIndex + 1)
    : [];

  return (
    <div
      data-lofi-chat-thread
      className="mx-auto flex w-full flex-col gap-5 pt-4 pb-28"
      dir="rtl"
      style={columnStyle}
    >
      {/* Before video completion action */}
      {!state.videoCompleted && (
        <div className="flex flex-col items-start">
          <Button
            data-lofi-open-exercises
            className="h-11 min-h-11 rounded-full border-0 bg-surface px-5 text-sm font-semibold text-foreground shadow-none hover:bg-surface-secondary"
            size="sm"
            variant="secondary"
            onPress={onStartExercises}
          >
            ویدیو را دیدم — بریم سراغ تمرین
          </Button>
        </div>
      )}

      {/* Scripted prose + flat surface exercises */}
      {visibleExercises.map((exercise) => {
        const isSolved = state.completedExerciseIds.includes(exercise.id);
        const stepEntries = state.bubblesByStep[exercise.id] ?? [];
        const failedCount = state.failedAttemptCount[exercise.id] ?? 0;

        return (
          <div key={exercise.id} className="flex flex-col gap-3.5">
            <StreamEntry
              entry={{
                id: `intro-${exercise.id}`,
                role: "lupi",
                text: exercise.lupiIntroFa,
              }}
            />

            <LofiExerciseWidget
              exercise={exercise}
              isSolved={isSolved}
              onSubmitAnswer={(payload) =>
                onSubmitExerciseAnswer(exercise.id, payload)
              }
            />

            {stepEntries.length > 0 && (
              <div className="flex flex-col gap-2.5">
                {stepEntries.map((entry) => (
                  <StreamEntry key={entry.id} entry={entry} />
                ))}
              </div>
            )}

            {!isSolved && failedCount > 0 && (
              <div className="flex justify-end">
                <Button
                  className="h-10 min-h-10 rounded-full border-0 bg-surface px-4 text-xs text-muted shadow-none hover:text-foreground"
                  size="sm"
                  variant="secondary"
                  onPress={() => onSkipToNextExercise(exercise.id)}
                >
                  عبور
                </Button>
              </div>
            )}
          </div>
        );
      })}

      {/* Free test entries sent from the bottom composer */}
      {state.freeMessages.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {state.freeMessages.map((entry) => (
            <StreamEntry key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      {/* End of lesson summary */}
      {state.lessonFinished && (
        <div
          data-lofi-lesson-summary
          className="flex flex-col items-start gap-4 rounded-3xl bg-surface/90 p-5"
        >
          <p className="text-sm leading-relaxed text-foreground">
            {lesson.closingSummaryFa}
          </p>
          {lesson.number < 60 && (
            <Button
              className="font-tabular h-11 min-h-11 rounded-full border-0 bg-foreground px-5 text-sm font-semibold text-background shadow-none"
              size="sm"
              variant="primary"
              onPress={onGoNextLesson}
            >
              رفتن به درس {padLessonNumber(lesson.number + 1)}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
