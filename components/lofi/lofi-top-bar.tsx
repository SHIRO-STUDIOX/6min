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
      className="shrink-0 bg-background p-3 sm:px-6"
      dir="rtl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* RTL Start (Right): Brand wordmark matching app-frame.tsx */}
        <div className="flex items-center gap-2.5">
          <span className="text-xl font-black text-foreground">شیش</span>

          <nav
            aria-label="پرش سریع به درس‌ها"
            className="flex flex-wrap items-center gap-1 rounded-full bg-surface/80 p-1 backdrop-blur-xl"
          >
            {QUICK_JUMP_LESSONS.map((num) => {
              const isActive = num === activeLessonNumber;

              return (
                <Button
                  key={num}
                  aria-current={isActive ? "true" : undefined}
                  className={`font-tabular h-8 min-h-8 min-w-8 rounded-full border-0 px-2 text-[11px] font-semibold shadow-none transition-colors motion-reduce:transition-none ${
                    isActive
                      ? "bg-foreground text-background"
                      : "bg-transparent text-muted hover:bg-surface-secondary hover:text-foreground"
                  }`}
                  size="sm"
                  variant="secondary"
                  onPress={() => onJumpToLesson(num)}
                >
                  {padLessonNumber(num)}
                </Button>
              );
            })}
          </nav>
        </div>

        {/* RTL End (Left): Floating pill controls matching app-frame.tsx rhythm */}
        <div className="flex items-center gap-1 rounded-full bg-surface/80 p-1 backdrop-blur-xl">
          <Button
            className="h-8 min-h-8 rounded-full border-0 bg-transparent px-3 text-[11px] font-medium text-muted shadow-none hover:bg-surface-secondary hover:text-foreground"
            size="sm"
            variant="secondary"
            onPress={onReplayIntro}
          >
            لوپی
          </Button>

          <Button
            aria-pressed={stickyMiniBar}
            className={`h-8 min-h-8 rounded-full border-0 px-3 text-[11px] font-medium shadow-none transition-colors motion-reduce:transition-none ${
              stickyMiniBar
                ? "bg-foreground text-background"
                : "bg-transparent text-muted hover:bg-surface-secondary hover:text-foreground"
            }`}
            size="sm"
            variant="secondary"
            onPress={onToggleStickyMiniBar}
          >
            مینی‌بار
          </Button>

          <Button
            className="h-8 min-h-8 rounded-full border-0 bg-transparent px-3 text-[11px] font-medium text-muted shadow-none hover:bg-surface-secondary hover:text-foreground"
            size="sm"
            variant="secondary"
            onPress={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? "روشن" : "تاریک"}
          </Button>

          <Button
            aria-pressed={mobileFrame}
            className={`font-tabular hidden h-8 min-h-8 rounded-full border-0 px-3 text-[11px] font-medium shadow-none transition-colors motion-reduce:transition-none md:inline-flex ${
              mobileFrame
                ? "bg-foreground text-background"
                : "bg-transparent text-muted hover:bg-surface-secondary hover:text-foreground"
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
