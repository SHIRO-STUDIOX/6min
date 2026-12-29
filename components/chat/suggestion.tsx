"use client";

/**
 * Adapted equivalent of AI Elements `suggestion` pattern (MIT).
 * Quick-reply chip row built on HeroUI v3 Button with 44px touch targets
 * and safe wrapping / contained horizontal scroll.
 */

import type { ComponentPropsWithRef, ReactNode } from "react";
import type { ChatSuggestionItem, ChatTextDir } from "./chat-types";

import { Button } from "@heroui/react";

import { cn } from "./cn";

export interface SuggestionsProps extends ComponentPropsWithRef<"div"> {
  children: ReactNode;
  layout?: "wrap" | "scroll";
  label?: string;
}

export function Suggestions({
  children,
  layout = "wrap",
  label = "پیشنهادهای سریع",
  className,
  ...props
}: SuggestionsProps) {
  return (
    <div
      aria-label={label}
      className={cn(
        "flex w-full min-w-0 items-center gap-2",
        layout === "wrap"
          ? "flex-wrap"
          : "overflow-x-auto overflow-y-hidden pb-1 [scrollbar-width:none]",
        className,
      )}
      data-chat-suggestions={layout}
      data-no-drag=""
      role="group"
      {...props}
    >
      {children}
    </div>
  );
}

export interface SuggestionProps {
  suggestion: ChatSuggestionItem;
  onSelect: (suggestion: ChatSuggestionItem) => void;
  isDisabled?: boolean;
  className?: string;
  dir?: ChatTextDir;
}

export function Suggestion({
  suggestion,
  onSelect,
  isDisabled = false,
  className,
  dir,
}: SuggestionProps) {
  const effectiveDir = dir ?? suggestion.dir;
  const isLtr = effectiveDir === "ltr";

  return (
    <Button
      className={cn(
        "min-h-[44px] shrink-0 rounded-full border border-separator/80 bg-surface px-3.5 text-xs font-medium text-foreground shadow-none hover:border-accent/60 hover:bg-surface-secondary",
        className,
      )}
      data-chat-suggestion={suggestion.id}
      data-no-drag=""
      dir={effectiveDir}
      isDisabled={isDisabled}
      lang={suggestion.lang}
      size="sm"
      style={isLtr ? { fontFeatureSettings: "normal" } : undefined}
      variant="secondary"
      onPress={() => onSelect(suggestion)}
    >
      {suggestion.label}
    </Button>
  );
}
