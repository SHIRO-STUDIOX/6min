"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";

import { formatMmSs } from "./lofi-mock-data";

const GERMAN_CHARS = ["ä", "ö", "ü", "ß"] as const;

export interface LofiComposerProps {
  germanMode: boolean;
  placeholder: string;
  disabled?: boolean;
  contextHintFa?: string | null;
  onSendText: (text: string) => void;
  onSendVoice: (durationSec: number) => void;
}

export function LofiComposer({
  germanMode,
  placeholder,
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
      className="shrink-0 bg-surface px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      dir="rtl"
    >
      <div className="mx-auto flex w-full max-w-[500px] flex-col gap-2">
        {contextHintFa && (
          <p className="text-[11px] text-muted">{contextHintFa}</p>
        )}

        {germanMode && !isRecording && (
          <div
            aria-label="کاراکترهای ویژه آلمانی"
            className="flex flex-wrap items-center gap-1.5"
            dir="ltr"
            role="group"
            style={{ fontFeatureSettings: "normal" }}
          >
            {GERMAN_CHARS.map((char) => (
              <Button
                key={char}
                aria-label={`درج ${char}`}
                className="min-h-11 min-w-11 rounded-xl border-0 bg-surface-secondary text-sm font-medium text-foreground shadow-none hover:bg-surface-tertiary"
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

        {isRecording ? (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-surface-secondary px-3 py-1.5">
            <div className="flex items-center gap-2">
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
                className="min-h-11 rounded-xl border-0 bg-surface px-3 text-xs text-muted shadow-none"
                size="sm"
                variant="secondary"
                onPress={handleCancelRecording}
              >
                لغو
              </Button>
              <Button
                className="min-h-11 rounded-xl border-0 bg-foreground px-4 text-xs font-semibold text-background shadow-none"
                size="sm"
                variant="primary"
                onPress={handleSendRecording}
              >
                ارسال ویس
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              aria-label="ضبط ویس تستی"
              className="min-h-11 shrink-0 rounded-2xl border-0 bg-surface-secondary px-3 text-xs font-medium text-foreground shadow-none hover:bg-surface-tertiary"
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
              className="min-h-11 min-w-0 flex-1 rounded-2xl border-0 bg-surface-secondary px-4 text-sm text-foreground placeholder:text-muted focus:bg-surface-tertiary focus:outline-none disabled:opacity-50"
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
              className="min-h-11 shrink-0 rounded-2xl border-0 bg-foreground px-4 text-xs font-semibold text-background shadow-none disabled:opacity-40"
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
