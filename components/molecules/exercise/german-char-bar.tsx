"use client";

import type { RefObject } from "react";
import { Button } from "@heroui/react";

const GERMAN_CHARS = ["ä", "ö", "ü", "ß"] as const;

export interface GermanCharBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (nextValue: string, insertedChar: string) => void;
  isDisabled?: boolean;
  className?: string;
}

export function GermanCharBar({
  inputRef,
  value,
  onChange,
  isDisabled = false,
  className = "",
}: GermanCharBarProps) {
  const handleInsert = (char: string) => {
    if (isDisabled) return;
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const safeStart = Math.max(0, Math.min(start, value.length));
    const safeEnd = Math.max(safeStart, Math.min(end, value.length));
    const nextValue =
      value.slice(0, safeStart) + char + value.slice(safeEnd);
    const nextCaret = safeStart + char.length;

    onChange(nextValue, char);

    if (el) {
      const restore = () => {
        el.focus();
        try {
          el.setSelectionRange(nextCaret, nextCaret);
        } catch {
          // Ignore browsers that disallow selection range on certain input states.
        }
      };
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(restore);
      } else {
        restore();
      }
    }
  };

  return (
    <div
      data-no-drag
      dir="ltr"
      role="group"
      aria-label="کاراکترهای ویژه آلمانی"
      style={{ fontFeatureSettings: "normal" }}
      className={`flex items-center gap-1.5 ${className}`.trim()}
    >
      {GERMAN_CHARS.map((char) => (
        <Button
          key={char}
          size="sm"
          variant="secondary"
          isDisabled={isDisabled}
          aria-label={`درج ${char}`}
          data-no-drag
          onMouseDown={(event) => {
            // Keep active input focus and caret selection on desktop browsers.
            event.preventDefault();
          }}
          onPress={() => handleInsert(char)}
          className="min-w-9 px-2.5 font-medium"
        >
          {char}
        </Button>
      ))}
    </div>
  );
}
