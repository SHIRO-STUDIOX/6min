export type ActivityDayStatus = "completed" | "today" | "missed" | "upcoming";

export interface ActivityWeekDay {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  persianDay: string;
  isToday: boolean;
  status: ActivityDayStatus;
}

export interface ActivitySummary {
  streakCount: number;
  totalActiveDays: number;
  isTodayActive: boolean;
  todayKey: string;
  weekDays: ActivityWeekDay[];
}

const PERSIAN_WEEKDAYS = [
  { short: "ش", full: "شنبه" },
  { short: "ی", full: "یکشنبه" },
  { short: "د", full: "دوشنبه" },
  { short: "س", full: "سه‌شنبه" },
  { short: "چ", full: "چهارشنبه" },
  { short: "پ", full: "پنج‌شنبه" },
  { short: "ج", full: "جمعه" },
] as const;

const tehranFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const persianDayFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: "UTC",
  day: "numeric",
});

function parseDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1));
}

function formatUtcKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function tehranDateKey(date: Date = new Date()): string {
  return tehranFormatter.format(date);
}

export function addDaysToKey(key: string, offsetDays: number): string {
  const base = parseDateKey(key);
  base.setUTCDate(base.getUTCDate() + offsetDays);
  return formatUtcKey(base);
}

/**
 * Computes consecutive streak, total active days, and the 7-day Persian week
 * (Saturday through Friday) from Asia/Tehran YYYY-MM-DD activity keys.
 */
export function computeActivitySummary(
  activityDays: readonly string[],
  now: Date = new Date(),
): ActivitySummary {
  const activeSet = new Set(
    activityDays.filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)),
  );
  const todayKey = tehranDateKey(now);
  const yesterdayKey = addDaysToKey(todayKey, -1);
  const isTodayActive = activeSet.has(todayKey);

  let streakCount = 0;
  let cursor = isTodayActive
    ? todayKey
    : activeSet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  while (cursor && activeSet.has(cursor)) {
    streakCount += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  const todayUtc = parseDateKey(todayKey);
  const todaySatIndex = (todayUtc.getUTCDay() + 1) % 7;
  const weekStartKey = addDaysToKey(todayKey, -todaySatIndex);

  const weekDays: ActivityWeekDay[] = PERSIAN_WEEKDAYS.map((weekday, index) => {
    const dateKey = addDaysToKey(weekStartKey, index);
    const isToday = dateKey === todayKey;
    let status: ActivityDayStatus;
    if (activeSet.has(dateKey)) {
      status = "completed";
    } else if (isToday) {
      status = "today";
    } else if (dateKey < todayKey) {
      status = "missed";
    } else {
      status = "upcoming";
    }

    return {
      dateKey,
      shortLabel: weekday.short,
      fullLabel: weekday.full,
      persianDay: persianDayFormatter.format(parseDateKey(dateKey)),
      isToday,
      status,
    };
  });

  return {
    streakCount,
    totalActiveDays: activeSet.size,
    isTodayActive,
    todayKey,
    weekDays,
  };
}
