"use client";

import type { CSSProperties } from "react";

import { memo, useCallback, useEffect, useRef } from "react";
import { Button } from "@heroui/react";

import {
  formatMmSs,
  padLessonNumber,
  type LofiLesson,
  type LofiLessonState,
} from "./lofi-mock-data";

export interface LofiVideoRailProps {
  lessons: LofiLesson[];
  activeLessonNumber: number;
  lessonStates: Record<number, LofiLessonState>;
  mobileFrame: boolean;
  onSelectLesson: (lessonNumber: number) => void;
  onTogglePlay: (lessonNumber: number) => void;
  onSimulate80: (lessonNumber: number) => void;
}

export interface LofiStickyMiniBarProps {
  lesson: LofiLesson;
  isPlaying: boolean;
  mobileFrame: boolean;
  onSelectLesson: (lessonNumber: number) => void;
  onTogglePlay: (lessonNumber: number) => void;
  onScrollToCard: () => void;
}

interface LofiVideoCardProps {
  lesson: LofiLesson;
  isActive: boolean;
  progress: number;
  isPlaying: boolean;
  videoCompleted: boolean;
  mobileFrame: boolean;
  registerRef: (lessonNumber: number, el: HTMLDivElement | null) => void;
  onSelect: (lessonNumber: number) => void;
  onTogglePlay: (lessonNumber: number) => void;
  onSimulate80: (lessonNumber: number) => void;
}

const LofiVideoCard = memo(function LofiVideoCard({
  lesson,
  isActive,
  progress,
  isPlaying,
  videoCompleted,
  mobileFrame,
  registerRef,
  onSelect,
  onTogglePlay,
  onSimulate80,
}: LofiVideoCardProps) {
  const isComingSoon = lesson.status === "coming-soon";
  const currentSec = Math.round((progress / 100) * lesson.durationSec);

  return (
    <div
      ref={(el) => registerRef(lesson.number, el)}
      aria-current={isActive ? "true" : undefined}
      className={`shrink-0 snap-center transition-opacity duration-200 motion-reduce:transition-none ${
        isActive ? "opacity-100" : "opacity-60 hover:opacity-85"
      }`}
      data-lesson-card={lesson.number}
      dir="rtl"
      style={{
        height: "var(--card-width)",
        width: "var(--card-width)",
      }}
    >
      <article
        className={`flex h-full w-full flex-col justify-between rounded-3xl ${
          mobileFrame ? "p-4" : "p-4 sm:p-6"
        } ${isComingSoon ? "bg-surface/65" : "bg-surface/90"}`}
      >
        {/* Top metadata + heading */}
        <div className="flex flex-col gap-0.5 text-start">
          <div className="flex items-center justify-between gap-2">
            <span className="font-tabular text-[11px] font-medium text-muted">
              {padLessonNumber(lesson.number)} / 60
            </span>
            <span className="text-[11px] text-muted">
              {isComingSoon
                ? "به‌زودی"
                : lesson.status === "locked"
                  ? "قفل"
                  : isActive
                    ? "فعال"
                    : ""}
            </span>
          </div>
          <h2
            className={`font-semibold leading-snug text-foreground ${
              mobileFrame ? "text-base" : "text-lg sm:text-xl"
            }`}
          >
            {lesson.titleFa}
          </h2>
          <p
            className="text-xs text-muted"
            dir="ltr"
            lang="de"
            style={{ fontFeatureSettings: "normal" }}
          >
            {lesson.subtitleDe}
          </p>
        </div>

        {/* Centered 16:9 pure video surface */}
        <button
          aria-label={
            isComingSoon
              ? `درس ${padLessonNumber(lesson.number)} به‌زودی`
              : isActive
                ? isPlaying
                  ? "توقف ویدیوی تستی"
                  : "پخش ویدیوی تستی"
                : `رفتن به درس ${padLessonNumber(lesson.number)}`
          }
          className={`my-auto flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-2xl border-0 transition-colors motion-reduce:transition-none ${
            isComingSoon
              ? "bg-surface-secondary/50 text-muted"
              : "bg-surface-secondary text-foreground hover:bg-surface-tertiary"
          }`}
          data-video-frame={lesson.number}
          type="button"
          onClick={() => {
            if (isComingSoon) {
              if (!isActive) onSelect(lesson.number);

              return;
            }

            if (isActive) {
              onTogglePlay(lesson.number);
            } else {
              onSelect(lesson.number);
            }
          }}
        >
          {isComingSoon ? (
            <span className="text-xs text-muted">به‌زودی</span>
          ) : (
            <>
              <span className="text-xs font-medium text-foreground">
                {isPlaying ? "در حال پخش" : "ویدیو"}
              </span>
              <span className="font-tabular text-[11px] text-muted" dir="ltr">
                {formatMmSs(currentSec)} / {formatMmSs(lesson.durationSec)}
              </span>
            </>
          )}
        </button>

        {/* Bottom progress + action matching BaseCard footer rhythm */}
        <div className="flex flex-col gap-2">
          {!isComingSoon && (
            <>
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>پیشرفت ویدیو</span>
                <span className="font-tabular font-semibold text-foreground">
                  {Math.round(progress)}%
                </span>
              </div>
              <div
                aria-label={`پیشرفت ویدیوی درس ${padLessonNumber(lesson.number)}`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={progress}
                className="h-1.5 w-full overflow-hidden rounded-full bg-surface-tertiary"
                role="progressbar"
              >
                <div
                  className="h-full rounded-full bg-foreground transition-all duration-300 motion-reduce:transition-none"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>
              {isActive && (
                <div className="flex justify-end pt-1">
                  <Button
                    aria-disabled={videoCompleted}
                    className="font-tabular h-9 min-h-9 rounded-full border-0 bg-surface-secondary px-4 text-xs font-medium text-foreground shadow-none hover:bg-surface-tertiary"
                    size="sm"
                    variant="secondary"
                    onPress={() => onSimulate80(lesson.number)}
                  >
                    {videoCompleted
                      ? "تکمیل شد (80%+)"
                      : "شبیه‌سازی پایان (80%)"}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </article>
    </div>
  );
});

/** Overlaid floating mini-bar pill — never removes the card from flow (zero scroll bounce). */
export function LofiStickyMiniBar({
  lesson,
  isPlaying,
  mobileFrame,
  onSelectLesson,
  onTogglePlay,
  onScrollToCard,
}: LofiStickyMiniBarProps) {
  return (
    <div
      data-lofi-mini-bar
      className="pointer-events-none absolute inset-x-0 top-2 z-30 px-3"
      dir="rtl"
    >
      <div
        className="pointer-events-auto mx-auto flex w-full items-center justify-between gap-1.5 rounded-full bg-surface/85 p-1.5 backdrop-blur-xl"
        style={{
          maxWidth: mobileFrame ? "366px" : "min(500px, calc(100vw - 24px))",
        }}
      >
        <Button
          className="h-9 min-h-9 rounded-full border-0 bg-surface-secondary/80 px-3 text-xs text-foreground shadow-none"
          isDisabled={lesson.number <= 1}
          size="sm"
          variant="secondary"
          onPress={() => onSelectLesson(lesson.number - 1)}
        >
          قبلی
        </Button>

        <button
          className="flex h-9 min-h-9 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-transparent px-3 text-center hover:bg-surface-secondary"
          type="button"
          onClick={onScrollToCard}
        >
          <span className="font-tabular shrink-0 text-[11px] text-muted">
            {padLessonNumber(lesson.number)} / 60
          </span>
          <span className="truncate text-xs font-semibold text-foreground">
            {lesson.titleFa}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {lesson.status !== "coming-soon" && (
            <Button
              className="h-9 min-h-9 rounded-full border-0 bg-surface-secondary/80 px-3 text-xs text-foreground shadow-none"
              size="sm"
              variant="secondary"
              onPress={() => onTogglePlay(lesson.number)}
            >
              {isPlaying ? "توقف" : "پخش"}
            </Button>
          )}

          <Button
            className="h-9 min-h-9 rounded-full border-0 bg-surface-secondary/80 px-3 text-xs text-foreground shadow-none"
            isDisabled={lesson.number >= 60}
            size="sm"
            variant="secondary"
            onPress={() => onSelectLesson(lesson.number + 1)}
          >
            بعدی
          </Button>
        </div>
      </div>
    </div>
  );
}

export function LofiVideoRail({
  lessons,
  activeLessonNumber,
  lessonStates,
  mobileFrame,
  onSelectLesson,
  onTogglePlay,
  onSimulate80,
}: LofiVideoRailProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const scrollTimerRef = useRef<number | null>(null);
  const programmaticUntilRef = useRef<number>(0);

  const registerRef = useCallback(
    (lessonNumber: number, el: HTMLDivElement | null) => {
      if (el) {
        cardRefs.current.set(lessonNumber, el);
      } else {
        cardRefs.current.delete(lessonNumber);
      }
    },
    [],
  );

  const scrollCardToCenter = useCallback(
    (lessonNumber: number, behavior: ScrollBehavior) => {
      const cardEl = cardRefs.current.get(lessonNumber);

      if (!cardEl) return;
      programmaticUntilRef.current =
        Date.now() + (behavior === "smooth" ? 650 : 120);
      cardEl.scrollIntoView({
        behavior,
        block: "nearest",
        inline: "center",
      });
    },
    [],
  );

  useEffect(() => {
    scrollCardToCenter(activeLessonNumber, "smooth");
  }, [activeLessonNumber, scrollCardToCenter]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      scrollCardToCenter(activeLessonNumber, "auto");
    });

    return () => window.cancelAnimationFrame(id);
  }, [mobileFrame]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const handleRailScroll = () => {
    if (Date.now() < programmaticUntilRef.current) return;

    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }

    scrollTimerRef.current = window.setTimeout(() => {
      const rail = railRef.current;

      if (!rail) return;
      const railRect = rail.getBoundingClientRect();
      const railCenterX = railRect.left + railRect.width / 2;

      let closestLesson = activeLessonNumber;
      let closestDistance = Number.POSITIVE_INFINITY;

      cardRefs.current.forEach((el, num) => {
        const rect = el.getBoundingClientRect();
        const cardCenterX = rect.left + rect.width / 2;
        const distance = Math.abs(cardCenterX - railCenterX);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestLesson = num;
        }
      });

      if (closestLesson !== activeLessonNumber) {
        onSelectLesson(closestLesson);
      }
    }, 90);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();

      if (tag === "input" || tag === "textarea" || target?.isContentEditable) {
        return;
      }

      if (event.key === "ArrowLeft") {
        if (activeLessonNumber < 60) {
          event.preventDefault();
          onSelectLesson(activeLessonNumber + 1);
        }
      } else if (event.key === "ArrowRight") {
        if (activeLessonNumber > 1) {
          event.preventDefault();
          onSelectLesson(activeLessonNumber - 1);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeLessonNumber, onSelectLesson]);

  // Exact classroom.tsx dimensions & progressive fade blur formula
  const stageVars = {
    "--card-width": mobileFrame ? "350px" : "min(500px, calc(100vw - 40px))",
    "--stage-width": mobileFrame ? "366px" : "min(812px, calc(100vw - 24px))",
    "--stage-pad": "calc((var(--stage-width) - var(--card-width)) / 2)",
    maxWidth: "var(--stage-width)",
  } as CSSProperties;

  return (
    <section
      data-lofi-video-rail
      aria-label="ریل افقی ۶۰ کارت ویدیو"
      className="w-full shrink-0 bg-transparent py-2"
      dir="rtl"
    >
      <div
        className="relative mx-auto w-full overflow-hidden rounded-3xl"
        style={stageVars}
      >
        <div
          ref={railRef}
          className="flex snap-x snap-mandatory items-stretch gap-[6px] overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            paddingInline: "var(--stage-pad)",
            scrollSnapType: "x mandatory",
            touchAction: "pan-x",
          }}
          onScroll={handleRailScroll}
        >
          {lessons.map((lesson) => {
            const state = lessonStates[lesson.number];

            return (
              <LofiVideoCard
                key={lesson.number}
                isActive={lesson.number === activeLessonNumber}
                isPlaying={Boolean(state?.isPlaying)}
                lesson={lesson}
                mobileFrame={mobileFrame}
                progress={state?.videoProgress ?? 0}
                registerRef={registerRef}
                videoCompleted={Boolean(state?.videoCompleted)}
                onSelect={onSelectLesson}
                onSimulate80={onSimulate80}
                onTogglePlay={onTogglePlay}
              />
            );
          })}
        </div>

        {/* Progressive 16px backdrop blur on left edge (next card in RTL) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 bottom-0 left-0 z-30 select-none overflow-hidden ${
            mobileFrame ? "w-12" : "w-24 sm:w-32 md:w-40"
          }`}
        >
          <div
            className="absolute inset-0"
            style={{
              WebkitBackdropFilter: "blur(16px)",
              WebkitMaskImage:
                "linear-gradient(to left, transparent 0%, rgba(0, 0, 0, 0.25) 30%, rgba(0, 0, 0, 0.7) 65%, black 100%)",
              backdropFilter: "blur(16px)",
              maskImage:
                "linear-gradient(to left, transparent 0%, rgba(0, 0, 0, 0.25) 30%, rgba(0, 0, 0, 0.7) 65%, black 100%)",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-background/25 to-background/90" />
        </div>

        {/* Progressive 16px backdrop blur on right edge when previous card exists */}
        {activeLessonNumber > 1 && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 bottom-0 right-0 z-30 select-none overflow-hidden ${
              mobileFrame ? "w-12" : "w-24 sm:w-32 md:w-40"
            }`}
          >
            <div
              className="absolute inset-0"
              style={{
                WebkitBackdropFilter: "blur(16px)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.25) 30%, rgba(0, 0, 0, 0.7) 65%, black 100%)",
                backdropFilter: "blur(16px)",
                maskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.25) 30%, rgba(0, 0, 0, 0.7) 65%, black 100%)",
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-background/25 to-background/90" />
          </div>
        )}
      </div>
    </section>
  );
}
