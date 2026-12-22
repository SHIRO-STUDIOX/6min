// @vitest-environment jsdom
import React, { useRef, useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  QuestionRenderer,
  type RawResponse,
} from "../../components/molecules/question-renderer";
import { GermanCharBar } from "../../components/molecules/exercise/german-char-bar";
import { LocalVoiceCompare } from "../../components/molecules/exercise/local-voice-compare";
import { AttemptFeedbackPanel } from "../../components/molecules/exercise/attempt-feedback-panel";
import type { PublicQuestion } from "../../lib/contracts/content";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function CaretHarness() {
  const ref = useRef<HTMLInputElement | null>(null);
  const [val, setVal] = useState("schn");
  return (
    <div>
      <input
        ref={ref}
        aria-label="german-input"
        value={val}
        onChange={(e) => setVal(e.target.value)}
      />
      <GermanCharBar inputRef={ref} value={val} onChange={(next) => setVal(next)} />
    </div>
  );
}

describe("Exercise Engine v2 UI (Slice 4)", () => {
  it("renders and interacts with all 5 exerciseKinds", () => {
    const onResponse = vi.fn();

    // 1. choice
    const choiceQ: PublicQuestion = {
      id: "rev:q-choice",
      revision: 1,
      prompt: "صبح بخیر؟",
      gradingType: "choice",
      options: [
        { id: "a", text: "Guten Morgen" },
        { id: "b", text: "Gute Nacht" },
      ],
    };
    const { rerender } = render(
      <QuestionRenderer
        question={choiceQ}
        kind="choice"
        response={null}
        onResponse={onResponse}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Guten Morgen" }));
    expect(onResponse).toHaveBeenCalledWith({ choiceId: "a" });

    // 2. vocabulary-match
    onResponse.mockClear();
    rerender(
      <QuestionRenderer
        question={{
          id: "rev:q-vocab",
          revision: 1,
          prompt: "Hallo",
          options: [
            { id: "v1", text: "سلام" },
            { id: "v2", text: "خداحافظ" },
          ],
        }}
        kind="vocabulary-match"
        response={null}
        onResponse={onResponse}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "سلام" }));
    expect(onResponse).toHaveBeenCalledWith({ choiceId: "v1" });

    // 3. grammar-order
    onResponse.mockClear();
    rerender(
      <QuestionRenderer
        question={{
          id: "rev:q-order",
          revision: 1,
          prompt: "Ich lerne",
          gradingType: "token-order",
          options: [
            { id: "t1", text: "Ich" },
            { id: "t2", text: "lerne" },
          ],
        }}
        kind="grammar-order"
        response={{ tokenIds: ["t1"] }}
        onResponse={onResponse}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "lerne" }));
    expect(onResponse).toHaveBeenCalledWith({ tokenIds: ["t1", "t2"] });

    // 4. fill-blank (choice + text slots)
    onResponse.mockClear();
    const slotsQ: PublicQuestion = {
      id: "rev:q-slots",
      revision: 1,
      prompt: "کامل کنید",
      gradingType: "slots",
      template: "Ich {{s1}} um 7 Uhr {{s2}}.",
      slots: [
        {
          id: "s1",
          label: "فعل",
          inputMode: "choice",
          options: [
            { id: "stehe", text: "stehe" },
            { id: "stehst", text: "stehst" },
          ],
        },
        {
          id: "s2",
          label: "پیشوند",
          inputMode: "text",
        },
      ],
    };
    rerender(
      <QuestionRenderer
        question={slotsQ}
        kind="fill-blank"
        response={{ slots: {} }}
        onResponse={onResponse}
      />,
    );
    // Select choice slot option
    fireEvent.click(screen.getByRole("button", { name: "stehe" }));
    expect(onResponse).toHaveBeenCalledWith({ slots: { s1: "stehe" } });

    // Switch focus to text slot and type
    const textSlotInput = screen.getByPlaceholderText("...");
    fireEvent.focus(textSlotInput);
    fireEvent.change(textSlotInput, { target: { value: "auf" } });
    expect(onResponse).toHaveBeenCalledWith({ slots: { s2: "auf" } });

    // 5. context-response
    onResponse.mockClear();
    rerender(
      <QuestionRenderer
        question={{
          id: "rev:q-ctx",
          revision: 1,
          prompt: "پاسخ دهید",
          gradingType: "text",
          contextTurns: [{ speaker: "Anna", text: "Wie geht's?" }],
          allowLocalRecording: true,
        }}
        kind="context-response"
        response={{ text: "" }}
        onResponse={onResponse}
      />,
    );
    expect(screen.getByText("Anna")).toBeTruthy();
    expect(screen.getByText("Wie geht's?")).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText("Antwort eingeben..."), {
      target: { value: "gut" },
    });
    expect(onResponse).toHaveBeenCalledWith({ text: "gut" });
  });

  it("inserts German special character exactly at caret position in the middle of text", () => {
    render(<CaretHarness />);
    const input = screen.getByLabelText("german-input") as HTMLInputElement;
    input.focus();
    // Place caret between "sch" and "n"
    input.setSelectionRange(3, 3);

    fireEvent.click(screen.getByRole("button", { name: "درج ö" }));
    expect(input.value).toBe("schön");
  });

  it("supports legacy v1 dictation fallback without gradingType", () => {
    let last: RawResponse | null = null;
    render(
      <QuestionRenderer
        question={{
          id: "de-01-d-q0",
          revision: 1,
          prompt: "Grüße Anna",
        }}
        kind="dictation"
        response={{ text: "" }}
        onResponse={(val) => {
          last = val;
        }}
      />,
    );
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "Grüße" } });
    expect(last).toEqual({ text: "Grüße" });
  });

  it("hides AttemptFeedbackPanel before submission and triggers onJumpToTimestamp and onRetry after", () => {
    const onJump = vi.fn();
    const onRetry = vi.fn();
    const { container, rerender } = render(
      <AttemptFeedbackPanel
        items={[]}
        onJumpToTimestamp={onJump}
        onRetry={onRetry}
      />,
    );
    expect(container.querySelector("[data-feedback-panel]")).toBeNull();

    rerender(
      <AttemptFeedbackPanel
        items={[
          {
            questionId: "q1",
            correct: false,
            userAnswerText: "schon",
            feedback: {
              explanationFa: "باید ö باشد.",
              commonMistakeHintFa: "اوملاوت مهم است.",
              reviewTimestampMs: 8000,
            },
          },
        ]}
        onJumpToTimestamp={onJump}
        onRetry={onRetry}
      />,
    );
    expect(container.querySelector("[data-feedback-panel]")).not.toBeNull();
    expect(screen.getByText("0 از 1")).toBeTruthy();
    expect(screen.getByText("باید ö باشد.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "دیدن توضیح مدرس" }));
    expect(onJump).toHaveBeenCalledWith(8000);

    fireEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("handles missing MediaRecorder and denied microphone permission non-blockingly", async () => {
    const origRecorder = globalThis.MediaRecorder;
    // @ts-expect-error simulating unavailable MediaRecorder in jsdom
    delete globalThis.MediaRecorder;

    const { rerender } = render(<LocalVoiceCompare allowLocalRecording />);
    fireEvent.click(screen.getByRole("button", { name: "تمرین تلفظ محلی" }));
    await waitFor(() => {
      expect(
        screen.getByText("ضبط صدا در این مرورگر یا دستگاه در دسترس نیست (اختیاری)."),
      ).toBeTruthy();
    });

    // Simulate permission denied
    globalThis.MediaRecorder = class {} as unknown as typeof MediaRecorder;
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi
          .fn()
          .mockRejectedValue(Object.assign(new Error("denied"), { name: "NotAllowedError" })),
      },
    });
    rerender(<LocalVoiceCompare allowLocalRecording />);
    fireEvent.click(screen.getByRole("button", { name: "تمرین تلفظ محلی" }));
    await waitFor(() => {
      expect(
        screen.getByText("مجوز میکروفون رد شد؛ می‌توانید بدون ضبط ادامه دهید."),
      ).toBeTruthy();
    });

    globalThis.MediaRecorder = origRecorder;
  });
});
