"use client";

import { useState } from "react";
import { Button } from "@heroui/react";

import { LofiExerciseWidget } from "./lofi-exercise-widgets";
import { InlineChoiceChips, LoopyInlineRow } from "./lofi-inline-chips";
import { InlineExerciseMadLibsSample } from "./lofi-madlibs";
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
  userName?: string;
}

export interface LofiPostCardThreadProps {
  lesson: LofiLesson;
  state: LofiLessonState;
  mobileFrame: boolean;
  userName?: string;
  onStartExercises: () => void;
  onSubmitExerciseAnswer: (
    exerciseId: string,
    payload: { isCorrect: boolean; summaryText: string; ltrSummary?: string },
  ) => void;
  onSkipToNextExercise: (exerciseId: string) => void;
  onGoNextLesson: () => void;
}

/** Playful Loopy stream row with animated white circular avatar, or compact user reply chip. */
function StreamEntry({
  entry,
  avatarLoop = false,
}: {
  entry: LofiChatBubble;
  avatarLoop?: boolean;
}) {
  if (entry.role === "lupi") {
    const toneClass =
      entry.tone === "success" || entry.tone === "error" ? "font-medium" : "";

    return (
      <div data-entry="lupi">
        <LoopyInlineRow
          avatarLoop={avatarLoop}
          avatarSize={42}
          avatarState="wave"
          tone={entry.tone ?? "default"}
        >
          <div className="flex flex-col gap-1">
            <p className={`text-[14.5px] leading-[1.75] ${toneClass}`.trim()}>
              {entry.text}
            </p>
            {entry.ltrText && (
              <p
                className="text-sm font-medium opacity-90"
                dir="ltr"
                lang="de"
                style={{ fontFeatureSettings: "normal" }}
              >
                {entry.ltrText}
              </p>
            )}
          </div>
        </LoopyInlineRow>
      </div>
    );
  }

  return (
    <div className="flex justify-start" data-entry="user">
      <div className="ios-squircle-bubble inline-flex h-auto min-h-[42px] max-w-[85%] flex-col items-start justify-center break-words whitespace-pre-wrap border-0 bg-accent px-4 py-2.5 text-right text-sm leading-[1.7] text-accent-foreground shadow-none">
        {entry.kind === "voice" ? (
          <p className="font-tabular text-xs font-medium text-accent-foreground/85">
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
    </div>
  );
}

/** Short playful Loopy intro rendered ABOVE the vertically centered video card. */
export function LofiPreCardThread({
  lesson,
  mobileFrame,
  userName,
}: LofiPreCardThreadProps) {
  const columnStyle = {
    maxWidth: mobileFrame ? "350px" : "min(500px, calc(100vw - 40px))",
  };

  if (lesson.status === "coming-soon") {
    return null;
  }

  const introLines = lesson.lupiWelcome;

  if (introLines.length === 0) return null;

  const greetingLead =
    lesson.number === 1
      ? userName?.trim()
        ? `سلام ${userName.trim()}! 👋 `
        : "سلام رفیق! 👋 "
      : "";

  return (
    <div
      className="mx-auto flex w-full flex-col justify-end gap-2 pt-3 pb-3"
      data-lofi-pre-card
      dir="rtl"
      style={{
        ...columnStyle,
        minHeight: mobileFrame
          ? "max(0px, calc((100% - 350px - 80px) / 2))"
          : "max(0px, calc((100% - min(500px, calc(100vw - 40px)) - 80px) / 2))",
      }}
    >
      {introLines.map((msg, idx) => (
        <StreamEntry
          key={`welcome-${lesson.number}-${idx}`}
          avatarLoop={idx === 0}
          entry={{
            id: `welcome-${lesson.number}-${idx}`,
            role: "lupi",
            text: idx === 0 ? `${greetingLead}${msg}` : msg,
          }}
        />
      ))}
    </div>
  );
}

/** Continuation playful prose, inline chips, exercises, and feedback rendered BELOW the video card. */
export function LofiPostCardThread({
  lesson,
  state,
  mobileFrame,
  onStartExercises,
  onSubmitExerciseAnswer,
  onSkipToNextExercise,
  onGoNextLesson,
}: LofiPostCardThreadProps) {
  const [showTip, setShowTip] = useState(false);
  const [showMadLibsDemo, setShowMadLibsDemo] = useState(false);

  const columnStyle = {
    maxWidth: mobileFrame ? "350px" : "min(500px, calc(100vw - 40px))",
  };

  if (lesson.status === "coming-soon") {
    return (
      <div
        className="mx-auto flex w-full flex-col gap-3 pt-4 pb-28"
        data-lofi-chat-thread
        dir="rtl"
        style={columnStyle}
      >
        <LoopyInlineRow avatarLoop={false} avatarSize={42} avatarState="idle">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-foreground">
              اینجا فعلاً داره آماده می‌شه ✨
            </p>
            <p className="text-sm leading-relaxed text-muted">
              درس‌های ۰۱ تا ۳۰ الان بازن و منتظر تو! 🚀
            </p>
          </div>
        </LoopyInlineRow>
      </div>
    );
  }

  const visibleExercises = state.videoCompleted
    ? lesson.exercises.slice(0, state.stepIndex + 1)
    : [];

  return (
    <div
      className="mx-auto flex w-full flex-col gap-5 pt-4 pb-36"
      data-lofi-chat-thread
      dir="rtl"
      style={columnStyle}
    >
      {/* Inline HeroUI chip choices before starting exercises */}
      {!state.videoCompleted && (
        <div className="flex flex-col gap-2.5">
          <LoopyInlineRow
            avatarLoop={false}
            avatarSize={42}
            avatarState="wave"
            footer={
              <InlineChoiceChips
                ariaLabel="شروع تمرین"
                options={[
                  { id: "start", label: "بریم تمرین 🚀" },
                  { id: "madlibs", label: "تست جمله‌ساز ✨" },
                  { id: "tip", label: "یه نکته بگو 💡" },
                ]}
                onSelect={(id) => {
                  if (id === "start") {
                    onStartExercises();
                  } else if (id === "madlibs") {
                    setShowMadLibsDemo((prev) => !prev);
                  } else {
                    setShowTip((prev) => !prev);
                  }
                }}
              />
            }
          >
            <p className="text-[14.5px] leading-[1.75] text-foreground">
              ویدیو رو دیدی؟ هر وقت اوکی بودی بزن بریم! 🎬
            </p>
          </LoopyInlineRow>

          {showMadLibsDemo && (
            <InlineExerciseMadLibsSample
              onClose={() => setShowMadLibsDemo(false)}
            />
          )}

          {showTip && (
            <StreamEntry
              entry={{
                id: `tip-${lesson.number}`,
                role: "lupi",
                text: "راز کوچیک: اگه تو تمرین‌ها اشتباه کردی هیچ ایرادی نداره — لوپی کنارت می‌مونه تا قشنگ جا بیفته! 😉",
              }}
            />
          )}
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
                  className="h-9 min-h-9 rounded-full border-0 bg-surface px-4 text-xs text-muted shadow-none hover:text-foreground"
                  size="sm"
                  variant="secondary"
                  onPress={() => onSkipToNextExercise(exercise.id)}
                >
                  رد کردن ⏭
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
          className="flex flex-col gap-3"
          data-lofi-lesson-summary
        >
          <LoopyInlineRow
            avatarLoop
            avatarSize={42}
            avatarState="wave"
            footer={
              lesson.number < 60 ? (
                <Button
                  className="font-tabular h-10 min-h-10 rounded-full border-0 bg-foreground px-5 text-xs font-semibold text-background shadow-none"
                  size="sm"
                  variant="primary"
                  onPress={onGoNextLesson}
                >
                  بریم درس {padLessonNumber(lesson.number + 1)} 🚀
                </Button>
              ) : undefined
            }
            tone="success"
          >
            <p className="text-[14.5px] font-medium leading-[1.75]">
              {lesson.closingSummaryFa}
            </p>
          </LoopyInlineRow>
        </div>
      )}
    </div>
  );
}
