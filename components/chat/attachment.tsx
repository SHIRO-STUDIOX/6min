"use client";

/**
 * Adapted equivalent of the shadcn/ui Chat `attachment` pattern (MIT).
 * Supports audio, video-segment, image, and file chips with safe URL validation
 * and HeroUI v3 Button actions.
 */

import type { ComponentPropsWithRef, ReactNode } from "react";
import type { ChatAttachmentItem, ChatAttachmentKind } from "./chat-types";

import { Button } from "@heroui/react";
import {
  FileText,
  Film,
  Image as ImageIcon,
  Play,
  Volume2,
  X,
} from "lucide-react";

import { cn } from "./cn";

const UNSAFE_PROTOCOL_RE = /^\s*(javascript|vbscript|data):/i;

export function sanitizeAttachmentUrl(url?: string): string | undefined {
  if (!url) return undefined;

  const trimmed = url.trim();

  if (!trimmed || UNSAFE_PROTOCOL_RE.test(trimmed)) return undefined;

  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }

  return undefined;
}

export function formatDurationSeconds(seconds?: number): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return null;
  }

  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;

  return `${mins}:${String(secs).padStart(2, "0")}`;
}

const KIND_ICON: Record<ChatAttachmentKind, typeof FileText> = {
  audio: Volume2,
  "video-segment": Film,
  image: ImageIcon,
  file: FileText,
};

export interface AttachmentProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children"
> {
  item: ChatAttachmentItem;
  onPreview?: (item: ChatAttachmentItem, safeUrl?: string) => void;
  onRemove?: (item: ChatAttachmentItem) => void;
}

export function Attachment({
  item,
  onPreview,
  onRemove,
  className,
  ...props
}: AttachmentProps) {
  const Icon = KIND_ICON[item.kind];
  const safeUrl = sanitizeAttachmentUrl(item.url);
  const durationLabel = formatDurationSeconds(item.durationSec);
  const rangeLabel =
    item.kind === "video-segment" &&
    typeof item.startSec === "number" &&
    typeof item.endSec === "number"
      ? `${formatDurationSeconds(item.startSec)} – ${formatDurationSeconds(item.endSec)}`
      : null;
  const metaText =
    rangeLabel ?? durationLabel ?? item.sizeLabel ?? item.subtitle;

  return (
    <div
      className={cn(
        "flex max-w-full min-w-0 items-center gap-2 rounded-2xl border border-separator/70 bg-surface-secondary/70 p-2 text-start",
        className,
      )}
      data-chat-attachment={item.kind}
      data-no-drag=""
      {...props}
    >
      <div
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-separator/60 bg-surface text-accent"
      >
        {item.kind === "audio" ? (
          <Play className="size-4" />
        ) : (
          <Icon className="size-4" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-xs font-semibold text-foreground">
          {item.title}
        </span>
        {metaText && (
          <span
            className="truncate text-[11px] text-muted font-tabular"
            dir={rangeLabel || durationLabel ? "ltr" : undefined}
          >
            {metaText}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1" data-no-drag="">
        {onPreview && (
          <Button
            aria-label={`مشاهده ${item.title}`}
            className="min-h-11 min-w-11 rounded-xl px-2.5 text-xs font-medium text-foreground"
            data-no-drag=""
            isDisabled={Boolean(item.url) && !safeUrl}
            size="sm"
            variant="ghost"
            onPress={() => onPreview(item, safeUrl)}
          >
            {item.kind === "audio" || item.kind === "video-segment"
              ? "پخش"
              : "باز"}
          </Button>
        )}

        {onRemove && (
          <Button
            isIconOnly
            aria-label={`حذف ${item.title}`}
            className="min-h-11 min-w-11 rounded-xl text-muted hover:text-danger"
            data-no-drag=""
            size="sm"
            variant="ghost"
            onPress={() => onRemove(item)}
          >
            <X aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

export interface AttachmentListProps extends ComponentPropsWithRef<"div"> {
  children: ReactNode;
}

export function AttachmentList({
  className,
  children,
  ...props
}: AttachmentListProps) {
  return (
    <div
      className={cn("flex w-full min-w-0 flex-col gap-2", className)}
      data-chat-attachment-list=""
      {...props}
    >
      {children}
    </div>
  );
}
