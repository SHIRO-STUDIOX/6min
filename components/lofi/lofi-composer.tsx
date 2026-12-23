"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";

import { formatMmSs } from "./lofi-mock-data";

const GERMAN_CHARS = ["ä", "ö", "ü", "ß"] as const;

export interface LofiComposerProps {
  germanMode: boolean;
  placeholder: string;
  mobileFrame: boolean;
  disabled?: boolean;
  contextHintFa?: string | null;
  onSendText: (text: string) => void;
  onSendVoice: (durationSec: number) => void;
}

/** Floating pill composer matching bottom-dock.tsx spacing, radius, and glass blur. */
export function LofiComposer({
  germanMode,
  placeholder,
  mobileFrame,
  disabled = false,
  contextHintFa,
  onSendText,
  onSendVoice,
}: LofiComposerProps) {
  const [text, setText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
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
      // Ignore selection range failures.
    }
  }, [text]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRecording]);

  const handleInsertGermanChar = (char: string) => {
    if (disabled) return;
    const el = inputRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const safeStart = Math.max(0, Math.min(start, text.length));
    const safeEnd = Math.max(safeStart, Math.min(end, text.length));
    const nextValue = text.slice(0, safeStart) + char + text.slice(safeEnd);
    const nextCaret = safeStart + char.length;

    pendingCaretRef.current = nextCaret;
    setText(nextValue);

    if (el) {
      const restore = () => {
        if (document.activeElement !== el) {
          el.focus({ preventScroll: true });
        }

        try {
          el.setSelectionRange(nextCaret, nextCaret);
        } catch {
          // Ignore selection range failures.
        }
      };

      requestAnimationFrame(() => {
        restore();
        requestAnimationFrame(restore);
      });
    }
  };

  const handleSubmitText = () => {
    const trimmed = text.trim();

    if (!trimmed || disabled) return;
    onSendText(trimmed);
    setText("");
  };

  const handleStartRecording = () => {
    if (disabled) return;
    setRecordSeconds(1);
    setIsRecording(true);
  };

  const handleCancelRecording = () => {
    setIsRecording(false);
    setRecordSeconds(0);
  };

  const handleSendRecording = () => {
    const duration = Math.max(1, recordSeconds);

    setIsRecording(false);
    setRecordSeconds(0);
    onSendVoice(duration);
  };

  return (
    <div
      data-lofi-composer
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 px-3"
      dir="rtl"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        className="pointer-events-auto mx-auto flex w-full flex-col items-center gap-2"
        style={{
          maxWidth: mobileFrame ? "366px" : "min(500px, calc(100vw - 24px))",
        }}
      >
        {germanMode && !isRecording && (
          <div
            aria-label="کاراکترهای ویژه آلمانی"
            className="flex items-center gap-1 rounded-full bg-surface/85 p-1 backdrop-blur-xl"
            dir="ltr"
            role="group"
            style={{ fontFeatureSettings: "normal" }}
          >
            {GERMAN_CHARS.map((char) => (
              <Button
                key={char}
                aria-label={`درج ${char}`}
                className="h-9 min-h-9 min-w-9 rounded-full border-0 bg-surface-secondary/80 text-sm font-medium text-foreground shadow-none hover:bg-surface-tertiary"
                isDisabled={disabled}
                size="sm"
                variant="secondary"
                onMouseDown={(event) => event.preventDefault()}
                onPress={() => handleInsertGermanChar(char)}
              >
                {char}
              </Button>
            ))}
          </div>
        )}

        {contextHintFa && (
          <p className="rounded-full bg-surface/80 px-3 py-1 text-[11px] text-muted backdrop-blur-xl">
            {contextHintFa}
          </p>
        )}

        {isRecording ? (
          <div className="flex w-full items-center justify-between gap-2 rounded-full bg-surface/85 p-[6px] backdrop-blur-xl">
            <div className="flex items-center gap-2 px-3">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-danger motion-safe:animate-pulse"
              />
              <span
                className="font-tabular text-xs font-medium text-foreground"
                dir="ltr"
              >
                {formatMmSs(recordSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                className="h-10 min-h-10 rounded-full border-0 bg-surface-secondary/80 px-3.5 text-xs text-muted shadow-none"
                size="sm"
                variant="secondary"
                onPress={handleCancelRecording}
              >
                لغو
              </Button>
              <Button
                className="h-10 min-h-10 rounded-full border-0 bg-foreground px-4 text-xs font-semibold text-background shadow-none"
                size="sm"
                variant="primary"
                onPress={handleSendRecording}
              >
                ارسال ویس
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex w-full items-center gap-1.5 rounded-full bg-surface/85 p-[6px] backdrop-blur-xl">
            <Button
              aria-label="ضبط ویس تستی"
              className="h-10 min-h-10 shrink-0 rounded-full border-0 bg-surface-secondary/80 px-3.5 text-xs font-medium text-foreground shadow-none hover:bg-surface-tertiary"
              isDisabled={disabled}
              size="sm"
              variant="secondary"
              onPress={handleStartRecording}
            >
              ویس
            </Button>

            <input
              ref={inputRef}
              aria-label={placeholder}
              autoComplete="off"
              className="h-10 min-h-10 min-w-0 flex-1 rounded-full border-0 bg-transparent px-3 text-sm text-foreground placeholder:text-muted focus:outline-none disabled:opacity-50"
              dir={germanMode ? "ltr" : "rtl"}
              disabled={disabled}
              lang={germanMode ? "de" : "fa"}
              placeholder={placeholder}
              spellCheck={false}
              style={germanMode ? { fontFeatureSettings: "normal" } : undefined}
              type="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSubmitText();
                }
              }}
            />

            <Button
              aria-label="ارسال پیام"
              className="h-10 min-h-10 shrink-0 rounded-full border-0 bg-foreground px-4 text-xs font-semibold text-background shadow-none disabled:opacity-40"
              isDisabled={disabled || !text.trim()}
              size="sm"
              variant="primary"
              onPress={handleSubmitText}
            >
              ارسال
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
