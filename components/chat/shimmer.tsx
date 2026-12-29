"use client";

/**
 * Adapted equivalent of AI Elements `shimmer` pattern (MIT).
 * Subtle animated thinking/typing text strictly respecting prefers-reduced-motion.
 */

import "./chat-utilities.css";

import type { ComponentPropsWithRef, ReactNode } from "react";

import { cn } from "./cn";

export interface ShimmerProps extends ComponentPropsWithRef<"span"> {
  children: ReactNode;
}

export function Shimmer({ className, children, ...props }: ShimmerProps) {
  return (
    <span
      className={cn("chat-shimmer-text inline-block font-medium", className)}
      data-chat-shimmer=""
      {...props}
    >
      {children}
    </span>
  );
}

export interface ChatThinkingProps extends ComponentPropsWithRef<"div"> {
  label?: string;
}

export function ChatThinking({
  label = "لوپی در حال نوشتن...",
  className,
  ...props
}: ChatThinkingProps) {
  return (
    <div
      aria-live="polite"
      className={cn(
        "inline-flex min-h-8 items-center gap-2 rounded-2xl border border-separator/60 bg-surface-secondary/60 px-3 py-1.5 text-xs text-muted",
        className,
      )}
      data-chat-thinking=""
      role="status"
      {...props}
    >
      <span aria-hidden="true" className="flex items-center gap-1">
        <span className="size-1.5 rounded-full bg-accent/80 motion-safe:animate-pulse" />
        <span
          className="size-1.5 rounded-full bg-accent/60 motion-safe:animate-pulse"
          style={{ animationDelay: "150ms" }}
        />
        <span
          className="size-1.5 rounded-full bg-accent/40 motion-safe:animate-pulse"
          style={{ animationDelay: "300ms" }}
        />
      </span>
      <Shimmer>{label}</Shimmer>
    </div>
  );
}
