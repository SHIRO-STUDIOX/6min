// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { StreakCalendarPopover } from "../../components/molecules/streak-calendar-card";
import { tehranDateKey, addDaysToKey } from "../../lib/domain/learning/activity-calendar";

beforeAll(() => {
  if (!globalThis.CSS) {
    globalThis.CSS = {
      escape: (value: string) => value,
    } as typeof CSS;
  }
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

afterEach(cleanup);

it("opens the shadowless rectangular streak calendar from the streak button", () => {
  const today = tehranDateKey();
  const days = [today, addDaysToKey(today, -1)];

  render(<StreakCalendarPopover activityDays={days} />);

  const trigger = screen.getByRole("button", { name: "استریک و تقویم فعالیت" });
  expect(trigger.getAttribute("aria-expanded")).toBe("false");

  fireEvent.click(trigger);

  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("dialog", { name: "تقویم فعالیت و استریک" })).toBeTruthy();
  expect(screen.getByText("روز استریک")).toBeTruthy();
  expect(screen.getByText("استریک امروز ثبت شد")).toBeTruthy();
  expect(screen.getByRole("list", { name: "وضعیت روزهای هفته" }).children).toHaveLength(7);
});
