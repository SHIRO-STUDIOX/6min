// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Entry } from "../../components/templates/entry";
import {
  ONBOARDING_STORAGE_KEY,
  parseOnboardingProfile,
} from "../../lib/client/onboarding";

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
}));

const memoryStorage = new Map<string, string>();
const localStorageMock = {
  clear: () => memoryStorage.clear(),
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, value);
  },
};

beforeEach(() => {
  pushMock.mockClear();
  replaceMock.mockClear();
  memoryStorage.clear();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: localStorageMock,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Entry onboarding flow", () => {
  it("supports selecting beginner or review level, validating name and age, and saving to localStorage", () => {
    render(<Entry skipInitialFetch />);

    // Both path options exist
    expect(screen.getByText("مبتدی هستم")).toBeTruthy();
    expect(screen.getByText("می‌خواهم دوره و یادآوری کنم")).toBeTruthy();

    // Select review option and continue
    fireEvent.click(screen.getByText("می‌خواهم دوره و یادآوری کنم"));
    fireEvent.click(screen.getByRole("button", { name: "ادامه" }));

    // Step 2: name & age validation
    expect(screen.getByText("کمی با هم آشنا شویم")).toBeTruthy();

    // Submit empty name shows error
    fireEvent.click(screen.getByRole("button", { name: "شروع یادگیری" }));
    expect(screen.getByRole("alert").textContent).toContain("نام");

    // Enter valid name, invalid age
    fireEvent.change(screen.getByLabelText("نام"), {
      target: { value: "سارا" },
    });
    fireEvent.change(screen.getByLabelText("سن"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "شروع یادگیری" }));
    expect(screen.getByRole("alert").textContent).toContain("سن");

    // Enter Persian digits age and submit
    fireEvent.change(screen.getByLabelText("سن"), {
      target: { value: "۲۴" },
    });
    fireEvent.click(screen.getByRole("button", { name: "شروع یادگیری" }));

    const saved = parseOnboardingProfile(
      window.localStorage.getItem(ONBOARDING_STORAGE_KEY),
    );

    expect(saved?.level).toBe("review");
    expect(saved?.name).toBe("سارا");
    expect(saved?.age).toBe(24);
    expect(pushMock).toHaveBeenCalledWith("/classroom/de-01");
  });

  it("allows going back from step 2 to step 1 without losing selections", () => {
    render(<Entry skipInitialFetch />);

    fireEvent.click(screen.getByText("مبتدی هستم"));
    fireEvent.click(screen.getByRole("button", { name: "ادامه" }));
    fireEvent.change(screen.getByLabelText("نام"), {
      target: { value: "علی" },
    });
    fireEvent.click(screen.getByRole("button", { name: "بازگشت" }));

    expect(screen.getByText("از کجا می‌خواهی شروع کنی؟")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "ادامه" }));
    expect((screen.getByLabelText("نام") as HTMLInputElement).value).toBe(
      "علی",
    );
  });
});
