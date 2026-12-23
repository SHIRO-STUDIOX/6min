"use client";

import { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { useTheme } from "next-themes";

import { padLessonNumber, QUICK_JUMP_LESSONS } from "./lofi-mock-data";

export interface LofiTopBarProps {
  activeLessonNumber: number;
  stickyMiniBar: boolean;
  mobileFrame: boolean;
  onJumpToLesson: (lessonNumber: number) => void;
  onReplayIntro: () => void;
  onToggleStickyMiniBar: () => void;
  onToggleMobileFrame: () => void;
}

export function LofiTopBar({
  activeLessonNumber,
  stickyMiniBar,
  mobileFrame,
  onJumpToLesson,
  onReplayIntro,
  onToggleStickyMiniBar,
  onToggleMobileFrame,
}: LofiTopBarProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <header
      data-lofi-top-bar
      className="shrink-0 bg-surface px-3 py-2"
      dir="rtl"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {QUICK_JUMP_LESSONS.map((num) => {
            const isActive = num === activeLessonNumber;

            return (
              <Button
                key={num}
                aria-current={isActive ? "true" : undefined}
                className={`font-tabular min-h-11 min-w-11 rounded-xl border-0 px-2 text-xs font-semibold shadow-none transition-colors motion-reduce:transition-none ${
                  isActive
                    ? "bg-foreground text-background"
                    : "bg-surface-secondary text-muted hover:text-foreground"
                }`}
                size="sm"
                variant="secondary"
                onPress={() => onJumpToLesson(num)}
              >
                {padLessonNumber(num)}
              </Button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <Button
            className="min-h-11 rounded-xl border-0 bg-surface-secondary px-3 text-xs font-medium text-foreground shadow-none hover:bg-surface-tertiary"
            size="sm"
            variant="secondary"
            onPress={onReplayIntro}
          >
            لوپی
          </Button>

          <Button
            aria-pressed={stickyMiniBar}
            className={`min-h-11 rounded-xl border-0 px-3 text-xs font-medium shadow-none transition-colors motion-reduce:transition-none ${
              stickyMiniBar
                ? "bg-foreground text-background"
                : "bg-surface-secondary text-muted hover:text-foreground"
            }`}
            size="sm"
            variant="secondary"
            onPress={onToggleStickyMiniBar}
          >
            مینی‌بار
          </Button>

          <Button
            className="min-h-11 rounded-xl border-0 bg-surface-secondary px-3 text-xs font-medium text-foreground shadow-none hover:bg-surface-tertiary"
            size="sm"
            variant="secondary"
            onPress={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? "روشن" : "تاریک"}
          </Button>

          <Button
            aria-pressed={mobileFrame}
            className={`font-tabular hidden min-h-11 rounded-xl border-0 px-3 text-xs font-medium shadow-none transition-colors motion-reduce:transition-none md:inline-flex ${
              mobileFrame
                ? "bg-foreground text-background"
                : "bg-surface-secondary text-muted hover:text-foreground"
            }`}
            size="sm"
            variant="secondary"
            onPress={onToggleMobileFrame}
          >
            390px
          </Button>
        </div>
      </div>
    </header>
  );
}
