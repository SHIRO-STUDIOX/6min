// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { BottomDock } from "../../components/molecules/bottom-dock";

beforeAll(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

afterEach(cleanup);

it("renders borderless 6px-padded dock with capsule active item and circular icon-only inactive items", () => {
  const onNavigate = vi.fn();
  const { rerender } = render(
    <BottomDock
      selected="classroom"
      classroomHref="/classroom/de-01"
      onNavigate={onNavigate}
    />,
  );

  const nav = screen.getByRole("navigation", { name: "ناوبری اصلی" });
  const pill = nav.firstElementChild as HTMLElement;
  expect(pill.className).toContain("p-[6px]");
  expect(pill.className).not.toContain("border-separator");

  const mapBtn = screen.getByRole("button", { name: "نقشه" });
  const classBtn = screen.getByRole("button", { name: "کلاس درس" });
  const profileBtn = screen.getByRole("button", { name: "پروفایل" });

  expect(classBtn.getAttribute("aria-current")).toBe("page");
  expect(classBtn.textContent).toContain("کلاس درس");
  expect(mapBtn.textContent).toBe("");
  expect(profileBtn.textContent).toBe("");
  expect(mapBtn.className).toContain("button--icon-only");
  expect(profileBtn.className).toContain("button--icon-only");

  fireEvent.click(mapBtn);
  expect(onNavigate).toHaveBeenCalledWith("/path");

  rerender(
    <BottomDock
      selected="path"
      classroomHref="/classroom/de-01"
      onNavigate={onNavigate}
    />,
  );

  expect(screen.getByRole("button", { name: "نقشه" }).textContent).toContain(
    "نقشه",
  );
  expect(screen.getByRole("button", { name: "کلاس درس" }).textContent).toBe("");
});
