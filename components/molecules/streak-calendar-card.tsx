"use client";

import React, { useMemo } from "react";
import { Button } from "@heroui/react";
import { Check, Flame } from "lucide-react";
import { m } from "motion/react";
import {
  computeActivitySummary,
  type ActivityDayStatus,
  type ActivitySummary,
} from "../../lib/domain/learning/activity-calendar";
import {
  MORPH_SPRINGS,
  MORPH_TRANSITIONS,
  MorphPopover,
} from "../motion/morph-system";

const STATUS_LABEL: Record<ActivityDayStatus, string> = {
  completed: "فعالیت ثبت‌شده",
  today: "امروز (در انتظار فعالیت)",
  missed: "بدون فعالیت",
  upcoming: "روز پیش‌رو",
};

function DayStatusCircle({
  status,
  persianDay,
}: {
  status: ActivityDayStatus;
  persianDay: string;
}) {
  if (status === "completed") {
    return (
      <span className="size-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center">
        <Check className="size-3.5 stroke-[2.75]" aria-hidden="true" />
      </span>
    );
  }

  if (status === "today") {
    return (
      <span className="size-8 rounded-full border-2 border-accent bg-accent/10 text-accent flex items-center justify-center font-tabular text-[11px] font-bold">
        {persianDay}
      </span>
    );
  }

  if (status === "missed") {
    return (
      <span className="size-8 rounded-full border border-dashed border-separator bg-surface-secondary/50 text-muted flex items-center justify-center font-tabular text-[11px]">
        {persianDay}
      </span>
    );
  }

  return (
    <span className="size-8 rounded-full border border-separator/50 bg-transparent text-muted/60 flex items-center justify-center font-tabular text-[11px]">
      {persianDay}
    </span>
  );
}

/**
 * Compact rectangular, shadowless Streak & Activity Calendar card content.
 * Top section: large icon, streak number, and concise text.
 * Bottom section: 7 side-by-side status circles for the Persian week.
 */
export function StreakCalendarCard({
  activityDays,
  now,
  iconLayoutId,
  className = "",
}: {
  activityDays: readonly string[];
  now?: Date;
  iconLayoutId?: string;
  className?: string;
}) {
  const summary: ActivitySummary = useMemo(
    () => computeActivitySummary(activityDays, now),
    [activityDays, now],
  );

  const hasStreak = summary.streakCount > 0;
  const statusHeadline = summary.isTodayActive
    ? "استریک امروز ثبت شد"
    : hasStreak
      ? "با یک تلاش کامل ادامه بده"
      : "امروز اولین روزت رو بساز";

  return (
    <div
      className={`w-[292px] sm:w-[332px] p-3.5 sm:p-4 flex flex-col gap-3.5 select-none shadow-none ${className}`}
      dir="rtl"
    >
      {/* بخش بالا: اطلاعات بزرگ (آیکون + عدد + متن) */}
      <div className="flex items-center gap-3 min-w-0">
        <m.div
          layoutId={iconLayoutId}
          transition={MORPH_SPRINGS.fluid}
          className={`size-12 shrink-0 rounded-2xl flex items-center justify-center border ${
            summary.isTodayActive
              ? "bg-warning/15 text-warning border-warning/30"
              : hasStreak
                ? "bg-accent/12 text-accent border-accent/25"
                : "bg-surface-secondary text-muted border-separator/70"
          }`}
        >
          <Flame
            className={`size-6 ${summary.isTodayActive ? "fill-warning/30" : ""}`}
            aria-hidden="true"
          />
        </m.div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="font-tabular text-3xl font-black leading-none tracking-tight text-foreground">
              {summary.streakCount.toLocaleString("fa-IR")}
            </span>
            <h3 className="text-sm font-extrabold text-foreground">
              روز استریک
            </h3>
          </div>
          <p className="text-[11px] text-muted truncate mt-1">
            {statusHeadline}
          </p>
        </div>
      </div>

      {/* بخش پایین: دایره‌های وضعیت روزهای هفته کنار هم */}
      <div
        className="grid grid-cols-7 gap-1.5"
        role="list"
        aria-label="وضعیت روزهای هفته"
      >
        {summary.weekDays.map((day, index) => (
          <m.div
            key={day.dateKey}
            role="listitem"
            aria-label={`${day.fullLabel} ${day.persianDay}: ${STATUS_LABEL[day.status]}`}
            title={`${day.fullLabel} ${day.persianDay} — ${STATUS_LABEL[day.status]}`}
            initial={{ opacity: 0, scale: 0.84 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              ...MORPH_SPRINGS.snappy,
              delay: index * MORPH_TRANSITIONS.staggerStep,
            }}
            className="flex flex-col items-center gap-1"
          >
            <span
              className={`text-[10px] leading-none ${
                day.isToday ? "font-black text-accent" : "font-medium text-muted"
              }`}
            >
              {day.shortLabel}
            </span>
            <DayStatusCircle status={day.status} persianDay={day.persianDay} />
          </m.div>
        ))}
      </div>
    </div>
  );
}

/**
 * Morphing Streak Trigger + Rectangular Activity Calendar Card.
 * Expands directly from the Streak button's own spot and collapses back into it.
 */
export function StreakCalendarPopover({
  activityDays,
  isOpen,
  defaultOpen,
  onOpenChange,
}: {
  activityDays: readonly string[];
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const summary = useMemo(
    () => computeActivitySummary(activityDays),
    [activityDays],
  );

  return (
    <MorphPopover
      morphId="header-streak-calendar"
      isOpen={isOpen}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      cardWidth={332}
      triggerRadius={999}
      cardRadius={22}
      dialogAriaLabel="تقویم فعالیت و استریک"
      renderTrigger={({ isOpen: open, toggle, iconLayoutId }) => (
        <Button
          variant="secondary"
          aria-label="استریک و تقویم فعالیت"
          aria-expanded={open}
          onPress={toggle}
          className="shadow-none"
        >
          <m.span
            layoutId={!open ? iconLayoutId : undefined}
            transition={MORPH_SPRINGS.collapse}
            className="inline-flex items-center justify-center"
          >
            <Flame
              className={`size-4 ${
                summary.isTodayActive ? "text-warning fill-warning/25" : ""
              }`}
            />
          </m.span>
          {summary.streakCount > 0 && (
            <span className="font-tabular text-xs font-extrabold">
              {summary.streakCount.toLocaleString("fa-IR")}
            </span>
          )}
          <span className="hidden sm:inline">استریک</span>
        </Button>
      )}
    >
      {({ iconLayoutId }) => (
        <StreakCalendarCard
          activityDays={activityDays}
          iconLayoutId={iconLayoutId}
        />
      )}
    </MorphPopover>
  );
}
