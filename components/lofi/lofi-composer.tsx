"use client";

import type { ReactNode } from "react";

import { useEffect, useRef, useState } from "react";
import { Button, Input } from "@heroui/react";
import {
  Keyboard,
  Mic,
  Paperclip,
  Send,
  Sparkles,
  X,
} from "lucide-react";

import { formatMmSs } from "./lofi-mock-data";

const GERMAN_CHARS = ["ä", "ö", "ü", "ß"] as const;

export type LofiComposerMode = "free" | "interactive" | "waiting";

export type ComposerFileAttachment = {
  name: string;
  sizeBytes: number;
  type: string;
};

export interface LofiComposerProps {
  mode?: LofiComposerMode;
  germanMode: boolean;
  placeholder: string;
  mobileFrame: boolean;
  disabled?: boolean;
  contextHintFa?: string | null;
  waitingLabel?: string;
  interactiveContent?: ReactNode;
  canToggleMode?: boolean;
  onToggleMode?: () => void;
  onSendText: (text: string) => void;
  onSendVoice: (durationSec: number, audioUrl?: string) => void;
  onSendFile?: (file: ComposerFileAttachment) => void;
  onHeightChange?: (heightPx: number) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Unified fixed bottom input dock supporting 3 statuses:
 * - free: text + local voice (MediaRecorder with timer fallback) + local file attachment
 * - interactive: fixed bottom container hosting ready-made reply-builder options for Loopy
 * - waiting: compact calm disabled status bar (e.g. during video gate or Loopy typing)
 */
export function LofiComposer({
  mode = "free",
  germanMode,
  placeholder,
  mobileFrame,
  disabled = false,
  contextHintFa,
  waitingLabel = "در حال آماده‌سازی…",
  interactiveContent,
  canToggleMode = false,
  onToggleMode,
  onSendText,
  onSendVoice,
  onSendFile,
  onHeightChange,
}: LofiComposerProps) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<ComposerFileAttachment | null>(
    null,
  );
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingCaretRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const sendOnStopRef = useRef(false);
  const recordDurationRef = useRef(0);

  // Measure dock height so the scrolling chat thread never hides behind it.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !onHeightChange) return;
    const report = () => onHeightChange(Math.ceil(el.getBoundingClientRect().height));
    report();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => {
      observer.disconnect();
      onHeightChange(0);
    };
  }, [onHeightChange]);

  // Keep dock visible above mobile virtual keyboards when visualViewport shrinks.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const offset = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop,
      );
      setKeyboardOffset(offset > 80 ? Math.round(offset) : 0);
    };
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);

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
    recordDurationRef.current = recordSeconds;
    const timer = window.setInterval(() => {
      setRecordSeconds((prev) => {
        const next = prev + 1;
        recordDurationRef.current = next;
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRecording]);

  // Clean up any active microphone stream on unmount.
  useEffect(() => {
    return () => {
      sendOnStopRef.current = false;
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // Ignore stop errors.
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
    };
  }, []);

  const stopTracks = () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  };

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

  const handleSubmitFree = () => {
    if (disabled) return;
    const trimmed = text.trim();

    if (attachment && onSendFile) {
      onSendFile(attachment);
      setAttachment(null);
      if (trimmed) {
        onSendText(trimmed);
        setText("");
      }
      return;
    }

    if (!trimmed) return;
    onSendText(trimmed);
    setText("");
  };

  const handlePickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setAttachment({
      name: file.name,
      sizeBytes: file.size,
      type: file.type || "application/octet-stream",
    });
  };

  const handleStartRecording = () => {
    if (disabled || isRecording) return;
    setRecordSeconds(1);
    recordDurationRef.current = 1;
    setIsRecording(true);
    audioChunksRef.current = [];
    sendOnStopRef.current = false;

    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== "undefined"
    ) {
      void navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          mediaStreamRef.current = stream;
          const recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;

          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
          };

          recorder.onstop = () => {
            stopTracks();
            const shouldSend = sendOnStopRef.current;
            sendOnStopRef.current = false;
            mediaRecorderRef.current = null;
            if (!shouldSend) return;
            const blob =
              audioChunksRef.current.length > 0
                ? new Blob(audioChunksRef.current, { type: "audio/webm" })
                : null;
            const url = blob ? URL.createObjectURL(blob) : undefined;
            onSendVoice(Math.max(1, recordDurationRef.current), url);
          };

          recorder.start();
        })
        .catch(() => {
          // Graceful fallback: continue with local timer-only voice simulation.
          mediaRecorderRef.current = null;
        });
    }
  };

  const handleCancelRecording = () => {
    sendOnStopRef.current = false;
    setIsRecording(false);
    setRecordSeconds(0);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        stopTracks();
      }
    } else {
      stopTracks();
    }
  };

  const handleSendRecording = () => {
    const duration = Math.max(1, recordDurationRef.current || recordSeconds);
    setIsRecording(false);
    setRecordSeconds(0);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      sendOnStopRef.current = true;
      try {
        mediaRecorderRef.current.stop();
      } catch {
        stopTracks();
        onSendVoice(duration);
      }
    } else {
      stopTracks();
      onSendVoice(duration);
    }
  };

  const hasFreeContent = Boolean(text.trim() || attachment);

  return (
    <div
      ref={rootRef}
      data-lofi-composer
      data-composer-mode={mode}
      data-no-drag
      className="pointer-events-none fixed inset-x-0 z-40 px-3"
      dir="rtl"
      style={{
        bottom: keyboardOffset ? `${keyboardOffset + 8}px` : "16px",
        marginBottom: keyboardOffset ? undefined : "env(safe-area-inset-bottom)",
      }}
    >
      <div
        className="pointer-events-auto mx-auto flex w-full flex-col items-stretch gap-2"
        style={{
          maxWidth: mobileFrame ? "366px" : "min(500px, calc(100vw - 24px))",
        }}
      >
        {(contextHintFa || canToggleMode) && mode !== "waiting" && (
          <div className="flex items-center justify-between gap-2 px-1">
            {contextHintFa ? (
              <span className="truncate rounded-full bg-surface px-3 py-1 text-xs text-muted">
                {contextHintFa}
              </span>
            ) : (
              <span />
            )}

            {canToggleMode && onToggleMode && (
              <Button
                aria-label={
                  mode === "interactive"
                    ? "تغییر به پیام آزاد"
                    : "بازگشت به گزینه‌های آماده"
                }
                className="h-11 min-h-11 shrink-0 rounded-full border-0 bg-surface px-3 text-xs font-medium text-foreground shadow-none hover:bg-surface-secondary"
                size="sm"
                variant="secondary"
                onPress={onToggleMode}
              >
                {mode === "interactive" ? (
                  <>
                    <Keyboard aria-hidden="true" className="size-3.5" />
                    <span>پیام آزاد</span>
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden="true" className="size-3.5" />
                    <span>گزینه‌ها</span>
                  </>
                )}
              </Button>
            )}
          </div>
        )}

        {mode === "waiting" ? (
          <div
            className="flex w-full items-center justify-center rounded-full bg-surface px-4 py-3 text-xs font-medium text-muted"
            role="status"
          >
            {waitingLabel}
          </div>
        ) : mode === "interactive" ? (
          <div className="ios-squircle-card flex w-full flex-col gap-2 bg-surface p-2">
            {interactiveContent}
          </div>
        ) : (
          <>
            {germanMode && !isRecording && (
              <div
                aria-label="کاراکترهای ویژه آلمانی"
                className="flex w-fit items-center gap-1 self-center rounded-full bg-surface p-1"
                dir="ltr"
                role="group"
              >
                {GERMAN_CHARS.map((char) => (
                  <Button
                    key={char}
                    aria-label={`درج ${char}`}
                    className="h-11 min-h-11 min-w-11 rounded-full border-0 bg-surface-secondary text-sm font-medium text-foreground shadow-none hover:bg-surface-tertiary"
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

            {attachment && !isRecording && (
              <div className="flex w-fit max-w-full items-center gap-2 self-start rounded-full bg-surface px-3 py-1.5 text-xs text-foreground">
                <Paperclip aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
                <span className="truncate font-medium" dir="ltr">
                  {attachment.name}
                </span>
                <span className="font-tabular shrink-0 text-xs text-muted" dir="ltr">
                  {formatFileSize(attachment.sizeBytes)}
                </span>
                <Button
                  isIconOnly
                  aria-label="حذف فایل پیوست"
                  className="size-11 min-h-11 min-w-11 rounded-full border-0 bg-surface-secondary text-muted shadow-none"
                  size="sm"
                  variant="ghost"
                  onPress={() => setAttachment(null)}
                >
                  <X aria-hidden="true" className="size-3.5" />
                </Button>
              </div>
            )}

            {isRecording ? (
              <div className="flex w-full items-center justify-between gap-2 rounded-full bg-surface p-2">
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

                <div className="flex items-center gap-2">
                  <Button
                    className="h-11 min-h-11 rounded-full border-0 bg-surface-secondary px-3 text-xs text-muted shadow-none"
                    size="sm"
                    variant="secondary"
                    onPress={handleCancelRecording}
                  >
                    لغو
                  </Button>
                  <Button
                    className="h-11 min-h-11 rounded-full border-0 bg-accent px-4 text-xs font-semibold text-accent-foreground shadow-none"
                    size="sm"
                    variant="primary"
                    onPress={handleSendRecording}
                  >
                    ارسال ویس
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex w-full items-center gap-1.5 rounded-full bg-surface p-2">
                <input
                  ref={fileInputRef}
                  hidden
                  type="file"
                  onChange={handlePickFile}
                />
                {onSendFile && (
                  <Button
                    isIconOnly
                    aria-label="پیوست فایل"
                    className="size-11 min-h-11 min-w-11 shrink-0 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
                    isDisabled={disabled}
                    size="sm"
                    variant="secondary"
                    onPress={() => fileInputRef.current?.click()}
                  >
                    <Paperclip aria-hidden="true" className="size-4" />
                  </Button>
                )}

                <Button
                  isIconOnly
                  aria-label="ضبط ویس"
                  className="size-11 min-h-11 min-w-11 shrink-0 rounded-full border-0 bg-surface-secondary text-foreground shadow-none hover:bg-surface-tertiary"
                  isDisabled={disabled}
                  size="sm"
                  variant="secondary"
                  onPress={handleStartRecording}
                >
                  <Mic aria-hidden="true" className="size-4" />
                </Button>

                <Input
                  ref={inputRef}
                  aria-label={placeholder}
                  autoComplete="off"
                  className="h-11 min-h-11 min-w-0 flex-1 rounded-full border-0 bg-transparent px-3 text-sm text-foreground shadow-none placeholder:text-muted disabled:opacity-50"
                  dir={germanMode ? "ltr" : "rtl"}
                  disabled={disabled}
                  lang={germanMode ? "de" : "fa"}
                  placeholder={placeholder}
                  spellCheck={false}
                  type="text"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      handleSubmitFree();
                    }
                  }}
                />

                <Button
                  isIconOnly
                  aria-label="ارسال پیام"
                  className="size-11 min-h-11 min-w-11 shrink-0 rounded-full border-0 bg-accent text-accent-foreground shadow-none disabled:opacity-40"
                  isDisabled={disabled || !hasFreeContent}
                  size="sm"
                  variant="primary"
                  onPress={handleSubmitFree}
                >
                  <Send aria-hidden="true" className="size-4 -scale-x-100" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
