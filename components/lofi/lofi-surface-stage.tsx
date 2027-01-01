"use client";

import type { ReactNode } from "react";

import { useEffect, useRef } from "react";
import { Button, Chip } from "@heroui/react";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Pause,
  Play,
} from "lucide-react";

import { KLOOCH_CLIPS, type KloochState } from "./klooch-clips";
import { KloochMascot } from "./klooch-mascot";
import { padLessonNumber, type LofiLesson } from "./lofi-mock-data";

export interface LofiDockedSurfaceBarProps {
  visible: boolean;
  lesson: LofiLesson;
  isPlaying: boolean;
  mobileFrame: boolean;
  mascotState?: KloochState;
  onExpandLoopy: () => void;
  onOpenVideoOverlay: () => void;
  onTogglePlay: () => void;
  onSelectLesson: (lessonNumber: number) => void;
}

function statusChipColor(
  state: KloochState,
): "default" | "accent" | "success" | "warning" | "danger" {
  if (state === "thinking" || state === "listening" || state === "talking") {
    return "accent";
  }
  if (state === "correct" || state === "celebrating") return "success";
  if (state === "incorrect") return "danger";
  if (state === "encouraging") return "warning";

  return "default";
}

function statusLabelFa(state: KloochState): string {
  if (state === "idle") return "آماده";

  return KLOOCH_CLIPS[state].label;
}

/**
 * Compact docked top bar shown on lesson pages once scrolled into Surface 3 (chat):
 * - Top row: circular Klooch avatar Orb + slim Video ribbon
 * - Directly beneath the card: live HeroUI status Chip showing Klooch's current state (e.g. «فکر کردن»)
 */
export function LofiDockedSurfaceBar({
  visible,
  lesson,
  isPlaying,
  mobileFrame,
  mascotState = "idle",
  onExpandLoopy,
  onOpenVideoOverlay,
  onTogglePlay,
  onSelectLesson,
}: LofiDockedSurfaceBarProps) {
  const swipeStartX = useRef<number | null>(null);

  if (!visible) return null;

  const isComingSoon = lesson.status === "coming-soon";

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-1 z-30 px-3 pt-[env(safe-area-inset-top)]"
      data-lofi-docked-bar
      data-video-card-status="docked"
      dir="rtl"
      onPointerDown={(e) => {
        swipeStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (swipeStartX.current === null) return;
        const delta = e.clientX - swipeStartX.current;
        swipeStartX.current = null;
        if (Math.abs(delta) < 56) return;
        if (delta > 0 && lesson.number < 60) onSelectLesson(lesson.number + 1);
        else if (delta < 0 && lesson.number > 1)
          onSelectLesson(lesson.number - 1);
      }}
    >
      <div
        className="pointer-events-auto mx-auto flex w-full flex-col items-center gap-3"
        style={{
          maxWidth: mobileFrame ? "366px" : "min(500px, calc(100vw - 24px))",
        }}
      >
        {/* Centered larger circular Kolokh orb with live status chip resting on its bottom edge */}
        <div
          aria-live="polite"
          className="relative flex flex-col items-center"
          data-klooch-status-strip
          data-klooch-status={mascotState}
          role="status"
        >
          <Button
            isIconOnly
            aria-label={`باز کردن سطح کلوخ (${statusLabelFa(mascotState)})`}
            className="size-20 min-h-20 min-w-20 shrink-0 overflow-hidden rounded-full border-0 bg-surface p-0 shadow-none hover:bg-surface-secondary"
            data-loopy-orb
            variant="secondary"
            onPress={onExpandLoopy}
          >
            <KloochMascot
              autoChain={false}
              className="size-20"
              state={mascotState}
            />
          </Button>

          <Chip
            className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 gap-1.5 whitespace-nowrap bg-surface px-2.5 py-0.5 text-xs font-medium shadow-none"
            color={statusChipColor(mascotState)}
            size="sm"
            variant="soft"
          >
            <Chip.Label className="inline-flex items-center gap-1.5">
              {(mascotState === "thinking" || mascotState === "listening") && (
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-current motion-safe:animate-pulse"
                />
              )}
              <span>{statusLabelFa(mascotState)}</span>
            </Chip.Label>
          </Chip>
        </div>

        {/* Surface 2 collapsed: Slim Video ribbon neatly below the centered orb */}
        <div className="ios-squircle-bubble-sm flex min-h-11 w-full items-center gap-1 bg-surface p-1">
          <Button
            isIconOnly
            aria-label={
              isComingSoon
                ? `درس ${padLessonNumber(lesson.number)} به‌زودی`
                : isPlaying
                  ? "توقف ویدیو"
                  : "پخش ویدیو"
            }
            className="size-11 min-h-11 min-w-11 shrink-0 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
            isDisabled={isComingSoon}
            size="sm"
            variant="secondary"
            onPress={() => {
              if (!isComingSoon) onTogglePlay();
            }}
          >
            {isPlaying ? (
              <Pause aria-hidden="true" className="size-4 fill-current" />
            ) : (
              <Play
                aria-hidden="true"
                className="size-4 translate-x-[0.5px] fill-current"
              />
            )}
          </Button>

          <Button
            aria-label="باز کردن ویدیوی درس روی چت"
            className="h-11 min-h-11 min-w-0 flex-1 justify-start rounded-full border-0 bg-transparent px-2 text-start text-xs font-semibold text-foreground shadow-none hover:bg-surface-secondary"
            size="sm"
            variant="ghost"
            onPress={onOpenVideoOverlay}
          >
            <span className="truncate">{lesson.titleFa}</span>
          </Button>

          <Button
            isIconOnly
            aria-label="درس قبلی"
            className="size-11 min-h-11 min-w-11 shrink-0 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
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
            className="size-11 min-h-11 min-w-11 shrink-0 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
            isDisabled={lesson.number >= 60}
            size="sm"
            variant="secondary"
            onPress={() => onSelectLesson(lesson.number + 1)}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface LofiLoopySurfaceProps {
  collapseProgress: number;
  briefed: boolean;
  credited: boolean;
  isComingSoon: boolean;
  fillAvailable?: boolean;
  lessonNumber: number;
  lessonTitleFa: string;
  userName?: string;
  liveMascotState?: KloochState;
  onConfirmBriefing?: () => void;
}

/**
 * Surface 1 (Loopy character + personality-rich guiding stage):
 * - Before video credit (`fillAvailable`): expands vertically right down to the top
 *   of the Video surface (6px gap), keeping Loopy's action button inside this card
 *   with zero chat surface or floating bottom dock visible.
 * - After video credit: smoothly settles to ~40dvh and morphs into the top Orb on scroll.
 */
export function LofiLoopySurface({
  collapseProgress,
  briefed,
  credited,
  isComingSoon,
  fillAvailable = false,
  lessonNumber,
  lessonTitleFa,
  userName,
  liveMascotState,
  onConfirmBriefing,
}: LofiLoopySurfaceProps) {
  const clamped = Math.max(0, Math.min(1, collapseProgress));
  const cleanName = userName?.trim() ?? "";
  const stepKey = `${lessonNumber}:${isComingSoon ? "soon" : !briefed ? "brief" : credited ? "ready" : "watch"}`;

  const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

  let heading = "";
  let lineOne = "";
  let topicLine: string | null = null;
  let ctaLabel: string | null = null;
  let mascotState: KloochState = "idle";

  if (isComingSoon) {
    heading = `درس ${lessonNumber.toLocaleString("fa-IR")} · ${lessonTitleFa}`;
    lineOne = "این درس هنوز تو راهه. من یه چُرت ریز می‌زنم.";
    mascotState = "sleeping";
  } else if (!briefed) {
    if (lessonNumber === 1) {
      heading = cleanName
        ? `خب ${cleanName}، بریم سر اولین درس؟`
        : "خب، آماده‌ای؟ من که از زنگ قبل اینجام.";
      lineOne = "اول یه ویدیوی کوتاه می‌بینیم. بعدش توی چت با هم تمرین می‌کنیم.";
      topicLine = `درس اول: ${lessonTitleFa}`;
      ctaLabel = "گرفتم، ویدیو رو باز کن";
      mascotState = "welcome";
    } else {
      heading = `رسیدیم به درس ${lessonNumber.toLocaleString("fa-IR")}!`;
      lineOne = "اول ویدیو رو می‌بینیم، بعد توی چت تمرین می‌کنیم.";
      topicLine = lessonTitleFa;
      ctaLabel = "گرفتم";
      mascotState = "talking";
    }
  } else if (!credited) {
    heading = lessonNumber === 1 ? "ب-بزن بریم!" : "ویدیو همین پایینه.";
    lineOne = "راحت ببین. من جامو نگه می‌دارم. تخصصمه.";
    mascotState = "lets-go";
  } else {
    heading = "خب، حالا نوبت ما دوتاست.";
    lineOne = "آماده‌ای؟ بیا پایین توی چت.";
    mascotState = liveMascotState ?? "celebrating";
  }

  return (
    <section
      aria-label="سطح کاراکتر کلوخ"
      className={`ios-squircle-card relative flex w-full flex-col items-center justify-between overflow-hidden bg-surface p-4 text-center transition-[opacity,transform] duration-150 will-change-transform motion-reduce:transition-none sm:p-6 ${
        fillAvailable ? "min-h-[260px] flex-1" : "shrink-0"
      }`}
      data-lofi-briefed={briefed ? "true" : "false"}
      data-lofi-surface="loopy"
      style={{
        height: fillAvailable ? undefined : "clamp(210px, 40dvh, 340px)",
        opacity: 1 - clamped * 0.85,
        transform: `scale(${1 - clamped * 0.14}) translateY(${clamped * -18}px)`,
        transformOrigin: "center top",
      }}
    >
      {/* Klooch animated video mascot (double-buffered alpha WebM + MP4 fallback) */}
      <div className="flex flex-1 items-center justify-center">
        <KloochMascot
          ariaLabel="شخصیت کلوخ"
          className={
            fillAvailable
              ? "size-56 max-h-[42dvh] max-w-[78vw] sm:size-64"
              : "size-32 sm:size-36"
          }
          state={mascotState}
        />
      </div>

      {/* Staggered personality-matched copy + inline interaction inside Loopy's own surface */}
      <div
        key={stepKey}
        className="flex w-full max-w-sm flex-col items-center gap-3"
      >
        <h2
          className="shish-blur-in text-lg leading-snug font-bold text-foreground sm:text-xl"
          style={delay(160)}
        >
          {heading}
        </h2>

        <p
          className="shish-blur-in text-sm leading-6 text-muted"
          style={delay(320)}
        >
          {lineOne}
        </p>

        {topicLine && (
          <span
            className="shish-blur-in rounded-full bg-surface-secondary px-3 py-1 text-xs font-medium text-foreground"
            style={delay(460)}
          >
            {topicLine}
          </span>
        )}

        {ctaLabel && onConfirmBriefing && (
          <div className="shish-pop-in w-full pt-1" style={delay(600)}>
            <Button
              className="min-h-11 w-full rounded-full bg-accent text-sm font-semibold text-accent-foreground shadow-none"
              data-lofi-briefing-confirm
              onPress={onConfirmBriefing}
            >
              {ctaLabel}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

export interface LofiVideoSurfaceSlotProps {
  collapseProgress: number;
  dimmed?: boolean;
  children: ReactNode;
}

/** Surface 2 (6px below Surface 1): frameless 16:9 video container. */
export function LofiVideoSurfaceSlot({
  collapseProgress,
  dimmed = false,
  children,
}: LofiVideoSurfaceSlotProps) {
  const clamped = Math.max(0, Math.min(1, collapseProgress));

  return (
    <section
      aria-label="سطح ویدیوی درس"
      className={`shish-blur-in w-full shrink-0 transition-[opacity,transform] duration-300 ease-out will-change-transform motion-reduce:transition-none ${
        dimmed ? "pointer-events-none select-none" : ""
      }`}
      data-lofi-surface="video"
      data-video-dimmed={dimmed ? "true" : "false"}
      style={{
        opacity: dimmed ? 0.42 : 1 - clamped * 0.65,
        transform: dimmed
          ? "scale(0.985)"
          : `scale(${1 - clamped * 0.06})`,
        transformOrigin: "center top",
      }}
    >
      {children}
    </section>
  );
}

export interface LofiChatSurfaceLockNoticeProps {
  isComingSoon: boolean;
}

/** Calm locked state shown beneath Surface 2 while video watch credit is pending. */
export function LofiChatSurfaceLockNotice({
  isComingSoon,
}: LofiChatSurfaceLockNoticeProps) {
  return (
    <div
      className="flex w-full items-center justify-center gap-2 py-2 text-xs text-muted"
      data-lofi-surface="chat-locked"
    >
      <Lock aria-hidden="true" className="size-3.5 shrink-0" />
      <span>
        {isComingSoon
          ? "چت این درس به‌زودی فعال می‌شود"
          : "پس از دیدن ویدیو، اسکرول به سمت چت باز می‌شود"}
      </span>
    </div>
  );
}

export interface LofiHorizontalLessonSwipeProps {
  activeLessonNumber: number;
  disabled: boolean;
  fillHeight?: boolean;
  onSelectLesson: (lessonNumber: number) => void;
  children: ReactNode;
}

/**
 * Wraps the entire 3-surface lesson stack so horizontal swiping on the top surfaces
 * transitions smoothly between lessons without detaching chat from its lesson.
 */
export function LofiHorizontalLessonSwipe({
  activeLessonNumber,
  disabled,
  fillHeight = false,
  onSelectLesson,
  children,
}: LofiHorizontalLessonSwipeProps) {
  const startRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "video" ||
        tag === "audio" ||
        target?.closest("[data-lofi-guided-thread], [role=dialog]") ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === "ArrowLeft" && activeLessonNumber < 60) {
        event.preventDefault();
        onSelectLesson(activeLessonNumber + 1);
      } else if (event.key === "ArrowRight" && activeLessonNumber > 1) {
        event.preventDefault();
        onSelectLesson(activeLessonNumber - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeLessonNumber, onSelectLesson]);

  return (
    <div
      className={fillHeight ? "flex min-h-0 w-full flex-1 flex-col" : "w-full"}
      onTouchEnd={(e) => {
        if (disabled || !startRef.current) return;
        const touch = e.changedTouches[0];
        if (!touch) return;
        const dx = touch.clientX - startRef.current.x;
        const dy = touch.clientY - startRef.current.y;
        startRef.current = null;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        if (dx > 0 && activeLessonNumber < 60) {
          onSelectLesson(activeLessonNumber + 1);
        } else if (dx < 0 && activeLessonNumber > 1) {
          onSelectLesson(activeLessonNumber - 1);
        }
      }}
      onTouchStart={(e) => {
        if (disabled) {
          startRef.current = null;
          return;
        }
        const target = e.target as HTMLElement | null;
        if (target?.closest("[data-no-drag]")) {
          startRef.current = null;
          return;
        }
        const touch = e.touches[0];
        if (!touch) return;
        startRef.current = { x: touch.clientX, y: touch.clientY };
      }}
    >
      {children}
    </div>
  );
}
