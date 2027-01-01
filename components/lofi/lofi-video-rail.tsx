"use client";

import type { CSSProperties } from "react";

import { memo, useCallback, useEffect, useRef } from "react";
import { Button, Card, Chip, CloseButton, Modal } from "@heroui/react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
} from "lucide-react";

import {
  padLessonNumber,
  type LofiLesson,
  type LofiLessonState,
} from "./lofi-mock-data";
import { LessonVideo } from "@/components/organisms/lesson-video";
import type { RealVideoBridge } from "./lofi-guided-lesson";

export type VideoCardStatus = "expanded" | "collapsing" | "docked" | "overlay";

export interface LofiVideoRailProps {
  lessons: LofiLesson[];
  activeLessonNumber: number;
  lessonStates: Record<number, LofiLessonState>;
  mobileFrame: boolean;
  /** Optional real backend watch-session bridge for de-01. */
  realVideoBridge?: RealVideoBridge | null;
  /** 0 = fully expanded in view, 1 = scrolled up and docked into sticky mini card. */
  scrollCollapse?: number;
  onSelectLesson: (lessonNumber: number) => void;
  onTogglePlay: (lessonNumber: number) => void;
}

export interface LofiStickyMiniBarProps {
  visible: boolean;
  overlayOpen: boolean;
  lesson: LofiLesson;
  progress: number;
  isPlaying: boolean;
  mobileFrame: boolean;
  onSelectLesson: (lessonNumber: number) => void;
  onTogglePlay: (lessonNumber: number) => void;
  onOpenOverlay: () => void;
  onCloseOverlay: () => void;
}

interface LofiVideoCardSurfaceProps {
  lesson: LofiLesson;
  isActive: boolean;
  progress: number;
  isPlaying: boolean;
  status: VideoCardStatus;
  realVideoBridge?: RealVideoBridge | null;
  onSelect?: (lessonNumber: number) => void;
  onTogglePlay: (lessonNumber: number) => void;
  onCloseOverlay?: () => void;
}

/**
 * Modular Y2K HeroUI v3 video card:
 * 1) Detached floating title/meta Chip bubbles on top
 * 2) Clean dedicated thumbnail Card below (no extra counts, status clutter, or progress bar)
 */
function LofiVideoCardSurface({
  lesson,
  isActive,
  isPlaying,
  status,
  realVideoBridge,
  onSelect,
  onTogglePlay,
  onCloseOverlay,
}: LofiVideoCardSurfaceProps) {
  const isComingSoon = lesson.status === "coming-soon";

  const handleVideoPress = () => {
    if (isComingSoon) {
      if (!isActive && onSelect) onSelect(lesson.number);

      return;
    }

    if (isActive || status === "overlay") {
      onTogglePlay(lesson.number);
    } else if (onSelect) {
      onSelect(lesson.number);
    }
  };

  return (
    <div
      className="flex w-full flex-col gap-2"
      data-video-card-status={status}
      dir="rtl"
    >
      {/* Top detached Y2K HeroUI Chip bubbles */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <Chip
            className="ios-squircle-bubble-sm max-w-full bg-surface px-3.5 py-1.5 text-sm font-semibold text-foreground shadow-none"
            color="default"
            size="lg"
            variant="secondary"
          >
            <Chip.Label className="truncate">{lesson.titleFa}</Chip.Label>
          </Chip>

          {isComingSoon ? (
            <Chip
              className="bg-surface/90 text-xs text-muted shadow-none"
              color="default"
              size="lg"
              variant="secondary"
            >
              <Chip.Label>به‌زودی</Chip.Label>
            </Chip>
          ) : isPlaying ? (
            <Chip
              className="shadow-none"
              color="accent"
              size="lg"
              variant="primary"
            >
              <Chip.Label>در حال پخش</Chip.Label>
            </Chip>
          ) : (
            lesson.subtitleDe && (
              <Chip
                className="max-w-full bg-surface/90 text-xs text-muted shadow-none"
                color="default"
                size="lg"
                variant="secondary"
              >
                <Chip.Label className="truncate" dir="ltr" lang="de">
                  {lesson.subtitleDe}
                </Chip.Label>
              </Chip>
            )
          )}
        </div>

        {onCloseOverlay && (
          <CloseButton
            aria-label="بستن کارت ویدیو"
            className="shrink-0 bg-surface shadow-none"
            onPress={onCloseOverlay}
          />
        )}
      </div>

      {/* Frameless dedicated 16:9 video surface (no surrounding card border or letterbox gap) */}
      <div className="ios-squircle-card relative aspect-video w-full shrink-0 overflow-hidden bg-surface-secondary p-0">
        {lesson.number === 1 && isActive && status !== "overlay" ? (
          <div
            className="flex h-full w-full items-center justify-center bg-surface-secondary"
            data-video-frame="1"
            data-no-drag
          >
            {realVideoBridge ? (
              <LessonVideo
                {...realVideoBridge.player}
                hideStatus
                inline
                persist
              />
            ) : (
              <span
                aria-label="در حال آماده‌سازی ویدیو"
                className="inline-flex size-14 items-center justify-center rounded-full bg-foreground/10 text-muted"
              >
                <Play aria-hidden="true" className="size-6 fill-current" />
              </span>
            )}
          </div>
        ) : (
          <Button
            aria-label={
              isComingSoon
                ? `درس ${padLessonNumber(lesson.number)} به‌زودی`
                : isActive || status === "overlay"
                  ? isPlaying
                    ? "توقف ویدیو"
                    : "پخش ویدیو"
                  : `انتخاب ${lesson.titleFa}`
            }
            className="ios-squircle-card relative flex h-full w-full flex-col items-center justify-center border-0 bg-surface-secondary p-0 text-foreground shadow-none hover:bg-surface-tertiary"
            data-video-frame={lesson.number}
            variant="ghost"
            onPress={handleVideoPress}
          >
            {!isComingSoon && (
              <span className="inline-flex size-14 items-center justify-center rounded-full bg-foreground text-background transition-transform active:scale-95 motion-reduce:transition-none">
                {isPlaying ? (
                  <Pause
                    aria-hidden="true"
                    className="size-6 fill-current"
                  />
                ) : (
                  <Play
                    aria-hidden="true"
                    className="size-6 translate-x-[1px] fill-current"
                  />
                )}
              </span>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

interface LofiVideoCardProps {
  lesson: LofiLesson;
  isActive: boolean;
  progress: number;
  isPlaying: boolean;
  status: VideoCardStatus;
  realVideoBridge?: RealVideoBridge | null;
  registerRef: (lessonNumber: number, el: HTMLDivElement | null) => void;
  onSelect: (lessonNumber: number) => void;
  onTogglePlay: (lessonNumber: number) => void;
}

const LofiVideoCard = memo(function LofiVideoCard({
  lesson,
  isActive,
  progress,
  isPlaying,
  status,
  realVideoBridge,
  registerRef,
  onSelect,
  onTogglePlay,
}: LofiVideoCardProps) {
  return (
    <div
      ref={(el) => registerRef(lesson.number, el)}
      aria-current={isActive ? "true" : undefined}
      className="shrink-0 snap-center opacity-100"
      data-lesson-card={lesson.number}
      dir="rtl"
      style={{
        filter: isActive ? undefined : "blur(3px)",
        width: "var(--card-width)",
      }}
    >
      <LofiVideoCardSurface
        isActive={isActive}
        isPlaying={isPlaying}
        lesson={lesson}
        progress={progress}
        realVideoBridge={realVideoBridge}
        status={status}
        onSelect={onSelect}
        onTogglePlay={onTogglePlay}
      />
    </div>
  );
});

/**
 * Sticky docked mini video card + chat-overlay expanded video card.
 * Clicking/tapping the docked card opens the full video card directly OVER the chat
 * without scrolling the user away from their current chat/exercise position.
 */
export function LofiStickyMiniBar({
  visible,
  overlayOpen,
  lesson,
  progress,
  isPlaying,
  mobileFrame,
  onSelectLesson,
  onTogglePlay,
  onOpenOverlay,
  onCloseOverlay,
}: LofiStickyMiniBarProps) {
  const isComingSoon = lesson.status === "coming-soon";

  useEffect(() => {
    if (!overlayOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseOverlay();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlayOpen, onCloseOverlay]);

  if (!visible) return null;

  return (
    <>
      {/* State: docked (compact fixed header bar at top while scrolling chat) */}
      {!overlayOpen && (
        <div
          className="shish-mini-bar-enter pointer-events-none absolute inset-x-0 top-2 z-30 px-3"
          data-lofi-mini-bar
          data-video-card-status="docked"
          dir="rtl"
        >
          <Card
            className="ios-squircle-card pointer-events-auto mx-auto w-full border-0 bg-surface p-2 shadow-none"
            style={{
              maxWidth: mobileFrame
                ? "366px"
                : "min(500px, calc(100vw - 24px))",
            }}
            variant="default"
          >
            <Card.Content className="flex flex-row items-center gap-2 p-0">
              {/* Compact thumbnail trigger for direct play/pause */}
              <Button
                isIconOnly
                aria-label={
                  isComingSoon
                    ? `درس ${padLessonNumber(lesson.number)} به‌زودی`
                    : isPlaying
                      ? "توقف ویدیو"
                      : "پخش ویدیو"
                }
                className="ios-squircle-surface h-12 min-h-12 w-[76px] min-w-[76px] shrink-0 border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
                isDisabled={isComingSoon}
                variant="secondary"
                onPress={() => {
                  if (!isComingSoon) onTogglePlay(lesson.number);
                }}
              >
                {!isComingSoon && (
                  <span className="inline-flex size-7 items-center justify-center rounded-full bg-foreground text-background">
                    {isPlaying ? (
                      <Pause
                        aria-hidden="true"
                        className="size-3.5 fill-current"
                      />
                    ) : (
                      <Play
                        aria-hidden="true"
                        className="size-3.5 translate-x-[0.5px] fill-current"
                      />
                    )}
                  </span>
                )}
              </Button>

              {/* Tapping the title bubble opens the video card OVER the chat (no scroll jump) */}
              <Button
                aria-label="باز کردن کارت ویدیو روی چت"
                className="h-12 min-h-12 min-w-0 flex-1 justify-start rounded-2xl border-0 bg-transparent px-1.5 shadow-none hover:bg-surface-secondary/70"
                variant="ghost"
                onPress={onOpenOverlay}
              >
                <div className="flex min-w-0 flex-col items-start gap-0.5 text-start">
                  <Chip
                    className="max-w-full bg-surface-secondary text-xs font-semibold text-foreground shadow-none"
                    color="default"
                    size="sm"
                    variant="secondary"
                  >
                    <Chip.Label className="truncate">
                      {lesson.titleFa}
                    </Chip.Label>
                  </Chip>
                  <span className="px-1 text-[10.5px] text-muted">
                    {isPlaying
                      ? "در حال پخش · لمس برای باز کردن"
                      : "لمس برای باز کردن ویدیو"}
                  </span>
                </div>
              </Button>

              {/* Compact lesson switcher + overlay expand button */}
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  isIconOnly
                  aria-label="درس قبلی"
                  className="size-11 min-h-11 min-w-11 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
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
                  className="size-11 min-h-11 min-w-11 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
                  isDisabled={lesson.number >= 60}
                  size="sm"
                  variant="secondary"
                  onPress={() => onSelectLesson(lesson.number + 1)}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </Button>

                <Button
                  isIconOnly
                  aria-label="باز کردن کارت ویدیو روی چت"
                  className="size-11 min-h-11 min-w-11 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
                  size="sm"
                  variant="secondary"
                  onPress={onOpenOverlay}
                >
                  <Maximize2 aria-hidden="true" className="size-3.5" />
                </Button>
              </div>
            </Card.Content>
          </Card>
        </div>
      )}

      {/* State: overlay (full modular video card floating over the chat via HeroUI Modal) */}
      <Modal
        isOpen={overlayOpen}
        onOpenChange={(next) => !next && onCloseOverlay()}
      >
        <Modal.Backdrop className="bg-background/55 backdrop-blur-md">
          <Modal.Container placement="top">
            <Modal.Dialog
              aria-label="پخش‌کننده ویدیو روی چت"
              className="mt-4 w-full border-0 bg-transparent p-0 shadow-none"
              data-lofi-video-overlay
              data-video-card-status="overlay"
              dir="rtl"
              style={{
                maxWidth: mobileFrame
                  ? "350px"
                  : "min(500px, calc(100vw - 32px))",
              }}
            >
              <Modal.Body className="p-0">
                <LofiVideoCardSurface
                  isActive
                  isPlaying={isPlaying}
                  lesson={lesson}
                  progress={progress}
                  status="overlay"
                  onCloseOverlay={onCloseOverlay}
                  onTogglePlay={onTogglePlay}
                />
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}

export function LofiVideoRail({
  lessons,
  activeLessonNumber,
  lessonStates,
  mobileFrame,
  realVideoBridge,
  scrollCollapse = 0,
  onSelectLesson,
  onTogglePlay,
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

  const stageVars = {
    "--card-width": mobileFrame ? "350px" : "min(500px, calc(100vw - 40px))",
    "--stage-width": mobileFrame ? "366px" : "min(812px, calc(100vw - 24px))",
    "--stage-pad": "calc((var(--stage-width) - var(--card-width)) / 2)",
    maxWidth: "var(--stage-width)",
  } as CSSProperties;

  const edgeMask =
    activeLessonNumber === 1
      ? "linear-gradient(to right, transparent, black var(--stage-pad))"
      : mobileFrame
        ? "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 3%, black 7%, black 93%, rgba(0,0,0,0.45) 97%, transparent 100%)"
        : "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.12) 5%, rgba(0,0,0,0.48) 12%, black 19%, black 81%, rgba(0,0,0,0.48) 88%, rgba(0,0,0,0.12) 95%, transparent 100%)";

  const clampedCollapse = Math.max(0, Math.min(1, scrollCollapse));
  const railStatus: VideoCardStatus =
    clampedCollapse >= 0.85
      ? "docked"
      : clampedCollapse > 0.05
        ? "collapsing"
        : "expanded";

  return (
    <section
      aria-label="ریل افقی ۶۰ کارت ویدیو"
      className="w-full shrink-0 bg-transparent py-2 transition-[opacity,transform] duration-150 will-change-transform motion-reduce:transition-none"
      data-lofi-video-rail
      data-video-rail-state={railStatus}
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
          className="flex snap-x snap-mandatory items-end gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                progress={
                  lesson.number === 1 && realVideoBridge
                    ? realVideoBridge.videoCredited
                      ? 100
                      : 0
                    : (state?.videoProgress ?? 0)
                }
                realVideoBridge={lesson.number === 1 ? realVideoBridge : null}
                registerRef={registerRef}
                status={railStatus}
                onSelect={onSelectLesson}
                onTogglePlay={onTogglePlay}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
