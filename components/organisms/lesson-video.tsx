"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { BaseCard } from "@/components/molecules/base-card";
import { scopedApi } from "@/lib/client/api";
import { errorMessage } from "@/lib/client/messages";
import { unionRanges, type WatchRange } from "@/lib/domain/learning/watch-ranges";

type Session = {
  watchSessionId: string;
  positionMs: number;
  coverage: number;
  credited: boolean;
};
type Update = {
  sequence: number;
  playedIntervals: { fromMs: number; toMs: number }[];
  lastPositionMs: number;
};
export type LessonVideoProps = {
  lessonId: string;
  revisionId: string;
  assetId: string;
  src: string;
  captionsUrl: string;
  durationMs: number;
  persist?: boolean;
  subjectScope?: string;
  onCredit?: () => void;
  onInteract?: () => void;
  demoOnly?: boolean;
  onNext?: () => void;
  cardLabel?: string;
  className?: string;
};

export function LessonVideo(props: LessonVideoProps) {
  return (
    <LessonVideoRuntime
      key={`${props.lessonId}:${props.revisionId}`}
      {...props}
    />
  );
}

function LessonVideoRuntime({
  lessonId,
  revisionId,
  assetId,
  durationMs,
  persist = false,
  onCredit,
  subjectScope,
  onNext,
  cardLabel = "کارت ۱: ویدیوی آموزشی",
  className,
}: LessonVideoProps) {
  const api = scopedApi(subjectScope);
  const pending = useRef<WatchRange[]>([]);
  const queued = useRef<Update | null>(null);
  const sending = useRef(false);
  const sequence = useRef(0);
  const session = useRef<Session | null>(null);
  const notified = useRef(false);
  const notify = useRef(onCredit);
  notify.current = onCredit;
  const [coverage, setCoverage] = useState(0);
  const [credited, setCredited] = useState(false);
  const [ready, setReady] = useState(!persist);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!persist) return;
    let cancelled = false;
    void (async () => {
      try {
        await api("/guest/bootstrap", "POST");
        const created = await api<Session>("/video/watch-sessions", "POST", {
          lessonId,
          revisionId,
          videoAssetId: assetId,
        });
        if (cancelled) return;
        session.current = created;
        notified.current = created.credited;
        setCoverage(created.coverage);
        setCredited(created.credited);
        setReady(true);
        setError("");
      } catch (error) {
        if (!cancelled)
          setError(
            error instanceof Error ? error.message : "VIDEO_UNAVAILABLE",
          );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lessonId, revisionId, assetId, persist, attempt]);

  const sync = useCallback(
    async (force = false): Promise<void> => {
      if (!persist || !session.current || sending.current) return;
      if (!queued.current && pending.current.length === 0 && !force) return;
      sending.current = true;
      if (!queued.current) {
        queued.current = {
          sequence: sequence.current + 1,
          playedIntervals: unionRanges(pending.current, durationMs).map(
            ([fromMs, toMs]) => ({ fromMs, toMs }),
          ),
          lastPositionMs: 0,
        };
        pending.current = [];
      }
      let succeeded = false;
      try {
        const result = await api<{
          coverage: number;
          credited: boolean;
          sequence: number;
        }>(
          `/video/watch-sessions/${session.current.watchSessionId}`,
          "PATCH",
          queued.current,
        );
        succeeded = true;
        sequence.current = result.sequence;
        queued.current = null;
        setCoverage(result.coverage);
        setCredited(result.credited);
        setError("");
        if (result.credited && !notified.current) {
          notified.current = true;
          notify.current?.();
        }
      } catch (error) {
        setError(error instanceof Error ? error.message : "SYNC_FAILED");
      } finally {
        sending.current = false;
        if (succeeded && pending.current.length > 0)
          queueMicrotask(() => {
            void sync();
          });
      }
    },
    [persist, durationMs],
  );

  return (
    <BaseCard
      cardLabel={cardLabel}
      title="ویدیوی درس"
      description="پیشرفت مشاهده از پخش واقعی ثبت می‌شود."
      progressPercentage={coverage * 100}
      progressLabel="میزان مشاهده:"
      progressBarAriaLabel="میزان پیشرفت مشاهده ویدیو"
      isCompleted={credited}
      completedStatusText="مشاهده تأیید شد"
      onNext={onNext}
      className={className}
      scrollContent
      hideHeader
      compactPadding
      footerStart={
        <div className="flex min-w-0 flex-col items-start gap-1 text-[11px]">
          <p role="status" data-testid="video-status">
            {!persist
              ? "پیش‌نمایش محلی؛ بدون ثبت امتیاز"
              : credited
                ? "مشاهده تأیید شد"
                : ready
                  ? "ثبت مشاهده فعال است"
                  : "در حال اتصال…"}{" "}
            — {Math.floor(coverage * 100)}٪
          </p>
          {error && (
            <>
              <p role="alert">
                {errorMessage(error)} — پیشرفت جدید هنوز تأیید نشده است.
              </p>
              <Button
                size="sm"
                variant="ghost"
                onPress={() => {
                  if (session.current) void sync();
                  else setAttempt((value) => value + 1);
                }}
              >
                تلاش دوباره
              </Button>
            </>
          )}
        </div>
      }
    >
      <div
        data-player
        className="relative w-full aspect-video rounded-2xl overflow-hidden border border-separator bg-surface-secondary/60 isolate"
      />
    </BaseCard>
  );
}
