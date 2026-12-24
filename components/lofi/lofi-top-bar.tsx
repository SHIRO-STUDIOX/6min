"use client";

import { useEffect, useState } from "react";
import { Button, Popover } from "@heroui/react";
import { CircleAlert, Ellipsis, Flame } from "lucide-react";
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

/**
 * Mirrors app-frame.tsx header structure:
 * RTL start: brand wordmark ("شیش")
 * RTL end: streak pill, mistakes button, more menu (holding Lo-Fi test controls)
 */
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
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <header
      data-lofi-top-bar
      aria-label="ابزارهای کلاس"
      className="flex shrink-0 items-center justify-between gap-3 bg-transparent p-3 sm:px-6"
      dir="rtl"
    >
      {/* RTL Start (Right): Brand wordmark matching app-frame.tsx */}
      <span className="rounded-full bg-surface/65 px-3.5 py-1 text-xl font-black text-foreground backdrop-blur-xl">
        شیش
      </span>

      {/* RTL End (Left): Streak, Mistakes, More — matching app-frame.tsx */}
      <div className="flex items-center gap-2">
        <Popover>
          <Button
            aria-label="استریک ۵ روزه"
            className="font-tabular h-10 min-h-10 rounded-full border-0 bg-surface/75 px-3 text-xs font-semibold text-foreground shadow-none backdrop-blur-xl hover:bg-surface/90"
            size="sm"
            variant="secondary"
          >
            <Flame aria-hidden="true" className="size-4 text-foreground" />
            <span>5</span>
          </Button>
          <Popover.Content className="rounded-3xl bg-surface p-4 shadow-none">
            <Popover.Dialog className="flex flex-col gap-2 text-start">
              <Popover.Heading className="text-sm font-bold text-foreground">
                استریک ۵ روزه
              </Popover.Heading>
              <p className="text-xs leading-relaxed text-muted">
                دادهٔ نمایشی برای بررسی هدر پلتفرم در وایرفریم.
              </p>
              <div className="flex items-center gap-1.5 pt-1" dir="rtl">
                {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((day, idx) => (
                  <span
                    key={day}
                    className={`flex size-8 items-center justify-center rounded-full text-[11px] font-semibold ${
                      idx < 5
                        ? "bg-foreground text-background"
                        : "bg-surface-secondary text-muted"
                    }`}
                  >
                    {day}
                  </span>
                ))}
              </div>
            </Popover.Dialog>
          </Popover.Content>
        </Popover>

        <Popover>
          <Button
            aria-label="اشتباهات"
            className="h-10 min-h-10 rounded-full border-0 bg-surface/75 px-3 text-xs font-medium text-foreground shadow-none backdrop-blur-xl hover:bg-surface/90"
            size="sm"
            variant="secondary"
          >
            <CircleAlert aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">اشتباهات</span>
          </Button>
          <Popover.Content className="rounded-3xl bg-surface p-4 shadow-none">
            <Popover.Dialog className="flex flex-col gap-2 text-start">
              <Popover.Heading className="text-sm font-bold text-foreground">
                مرور اشتباهات
              </Popover.Heading>
              <p className="text-xs leading-relaxed text-muted">
                پاسخ‌های نیازمند مرور در نسخهٔ متصل اینجا نمایش داده می‌شوند.
              </p>
            </Popover.Dialog>
          </Popover.Content>
        </Popover>

        <Popover isOpen={moreOpen} onOpenChange={setMoreOpen}>
          <Button
            aria-label="بیشتر و کنترل‌های تست"
            className="h-10 min-h-10 min-w-10 rounded-full border-0 bg-surface/75 px-2.5 text-foreground shadow-none backdrop-blur-xl hover:bg-surface/90"
            size="sm"
            variant="secondary"
          >
            <Ellipsis aria-hidden="true" className="size-4" />
          </Button>
          <Popover.Content className="w-64 rounded-3xl bg-surface p-4 shadow-none">
            <Popover.Dialog className="flex flex-col gap-3 text-start">
              <Popover.Heading className="text-sm font-bold text-foreground">
                کنترل‌های وایرفریم
              </Popover.Heading>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-muted">
                  پرش سریع به درس
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {QUICK_JUMP_LESSONS.map((num) => {
                    const isActive = num === activeLessonNumber;

                    return (
                      <Button
                        key={num}
                        aria-current={isActive ? "true" : undefined}
                        className={`font-tabular h-9 min-h-9 rounded-xl border-0 text-xs font-semibold shadow-none ${
                          isActive
                            ? "bg-foreground text-background"
                            : "bg-surface-secondary text-foreground hover:bg-surface-tertiary"
                        }`}
                        size="sm"
                        variant="secondary"
                        onPress={() => {
                          onJumpToLesson(num);
                          setMoreOpen(false);
                        }}
                      >
                        {padLessonNumber(num)}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Button
                  className="h-10 min-h-10 w-full justify-start rounded-xl border-0 bg-surface-secondary px-3 text-xs font-medium text-foreground shadow-none"
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    setTheme(isDark ? "light" : "dark");
                  }}
                >
                  {isDark ? "تغییر به تم روشن" : "تغییر به تم تاریک"}
                </Button>

                <Button
                  aria-pressed={stickyMiniBar}
                  className={`h-10 min-h-10 w-full justify-between rounded-xl border-0 px-3 text-xs font-medium shadow-none ${
                    stickyMiniBar
                      ? "bg-foreground text-background"
                      : "bg-surface-secondary text-foreground"
                  }`}
                  size="sm"
                  variant="secondary"
                  onPress={onToggleStickyMiniBar}
                >
                  <span>مینی‌بار چسبان</span>
                  <span>{stickyMiniBar ? "روشن" : "خاموش"}</span>
                </Button>

                <Button
                  className="h-10 min-h-10 w-full justify-start rounded-xl border-0 bg-surface-secondary px-3 text-xs font-medium text-foreground shadow-none"
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    onReplayIntro();
                    setMoreOpen(false);
                  }}
                >
                  بازپخش ورود لوپی
                </Button>

                <Button
                  aria-pressed={mobileFrame}
                  className={`font-tabular hidden h-10 min-h-10 w-full justify-between rounded-xl border-0 px-3 text-xs font-medium shadow-none md:inline-flex ${
                    mobileFrame
                      ? "bg-foreground text-background"
                      : "bg-surface-secondary text-foreground"
                  }`}
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    onToggleMobileFrame();
                    setMoreOpen(false);
                  }}
                >
                  <span>نمای موبایل 390px</span>
                  <span>{mobileFrame ? "روشن" : "خاموش"}</span>
                </Button>
              </div>
            </Popover.Dialog>
          </Popover.Content>
        </Popover>
      </div>
    </header>
  );
}
