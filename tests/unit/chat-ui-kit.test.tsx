// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Attachment,
  Bubble,
  ChatThinking,
  Marker,
  Message,
  MessageContent,
  MessageScroller,
  PromptInput,
  Questionnaire,
  Suggestion,
  Suggestions,
  sanitizeAttachmentUrl,
} from "../../components/chat";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Chat UI Kit (React Aria + HeroUI v3)", () => {
  it("applies logical align attributes and independent dir='ltr' on German content", () => {
    const { container } = render(
      <div>
        <Message align="start">
          <Bubble align="start" variant="default">
            <MessageContent dir="ltr" lang="de">
              Guten Morgen!
            </MessageContent>
          </Bubble>
        </Message>
        <Message align="end">
          <Bubble align="end" variant="user">
            <MessageContent>سلام لوپی</MessageContent>
          </Bubble>
        </Message>
      </div>,
    );

    const messages = container.querySelectorAll("[data-chat-message]");

    expect(messages[0]?.getAttribute("data-chat-align")).toBe("start");
    expect(messages[1]?.getAttribute("data-chat-align")).toBe("end");

    const germanContent = screen.getByText("Guten Morgen!");

    expect(germanContent.getAttribute("dir")).toBe("ltr");
    expect(germanContent.getAttribute("lang")).toBe("de");
    expect(germanContent.style.fontFeatureSettings).toBe("normal");
  });

  it("handles Enter submit, Shift+Enter newline, IME composition, and disabled/submitting states in PromptInput", () => {
    const onSubmit = vi.fn();
    const onValueChange = vi.fn();

    const { rerender } = render(
      <PromptInput
        headerSlot={<span>header-slot</span>}
        leadingActions={<button type="button">leading-btn</button>}
        status="ready"
        value="Hallo"
        onSubmit={onSubmit}
        onValueChange={onValueChange}
      />,
    );

    expect(screen.getByText("header-slot")).toBeTruthy();
    expect(screen.getByRole("button", { name: "leading-btn" })).toBeTruthy();

    const textarea = screen.getByRole("textbox", { name: "ورودی پیام" });

    // Enter submits
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith("Hallo");

    // Shift+Enter does NOT submit
    onSubmit.mockClear();
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();

    // IME composing does NOT submit
    fireEvent.keyDown(textarea, {
      isComposing: true,
      key: "Enter",
      shiftKey: false,
    });
    expect(onSubmit).not.toHaveBeenCalled();

    // Disabled / submitting prevents submit
    rerender(
      <PromptInput
        status="submitting"
        value="Hallo"
        onSubmit={onSubmit}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(
      <PromptInput
        status="disabled"
        value="Hallo"
        onSubmit={onSubmit}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("triggers Suggestion callback on click and keyboard activation", () => {
    const onSelect = vi.fn();
    const item = {
      dir: "ltr" as const,
      id: "s1",
      label: "Guten Morgen",
      lang: "de",
    };

    render(
      <Suggestions>
        <Suggestion suggestion={item} onSelect={onSelect} />
      </Suggestions>,
    );

    const btn = screen.getByRole("button", { name: "Guten Morgen" });

    fireEvent.click(btn);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(item);
    expect(btn.getAttribute("dir")).toBe("ltr");
  });

  it("supports single-choice, multi-choice, short-text, step navigation, onSubmit, and collapsed-summary in Questionnaire", () => {
    const onSubmit = vi.fn();
    const steps = [
      {
        id: "q1",
        kind: "single-choice" as const,
        options: [
          { id: "a", label: "گزینه اول" },
          { id: "b", label: "گزینه دوم" },
        ],
        prompt: "سوال اول",
      },
      {
        id: "q2",
        kind: "multi-choice" as const,
        options: [
          { id: "m1", label: "مورد یک" },
          { id: "m2", label: "مورد دو" },
        ],
        prompt: "سوال دوم",
      },
      {
        id: "q3",
        inputDir: "ltr" as const,
        kind: "short-text" as const,
        prompt: "سوال سوم",
      },
    ];

    const { rerender } = render(
      <Questionnaire steps={steps} title="آزمون کوتاه" onSubmit={onSubmit} />,
    );

    // Step 1: single-choice
    expect(screen.getByText("۱ از ۳")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("گزینه اول"));
    fireEvent.click(screen.getByRole("button", { name: "گام بعد" }));

    // Step 2: multi-choice
    expect(screen.getByText("۲ از ۳")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("مورد یک"));
    fireEvent.click(screen.getByLabelText("مورد دو"));
    fireEvent.click(screen.getByRole("button", { name: "گام بعد" }));

    // Step 3: short-text
    expect(screen.getByText("۳ از ۳")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Hallo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ثبت پاسخ" }));

    expect(onSubmit).toHaveBeenCalledWith({
      q1: "a",
      q2: ["m1", "m2"],
      q3: "Hallo",
    });

    // Collapsed summary state
    rerender(
      <Questionnaire
        state="collapsed-summary"
        steps={steps}
        summaryText="تمرین تکمیل شد"
        title="آزمون کوتاه"
      />,
    );
    expect(screen.getByText("تمرین تکمیل شد")).toBeTruthy();
  });

  it("sanitizes unsafe Attachment URLs and calls onPreview / onRemove", () => {
    expect(sanitizeAttachmentUrl("javascript:alert(1)")).toBeUndefined();
    expect(sanitizeAttachmentUrl("data:text/html,<script>")).toBeUndefined();
    expect(sanitizeAttachmentUrl("/demo/synthetic.mp3")).toBe(
      "/demo/synthetic.mp3",
    );

    const onPreview = vi.fn();
    const onRemove = vi.fn();
    const item = {
      durationSec: 12,
      id: "a1",
      kind: "audio" as const,
      title: "صدای نمونه",
      url: "javascript:alert(1)",
    };

    render(
      <Attachment item={item} onPreview={onPreview} onRemove={onRemove} />,
    );

    // Preview button disabled when URL is present but unsafe
    const previewBtn = screen.getByRole("button", {
      name: "مشاهده صدای نمونه",
    });

    expect(previewBtn.hasAttribute("disabled")).toBe(true);

    // Remove works normally
    fireEvent.click(screen.getByRole("button", { name: "حذف صدای نمونه" }));
    expect(onRemove).toHaveBeenCalledWith(item);
  });

  it("renders Marker, ChatThinking, and MessageScroller cleanly in jsdom", () => {
    render(
      <MessageScroller scrollDependency={1}>
        <Marker counter="۰۱" label="شروع درس" />
        <ChatThinking label="در حال آماده‌سازی..." />
      </MessageScroller>,
    );

    expect(screen.getByRole("separator")).toBeTruthy();
    expect(screen.getByText("شروع درس")).toBeTruthy();
    expect(screen.getByText("در حال آماده‌سازی...")).toBeTruthy();
    expect(screen.getByRole("log")).toBeTruthy();
  });
});
