"use client";

import { useEffect, useRef, type RefObject } from "react";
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
  const pendingCaretRef = useRef<number | null>(null);

  useEffect(() => {
    const caret = pendingCaretRef.current;
    const el = inputRef.current;
    if (caret === null || !el) return;
    pendingCaretRef.current = null;
    try {
      el.focus({ preventScroll: true });
      el.setSelectionRange(caret, caret);
    } catch {
      // Ignore browsers that disallow selection range on certain input states.
    }
  }, [value, inputRef]);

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

    pendingCaretRef.current = nextCaret;
    onChange(nextValue, char);

    if (el) {
      const restore = () => {
        if (document.activeElement !== el) {
          el.focus({ preventScroll: true });
        }
        try {
          el.setSelectionRange(nextCaret, nextCaret);
        } catch {
          // Ignore browsers that disallow selection range on certain input states.
        }
      };
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          restore();
          requestAnimationFrame(restore);
        });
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
      className={`flex flex-wrap items-center gap-1.5 ${className}`.trim()}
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
          className="min-h-11 min-w-11 rounded-xl border border-separator/70 bg-surface font-semibold text-foreground transition-colors motion-reduce:transition-none hover:border-accent/60 hover:bg-accent/10"
        >
          {char}
        </Button>
      ))}
    </div>
  );
}
