"use client";

import type { CSSProperties } from "react";

import { memo, useCallback, useEffect, useRef } from "react";
import { Button, ProgressBar } from "@heroui/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
} from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";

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
  /** 0 = fully expanded in view, 1 = scrolled up and docked into sticky mini card. */
  scrollCollapse?: number;
  onSelectLesson: (lessonNumber: number) => void;
  onTogglePlay: (lessonNumber: number) => void;
  onSimulate80: (lessonNumber: number) => void;
}

export interface LofiStickyMiniBarProps {
  visible: boolean;
  lesson: LofiLesson;
  progress: number;
  isPlaying: boolean;
  videoCompleted: boolean;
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
      className="shrink-0 snap-center opacity-100"
      data-lesson-card={lesson.number}
      dir="rtl"
      style={{
        filter: isActive ? undefined : "blur(3px)",
        height: "var(--card-width)",
        width: "var(--card-width)",
      }}
    >
      <article
        className={`ios-squircle-card flex h-full w-full flex-col justify-between bg-surface ${
          mobileFrame ? "p-4" : "p-4 sm:p-6"
        }`}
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
          className={`ios-squircle-surface my-auto flex aspect-video w-full flex-col items-center justify-center gap-1 border-0 transition-colors motion-reduce:transition-none ${
            isComingSoon
              ? "bg-surface-secondary text-muted"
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
              <ProgressBar
                aria-label={`پیشرفت ویدیوی درس ${padLessonNumber(lesson.number)}`}
                className="w-full"
                color="default"
                dir="ltr"
                maxValue={100}
                minValue={0}
                value={progress}
              >
                <ProgressBar.Track className="h-1.5 w-full overflow-hidden rounded-full bg-surface-tertiary">
                  <ProgressBar.Fill className="bg-foreground" />
                </ProgressBar.Track>
              </ProgressBar>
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

/** Compact sticky mini video card docked at the top when scrolling past the full card (zero scroll bounce). */
export function LofiStickyMiniBar({
  visible,
  lesson,
  progress,
  isPlaying,
  videoCompleted,
  mobileFrame,
  onSelectLesson,
  onTogglePlay,
  onScrollToCard,
}: LofiStickyMiniBarProps) {
  const prefersReduced = useReducedMotion();
  const isComingSoon = lesson.status === "coming-soon";
  const currentSec = Math.round((progress / 100) * lesson.durationSec);
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));

  const statusBadge = isComingSoon
    ? { label: "به‌زودی", className: "bg-surface-secondary text-muted" }
    : videoCompleted
      ? {
          label: "تکمیل شد",
          className: "bg-success-soft text-success-soft-foreground",
        }
      : isPlaying
        ? {
            label: "در حال پخش",
            className: "bg-accent-soft text-accent-soft-foreground",
          }
        : {
            label: `${clampedProgress}%`,
            className: "bg-surface-secondary text-muted",
          };

  return (
    <AnimatePresence>
      {visible && (
        <m.div
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="pointer-events-none absolute inset-x-0 top-2 z-30 px-3"
          data-lofi-mini-bar
          data-mini-video-state={
            isComingSoon
              ? "coming-soon"
              : videoCompleted
                ? "completed"
                : isPlaying
                  ? "playing"
                  : "paused"
          }
          dir="rtl"
          exit={
            prefersReduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.96, y: -14 }
          }
          initial={
            prefersReduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.96, y: -14 }
          }
          transition={
            prefersReduced
              ? { duration: 0.12 }
              : { damping: 28, stiffness: 360, type: "spring" }
          }
        >
          <div
            className="ios-squircle-card pointer-events-auto mx-auto flex w-full flex-col gap-2 border-0 bg-surface p-2 shadow-none"
            style={{
              maxWidth: mobileFrame ? "366px" : "min(500px, calc(100vw - 24px))",
            }}
          >
            <div className="flex items-center gap-2.5">
              {/* Miniaturized 16:9 interactive video preview */}
              <button
                aria-label={
                  isComingSoon
                    ? `درس ${padLessonNumber(lesson.number)} به‌زودی`
                    : isPlaying
                      ? "توقف ویدیو"
                      : "پخش ویدیو"
                }
                className="ios-squircle-surface relative flex aspect-video w-[88px] shrink-0 flex-col items-center justify-center overflow-hidden border-0 bg-surface-secondary text-foreground transition-colors hover:bg-surface-tertiary disabled:opacity-60"
                disabled={isComingSoon}
                type="button"
                onClick={() => {
                  if (!isComingSoon) onTogglePlay(lesson.number);
                }}
              >
                {isComingSoon ? (
                  <span className="text-[10px] font-medium text-muted">
                    به‌زودی
                  </span>
                ) : (
                  <>
                    <span className="inline-flex size-7 items-center justify-center rounded-full bg-foreground text-background">
                      {isPlaying ? (
                        <Pause aria-hidden="true" className="size-3.5 fill-current" />
                      ) : (
                        <Play
                          aria-hidden="true"
                          className="size-3.5 translate-x-[0.5px] fill-current"
                        />
                      )}
                    </span>
                    <span
                      className="font-tabular mt-0.5 text-[9.5px] font-medium text-muted"
                      dir="ltr"
                    >
                      {formatMmSs(currentSec)}
                    </span>
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-surface-tertiary">
                      <span
                        className="block h-full bg-foreground transition-[width] duration-300"
                        style={{ width: `${clampedProgress}%` }}
                      />
                    </span>
                  </>
                )}
              </button>

              {/* Lesson metadata + click to expand back to full video card */}
              <button
                aria-label="بازگشت به کارت کامل ویدیو"
                className="flex min-w-0 flex-1 flex-col items-start gap-1 rounded-xl bg-transparent py-0.5 text-start transition-colors hover:opacity-80"
                type="button"
                onClick={onScrollToCard}
              >
                <div className="flex w-full items-center gap-1.5">
                  <span className="font-tabular shrink-0 text-[11px] font-medium text-muted">
                    {padLessonNumber(lesson.number)} / 60
                  </span>
                  <span
                    className={`font-tabular inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadge.className}`}
                  >
                    {videoCompleted && !isComingSoon && (
                      <Check aria-hidden="true" className="size-2.5 stroke-[3]" />
                    )}
                    {statusBadge.label}
                  </span>
                </div>
                <span className="w-full truncate text-xs font-semibold text-foreground">
                  {lesson.titleFa}
                </span>
                {!isComingSoon && (
                  <span
                    className="font-tabular text-[10.5px] text-muted"
                    dir="ltr"
                  >
                    {formatMmSs(currentSec)} / {formatMmSs(lesson.durationSec)}
                  </span>
                )}
              </button>

              {/* Compact lesson switcher + expand controls */}
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  isIconOnly
                  aria-label="درس قبلی"
                  className="size-8 min-h-8 min-w-8 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
                  isDisabled={lesson.number <= 1}
                  size="sm"
                  variant="secondary"
                  onPress={() => onSelectLesson(lesson.number - 1)}
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Button>

                <Button
                  isIconOnly
                  aria-label="درس بعدی"
                  className="size-8 min-h-8 min-w-8 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
                  isDisabled={lesson.number >= 60}
                  size="sm"
                  variant="secondary"
                  onPress={() => onSelectLesson(lesson.number + 1)}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </Button>

                <Button
                  isIconOnly
                  aria-label="بزرگ‌نمایی کارت ویدیو"
                  className="size-8 min-h-8 min-w-8 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
                  size="sm"
                  variant="secondary"
                  onPress={onScrollToCard}
                >
                  <Maximize2 aria-hidden="true" className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

export function LofiVideoRail({
  lessons,
  activeLessonNumber,
  lessonStates,
  mobileFrame,
  scrollCollapse = 0,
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

  const edgeMask = mobileFrame
    ? activeLessonNumber > 1
      ? "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 3%, black 7%, black 93%, rgba(0,0,0,0.45) 97%, transparent 100%)"
      : "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 3%, black 7%, black 100%)"
    : activeLessonNumber > 1
      ? "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.12) 5%, rgba(0,0,0,0.48) 12%, black 19%, black 81%, rgba(0,0,0,0.48) 88%, rgba(0,0,0,0.12) 95%, transparent 100%)"
      : "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.12) 5%, rgba(0,0,0,0.48) 12%, black 19%, black 100%)";

  const clampedCollapse = Math.max(0, Math.min(1, scrollCollapse));

  return (
    <section
      data-lofi-video-rail
      aria-label="ریل افقی ۶۰ کارت ویدیو"
      className="w-full shrink-0 bg-transparent py-2 transition-[opacity,transform] duration-150 will-change-transform motion-reduce:transition-none"
      data-video-rail-state={
        clampedCollapse >= 0.85
          ? "docked"
          : clampedCollapse > 0.05
            ? "collapsing"
            : "expanded"
      }
      dir="rtl"
      style={{
        opacity: 1 - clampedCollapse * 0.75,
        transform: `scale(${1 - clampedCollapse * 0.08})`,
        transformOrigin: "center top",
      }}
    >
      <div className="relative mx-auto w-full" style={stageVars}>
        <div
          ref={railRef}
          className="flex snap-x snap-mandatory items-stretch gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            WebkitMaskImage: edgeMask,
            maskImage: edgeMask,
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
      </div>
    </section>
  );
}
