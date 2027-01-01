"use client";

import { useEffect, useRef, useState } from "react";
import { Card, Chip, CloseButton, Modal } from "@heroui/react";
import { VideoOff } from "lucide-react";

import { formatMs } from "./lofi-real-types";

export interface LofiVideoOverlayProps {
  open: boolean;
  videoUrl: string;
  captionsUrl?: string;
  durationMs: number;
  startMs: number;
  titleFa: string;
  mobileFrame: boolean;
  onClose: () => void;
}

/**
 * Isolated reinforcement video overlay built on HeroUI v3 Modal (provides
 * accessible focus trap, Escape dismissal, and scroll locking).
 *
 * CRITICAL: Never sends requests to /api/v1/video/watch-sessions and never
 * touches the main lesson video's playback position or watch credit state.
 */
export function LofiVideoOverlay({
  open,
  videoUrl,
  captionsUrl,
  durationMs,
  startMs,
  titleFa,
  mobileFrame,
  onClose,
}: LofiVideoOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [open, videoUrl, startMs]);

  useEffect(() => {
    if (!open || failed) return;
    const el = videoRef.current;

    if (!el) return;
    const seekSec = Math.min(
      Math.max(0, durationMs / 1000),
      Math.max(0, startMs / 1000),
    );
    const applySeek = () => {
      try {
        el.currentTime = seekSec;
        void el.play().catch(() => {
          // Autoplay may be blocked; video stays positioned at reviewTimestampMs.
        });
      } catch {
        // Ignore seek errors on unloaded media.
      }
    };

    if (el.readyState >= 1) {
      applySeek();
    } else {
      el.addEventListener("loadedmetadata", applySeek, { once: true });

      return () => el.removeEventListener("loadedmetadata", applySeek);
    }
  }, [open, failed, startMs, durationMs]);

  return (
    <Modal isOpen={open} onOpenChange={(next) => !next && onClose()}>
      <Modal.Backdrop className="bg-background/60 backdrop-blur-md">
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="توضیح مدرس در ویدیو"
            className="w-full border-0 bg-transparent p-0 shadow-none"
            data-lofi-review-overlay
            data-no-drag
            dir="rtl"
            style={{
              maxWidth: mobileFrame
                ? "366px"
                : "min(520px, calc(100vw - 32px))",
            }}
          >
            <Modal.Body className="flex flex-col gap-2 p-0">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <Chip
                    className="ios-squircle-bubble-sm bg-surface text-xs font-semibold text-foreground shadow-none"
                    color="default"
                    size="lg"
                    variant="secondary"
                  >
                    <Chip.Label className="truncate">{titleFa}</Chip.Label>
                  </Chip>
                  <Chip
                    className="font-tabular shadow-none"
                    color="accent"
                    size="lg"
                    variant="primary"
                  >
                    <Chip.Label dir="ltr">{formatMs(startMs)}</Chip.Label>
                  </Chip>
                </div>
                <CloseButton
                  aria-label="بستن"
                  className="size-11 min-h-11 min-w-11 shrink-0 bg-surface shadow-none"
                  data-no-drag
                  slot="close"
                  onPress={onClose}
                />
              </div>

              <Card
                className="ios-squircle-card overflow-hidden border-0 bg-surface p-2.5 shadow-none"
                variant="default"
              >
                <Card.Content className="p-0">
                  {failed ? (
                    <div className="ios-squircle-surface flex aspect-video w-full flex-col items-center justify-center gap-2 bg-surface-secondary px-4 text-center text-muted">
                      <VideoOff aria-hidden="true" className="size-6" />
                      <p className="text-xs leading-relaxed">
                        فایل ویدیویی محلی در دسترس نیست؛ بازهٔ مرجع روی{" "}
                        <span className="font-tabular font-semibold" dir="ltr">
                          {formatMs(startMs)}
                        </span>{" "}
                        تنظیم شده است.
                      </p>
                    </div>
                  ) : (
                    <video
                      ref={videoRef}
                      controls
                      playsInline
                      className="ios-squircle-surface aspect-video w-full bg-surface-secondary object-contain"
                      preload="metadata"
                      src={videoUrl}
                      onError={() => setFailed(true)}
                    >
                      <track
                        default
                        kind="captions"
                        label="زیرنویس"
                        src={captionsUrl || undefined}
                        srcLang="de"
                      />
                    </video>
                  )}
                </Card.Content>
              </Card>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
