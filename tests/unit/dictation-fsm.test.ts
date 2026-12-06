// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { useDictationFsm } from "../../hooks/use-dictation-fsm";
import type { DictationPrompt } from "../../types/dictation";

beforeAll(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(
    () => Promise.resolve(),
  );
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
});

const PROMPTS: DictationPrompt[] = [
  {
    id: "p-1",
    audioUrl: "https://example.com/1.mp3",
    targetText: "Hallo",
  },
  {
    id: "p-2",
    audioUrl: "https://example.com/2.mp3",
    targetText: "Danke",
  },
];

it("preserves progress and advances to the next prompt without resetting when autoPlayOnLoad is enabled", () => {
  vi.useFakeTimers();
  const onAudioPlay = vi.fn();
  const onComplete = vi.fn();

  const { result, unmount } = renderHook(() =>
    useDictationFsm({
      prompts: PROMPTS,
      autoPlayOnLoad: true,
      successFeedbackMs: 50,
      errorFeedbackMs: 50,
      onAudioPlay,
      onComplete,
    }),
  );

  // Initial auto-play timer (300ms) for prompt 0
  act(() => {
    vi.advanceTimersByTime(350);
  });
  expect(onAudioPlay).toHaveBeenCalledWith("https://example.com/1.mp3", PROMPTS[0]);
  expect(result.current.currentIndex).toBe(0);

  // One incorrect attempt increments mistakeCount
  act(() => {
    result.current.handleInputChange("wrong");
  });
  act(() => {
    result.current.submitAnswer();
  });
  expect(result.current.mistakeCount).toBe(1);
  act(() => {
    vi.advanceTimersByTime(100);
  });

  // Correct answer advances from prompt 0 -> prompt 1 and retains mistakes/count
  act(() => {
    result.current.handleInputChange("Hallo");
  });
  act(() => {
    result.current.submitAnswer();
  });
  act(() => {
    vi.advanceTimersByTime(100);
  });

  // Trigger auto-play timer (150ms) for prompt 1
  act(() => {
    vi.advanceTimersByTime(200);
  });

  expect(result.current.currentIndex).toBe(1);
  expect(result.current.currentPrompt?.id).toBe("p-2");
  expect(result.current.completedPromptsCount).toBe(1);
  expect(result.current.mistakeCount).toBe(1);
  expect(onAudioPlay).toHaveBeenLastCalledWith("https://example.com/2.mp3", PROMPTS[1]);
  expect(onComplete).not.toHaveBeenCalled();

  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
