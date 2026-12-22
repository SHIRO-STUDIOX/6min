"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { Mic, Play, Square, Trash2 } from "lucide-react";

export interface LocalVoiceCompareProps {
  allowLocalRecording?: boolean;
  isDisabled?: boolean;
  className?: string;
}

type RecorderStatus = "idle" | "recording" | "ready" | "unavailable" | "denied";

export function LocalVoiceCompare({
  allowLocalRecording = false,
  isDisabled = false,
  className = "",
}: LocalVoiceCompareProps) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const playbackRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  audioUrlRef.current = audioUrl;

  const cleanupMedia = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop errors during teardown.
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (playbackRef.current) {
      playbackRef.current.pause();
      playbackRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupMedia();
    };
  }, [cleanupMedia]);

  if (!allowLocalRecording) {
    return null;
  }

  const handleStart = async () => {
    if (isDisabled) return;
    if (
      typeof window === "undefined" ||
      typeof MediaRecorder === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setStatus("unavailable");
      return;
    }

    try {
      cleanupMedia();
      setAudioUrl(null);
      chunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
          setStatus("ready");
        } else {
          setStatus("idle");
        }
      };

      recorder.start();
      setStatus("recording");
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setStatus("denied");
      } else {
        setStatus("unavailable");
      }
    }
  };

  const handleStop = () => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
  };

  const handlePlayback = () => {
    if (!audioUrl) return;
    if (playbackRef.current) {
      playbackRef.current.pause();
    }
    const audio = new Audio(audioUrl);
    playbackRef.current = audio;
    void audio.play().catch(() => {
      // Ignore autoplay errors.
    });
  };

  const handleClear = () => {
    cleanupMedia();
    setAudioUrl(null);
    setStatus("idle");
  };

  return (
    <div
      data-no-drag
      dir="rtl"
      className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-separator/70 bg-surface-secondary/40 px-3 py-2 text-xs ${className}`.trim()}
    >
      <div className="flex items-center gap-2">
        {status === "recording" ? (
          <Button
            size="sm"
            variant="danger"
            isDisabled={isDisabled}
            onPress={handleStop}
            data-no-drag
          >
            <Square className="size-3.5" />
            <span>توقف ضبط</span>
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            isDisabled={isDisabled}
            onPress={() => {
              void handleStart();
            }}
            data-no-drag
          >
            <Mic className="size-3.5" />
            <span>تمرین تلفظ محلی</span>
          </Button>
        )}

        {audioUrl && (
          <>
            <Button
              size="sm"
              variant="ghost"
              isDisabled={isDisabled}
              aria-label="پخش صدای ضبط‌شده"
              onPress={handlePlayback}
              data-no-drag
            >
              <Play className="size-3.5" />
              <span>پخش</span>
            </Button>
            <Button
              size="sm"
              isIconOnly
              variant="ghost"
              isDisabled={isDisabled}
              aria-label="حذف ضبط محلی"
              onPress={handleClear}
              data-no-drag
            >
              <Trash2 className="size-3.5" />
            </Button>
          </>
        )}
      </div>

      <span className="text-[11px] text-muted" role="status">
        {status === "unavailable"
          ? "ضبط صدا در این مرورگر یا دستگاه در دسترس نیست (اختیاری)."
          : status === "denied"
            ? "مجوز میکروفون رد شد؛ می‌توانید بدون ضبط ادامه دهید."
            : status === "recording"
              ? "در حال ضبط فقط در حافظهٔ مرورگر…"
              : status === "ready"
                ? "آماده بازپخش (آپلود نمی‌شود و در نمره اثر ندارد)."
                : "اختیاری؛ فقط روی دستگاه شما می‌ماند."}
      </span>
    </div>
  );
}
