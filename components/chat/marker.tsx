"use client";

/**
 * Adapted equivalent of the shadcn/ui Chat `marker` pattern (MIT).
 * Renders a labeled horizontal divider/event marker inside a conversation flow.
 */

import type { ComponentPropsWithRef, ReactNode } from "react";

import { cn } from "./cn";

export interface MarkerProps extends ComponentPropsWithRef<"div"> {
  label: string;
  icon?: ReactNode;
  counter?: string | number;
}

export function Marker({
  label,
  icon,
  counter,
  className,
  ...props
}: MarkerProps) {
  return (
    <div
      className={cn(
        "my-1 flex w-full min-w-0 items-center gap-2.5 px-1 text-muted",
        className,
      )}
      data-chat-marker=""
      role="separator"
      {...props}
    >
      <span aria-hidden="true" className="h-px flex-1 bg-separator/70" />
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-separator/70 bg-surface-secondary/80 px-3 py-1 text-[11px] font-medium text-muted">
        {icon && (
          <span aria-hidden="true" className="flex shrink-0 items-center">
            {icon}
          </span>
        )}
        <span>{label}</span>
        {counter !== undefined && (
          <span className="font-tabular text-foreground/80">{counter}</span>
        )}
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-separator/70" />
    </div>
  );
}
