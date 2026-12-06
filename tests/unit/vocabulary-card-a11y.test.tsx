// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { VocabularyCard } from "../../components/organisms/vocabulary-card";

beforeAll(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(
    () => Promise.resolve(),
  );
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

afterEach(cleanup);

it("renders audio pronunciation controls as sibling buttons outside match tiles (no nested interactive elements)", () => {
  const onAudioPlay = vi.fn();
  const pairs = [
    {
      id: "p1",
      source: {
        text: "Hallo",
        subText: "/haˈloː/",
        audioSrc: "/audio/hallo.mp3",
      },
      target: {
        text: "سلام",
      },
    },
  ];

  const { container } = render(
    <VocabularyCard
      autoShuffleTarget={false}
      pairs={pairs}
      onAudioPlay={onAudioPlay}
    />,
  );

  const buttons = Array.from(container.querySelectorAll("button"));
  expect(buttons.length).toBeGreaterThanOrEqual(3);
  for (const button of buttons) {
    expect(
      button.querySelector(
        "button, [role='button'], a[href], input, select, textarea",
      ),
    ).toBeNull();
  }

  const audioButton = screen.getByRole("button", { name: "پخش تلفظ Hallo" });
  const tileButton = screen.getByRole("button", { name: /^Hallo/ });
  expect(tileButton).not.toBe(audioButton);
  expect(tileButton.getAttribute("aria-pressed")).toBe("false");

  fireEvent.click(audioButton);
  expect(onAudioPlay).toHaveBeenCalledTimes(1);
  expect(onAudioPlay).toHaveBeenCalledWith(
    "/audio/hallo.mp3",
    expect.objectContaining({ text: "Hallo" }),
  );
  expect(tileButton.getAttribute("aria-pressed")).toBe("false");
});
