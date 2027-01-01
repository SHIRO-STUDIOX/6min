"use client";

import { useEffect, useState } from "react";

import { Shimmer } from "@/components/chat/shimmer";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    setReduced(media.matches);
    const handler = (event: MediaQueryListEvent) => setReduced(event.matches);

    media.addEventListener?.("change", handler);

    return () => media.removeEventListener?.("change", handler);
  }, []);

  return reduced;
}

export interface LoopyTypingBubbleProps {
  label?: string;
  avatarSize?: number;
  className?: string;
}

/**
 * Flat iOS-squircle typing/thinking bubble for Loopy reusing the repository's
 * Shimmer primitive and soft waving dots. Respects prefers-reduced-motion by
 * rendering calm static text with zero bouncing motion.
 */
export function LoopyTypingBubble({
  label = "کلوخ در حال نوشتن…",
  className = "",
}: LoopyTypingBubbleProps) {
  const prefersReduced = usePrefersReducedMotion();

  return (
    <div
      aria-live="polite"
      className={`flex w-full items-end justify-end self-end text-start ${className}`.trim()}
      data-loopy-typing
      dir="rtl"
      role="status"
    >
      <div className="ios-squircle-bubble inline-flex h-auto min-h-11 w-fit max-w-full items-center gap-2 border-0 bg-surface-secondary px-4 py-2 text-sm leading-6 text-muted shadow-none">
        {!prefersReduced && (
          <span aria-hidden="true" className="inline-flex items-center gap-1">
            <span className="size-1.5 animate-pulse rounded-full bg-accent" />
            <span
              className="size-1.5 animate-pulse rounded-full bg-accent/75"
              style={{ animationDelay: "180ms" }}
            />
            <span
              className="size-1.5 animate-pulse rounded-full bg-accent/50"
              style={{ animationDelay: "360ms" }}
            />
          </span>
        )}
        {prefersReduced ? (
          <span className="text-xs font-medium text-muted">{label}</span>
        ) : (
          <Shimmer className="text-xs">{label}</Shimmer>
        )}
      </div>
    </div>
  );
}
