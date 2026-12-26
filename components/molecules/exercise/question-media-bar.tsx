"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, ProgressBar } from "@heroui/react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import type { QuestionMedia } from "@/lib/contracts/content";

let stopActiveMediaBar: (() => void) | null = null;

function formatTime(ms: number): string {
  const safeMs = Math.max(0, Math.round(ms));
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export interface QuestionMediaBarProps {
  media: QuestionMedia;
  /** Optional video URL used only when media.kind === "video-segment". Never touches watch-sessions. */
  videoUrl?: string;
  isDisabled?: boolean;
  className?: string;
}

export function QuestionMediaBar({
  media,
  videoUrl,
  isDisabled = false,
  className = "",
}: QuestionMediaBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1>(1);
  const [positionMs, setPositionMs] = useState(
    media.kind === "video-segment" ? media.startMs : 0,
  );
  const [durationMs, setDurationMs] = useState(
    media.kind === "video-segment" ? media.endMs - media.startMs : 0,
  );

  const stopSelf = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    setIsPlaying(false);
    if (media.kind === "video-segment") {
      setPositionMs(media.startMs);
      setDurationMs(Math.max(1, media.endMs - media.startMs));
    } else {
      setPositionMs(0);
      setDurationMs(0);
    }
  }, [media]);

  useEffect(() => {
    return () => {
      if (stopActiveMediaBar === stopSelf) {
        stopActiveMediaBar = null;
      }
      stopSelf();
    };
  }, [stopSelf]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  const claimPlayback = useCallback(() => {
    if (stopActiveMediaBar && stopActiveMediaBar !== stopSelf) {
      stopActiveMediaBar();
    }
    stopActiveMediaBar = stopSelf;
  }, [stopSelf]);

  const handleTogglePlay = useCallback(() => {
    if (isDisabled) return;

    if (media.kind === "audio") {
      const el = audioRef.current;
      if (!el) return;
      if (isPlaying) {
        el.pause();
        setIsPlaying(false);
      } else {
        claimPlayback();
        el.playbackRate = playbackRate;
        void el
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
      return;
    }

    const el = videoRef.current;
    if (!el || !videoUrl) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      claimPlayback();
      const startSec = media.startMs / 1000;
      const endSec = media.endMs / 1000;
      if (el.currentTime < startSec || el.currentTime >= endSec - 0.05) {
        el.currentTime = startSec;
      }
      el.playbackRate = playbackRate;
      void el
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [claimPlayback, isDisabled, isPlaying, media, playbackRate, videoUrl]);

  const handleRepeatSegment = useCallback(() => {
    if (isDisabled || media.kind !== "video-segment") return;
    const el = videoRef.current;
    if (!el || !videoUrl) return;
    claimPlayback();
    el.currentTime = media.startMs / 1000;
    setPositionMs(media.startMs);
    el.playbackRate = playbackRate;
    void el
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [claimPlayback, isDisabled, media, playbackRate, videoUrl]);

  const elapsedMs =
    media.kind === "video-segment"
      ? Math.max(0, Math.min(durationMs, positionMs - media.startMs))
      : Math.max(0, positionMs);
  const progressValue =
    durationMs > 0 ? Math.min(100, Math.max(0, (elapsedMs / durationMs) * 100)) : 0;

  return (
    <div
      data-no-drag
      data-question-media={media.kind}
      dir="ltr"
      className={`flex flex-col gap-2 rounded-2xl border border-separator/70 bg-surface-secondary/60 p-2.5 ${className}`.trim()}
    >
      {media.kind === "audio" ? (
        <audio
          ref={audioRef}
          src={media.url}
          preload="none"
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) setDurationMs(dur * 1000);
          }}
          onTimeUpdate={(e) => {
            setPositionMs(e.currentTarget.currentTime * 1000);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setPositionMs(0);
          }}
          onError={() => setIsPlaying(false)}
        >
          <track kind="captions" />
        </audio>
      ) : videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          preload="metadata"
          playsInline
          className="hidden"
          onTimeUpdate={(e) => {
            const curMs = e.currentTarget.currentTime * 1000;
            if (curMs >= media.endMs) {
              e.currentTarget.pause();
              e.currentTarget.currentTime = media.startMs / 1000;
              setPositionMs(media.endMs);
              setIsPlaying(false);
            } else {
              setPositionMs(curMs);
            }
          }}
          onEnded={() => setIsPlaying(false)}
          onError={() => setIsPlaying(false)}
        >
          <track kind="captions" />
        </video>
      ) : null}

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          isIconOnly
          variant="primary"
          isDisabled={
            isDisabled || (media.kind === "video-segment" && !videoUrl)
          }
          aria-label={isPlaying ? "توقف پخش" : "پخش رسانه"}
          onPress={handleTogglePlay}
          className="min-h-11 min-w-11 shrink-0 rounded-xl"
          data-no-drag
        >
          {isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
        </Button>

        {media.kind === "video-segment" && (
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            isDisabled={isDisabled || !videoUrl}
            aria-label="تکرار بازه"
            onPress={handleRepeatSegment}
            className="min-h-11 min-w-11 shrink-0 rounded-xl"
            data-no-drag
          >
            <RotateCcw className="size-4" />
          </Button>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
            <span className="flex items-center gap-1 font-medium text-foreground">
              <Volume2 className="size-3.5 shrink-0 text-accent" />
              <span>
                {media.kind === "audio" ? "صوت" : "بخش ویدئو"}
              </span>
            </span>
            <span className="font-tabular">
              {media.kind === "video-segment"
                ? `${formatTime(elapsedMs)} / ${formatTime(durationMs)}`
                : durationMs > 0
                  ? `${formatTime(elapsedMs)} / ${formatTime(durationMs)}`
                  : formatTime(elapsedMs)}
            </span>
          </div>
          <ProgressBar
            aria-label="پیشرفت پخش رسانه سؤال"
            value={progressValue}
            size="sm"
            className="w-full"
          >
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        </div>

        <Button
          size="sm"
          variant="secondary"
          isDisabled={isDisabled}
          aria-label={`سرعت پخش ${playbackRate} برابر`}
          onPress={() => setPlaybackRate((prev) => (prev === 1 ? 0.75 : 1))}
          className="font-tabular min-h-11 min-w-12 shrink-0 rounded-xl px-2.5 text-xs font-semibold"
          data-no-drag
        >
          {playbackRate === 1 ? "1x" : "0.75x"}
        </Button>
      </div>
    </div>
  );
}
