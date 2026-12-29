"use client";

/**
 * Adapted equivalent of the shadcn/ui Chat `bubble` pattern (MIT).
 * Uses only semantic OKLCH tokens from HeroUI v3 and natural height (no inner scroll trap).
 */

import type { ComponentPropsWithRef, ReactNode } from "react";
import type { ChatAlign } from "./chat-types";

import { cn } from "./cn";

export type BubbleVariant = "default" | "user" | "subtle" | "outline" | "ghost";

export interface BubbleProps extends ComponentPropsWithRef<"div"> {
  variant?: BubbleVariant;
  align?: ChatAlign;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BubbleVariant, string> = {
  default: "border border-separator/70 bg-surface text-foreground",
  user: "border border-transparent bg-accent text-accent-foreground",
  subtle: "border border-separator/50 bg-surface-secondary text-foreground",
  outline: "border border-separator bg-transparent text-foreground",
  ghost: "border border-transparent bg-transparent px-1 py-0.5 text-foreground",
};

export function Bubble({
  variant = "default",
  align = "start",
  className,
  children,
  ...props
}: BubbleProps) {
  const cornerClass =
    variant === "ghost"
      ? "rounded-xl"
      : align === "start"
        ? "rounded-2xl rounded-es-md"
        : "rounded-2xl rounded-ee-md";

  return (
    <div
      className={cn(
        "inline-block w-fit max-w-full min-w-0 break-words px-3.5 py-2.5 text-sm leading-relaxed",
        cornerClass,
        VARIANT_CLASSES[variant],
        className,
      )}
      data-chat-align={align}
      data-chat-bubble={variant}
      {...props}
    >
      {children}
    </div>
  );
}
