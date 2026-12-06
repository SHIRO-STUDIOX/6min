import { expect, it } from "vitest";
import {
  addDaysToKey,
  computeActivitySummary,
} from "../../lib/domain/learning/activity-calendar";

it("computes consecutive streak including today and maps the Persian week (Sat-Fri)", () => {
  // 2026-12-06 is Sunday in Gregorian (یکشنبه), so Sat is 2026-12-05
  const now = new Date("2026-12-06T12:00:00Z");
  const summary = computeActivitySummary(
    ["2026-12-06", "2026-12-05", "2026-12-04", "2026-12-01"],
    now,
  );

  expect(summary.todayKey).toBe("2026-12-06");
  expect(summary.isTodayActive).toBe(true);
  expect(summary.streakCount).toBe(3);
  expect(summary.totalActiveDays).toBe(4);
  expect(summary.weekDays).toHaveLength(7);
  expect(summary.weekDays[0]).toMatchObject({
    dateKey: "2026-12-05",
    shortLabel: "ش",
    status: "completed",
    isToday: false,
  });
  expect(summary.weekDays[1]).toMatchObject({
    dateKey: "2026-12-06",
    shortLabel: "ی",
    status: "completed",
    isToday: true,
  });
  expect(summary.weekDays[2]).toMatchObject({
    dateKey: "2026-12-07",
    shortLabel: "د",
    status: "upcoming",
  });
});

it("keeps alive streak from yesterday and marks today as pending and earlier gaps as missed", () => {
  // 2026-12-08 is Tuesday (سه‌شنبه); week starts Sat 2026-12-05
  const now = new Date("2026-12-08T12:00:00Z");
  const summary = computeActivitySummary(["2026-12-07", "2026-12-06"], now);

  expect(summary.isTodayActive).toBe(false);
  expect(summary.streakCount).toBe(2);
  expect(summary.weekDays.map((day) => day.status)).toEqual([
    "missed", // Sat 12-05
    "completed", // Sun 12-06
    "completed", // Mon 12-07
    "today", // Tue 12-08
    "upcoming", // Wed 12-09
    "upcoming", // Thu 12-10
    "upcoming", // Fri 12-11
  ]);
  expect(addDaysToKey("2026-12-08", -3)).toBe("2026-12-05");
});
