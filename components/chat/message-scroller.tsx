"use client";

/**
 * Adapted equivalent of the shadcn/ui Chat `message-scroller` pattern (MIT).
 * Built with React Aria/HeroUI v3 compatibility, smart stick-to-bottom behavior,
 * theme-aware scroll-fade masks, and `touch-action: pan-y` rail isolation.
 */

import "./chat-utilities.css";

import { Button, ScrollShadow } from "@heroui/react";
import { ArrowDown } from "lucide-react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { cn } from "./cn";

export interface MessageScrollerProps extends ComponentPropsWithRef<"div"> {
  children: ReactNode;
  /** Keep scrolling to the newest item when user is near the bottom. */
  stickToBottom?: boolean;
  /** Pixel distance from bottom considered "at the bottom". */
  bottomThreshold?: number;
  /** Show soft top/bottom fade mask. */
  scrollFade?: boolean;
  /** Optionally wrap scroll viewport with HeroUI v3 ScrollShadow. */
  useScrollShadow?: boolean;
  /** Optional dependency trigger (e.g. message count or streaming text length). */
  scrollDependency?: string | number;
  /** Persian/localized label for jump-to-latest button. */
  jumpToLatestLabel?: string;
  /** Extra classes for the inner scrollable viewport. */
  viewportClassName?: string;
  /** Extra classes for the content stack inside the viewport. */
  contentClassName?: string;
}

export function MessageScroller({
  children,
  className,
  stickToBottom = true,
  bottomThreshold = 96,
  scrollFade = true,
  useScrollShadow = false,
  scrollDependency,
  jumpToLatestLabel = "رفتن به آخرین پیام",
  viewportClassName,
  contentClassName,
  ...props
}: MessageScrollerProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const [showJumpButton, setShowJumpButton] = useState(false);

  const checkPosition = useCallback(() => {
    const el = viewportRef.current;

    if (!el) return;

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom <= bottomThreshold;

    isNearBottomRef.current = nearBottom;
    setShowJumpButton(!nearBottom && el.scrollHeight > el.clientHeight + 24);
  }, [bottomThreshold]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = viewportRef.current;

    if (!el) return;

    if (typeof el.scrollTo === "function") {
      el.scrollTo({ behavior, top: el.scrollHeight });
    } else {
      el.scrollTop = el.scrollHeight;
    }

    isNearBottomRef.current = true;
    setShowJumpButton(false);
  }, []);

  useEffect(() => {
    if (!stickToBottom || !isNearBottomRef.current) {
      checkPosition();

      return;
    }

    const el = viewportRef.current;

    if (!el) return;

    if (typeof el.scrollTo === "function") {
      el.scrollTo({ behavior: "auto", top: el.scrollHeight });
    } else {
      el.scrollTop = el.scrollHeight;
    }

    setShowJumpButton(false);
  }, [scrollDependency, stickToBottom, checkPosition]);

  const innerContent = (
    <div
      ref={viewportRef}
      aria-live="polite"
      aria-relevant="additions"
      className={cn(
        "chat-scroll-viewport h-full w-full overflow-y-auto overflow-x-hidden px-3 py-4 sm:px-4",
        scrollFade && !useScrollShadow && "chat-scroll-fade",
        viewportClassName,
      )}
      data-chat-scroller="viewport"
      role="log"
      onScroll={checkPosition}
    >
      <div className={cn("flex flex-col gap-3", contentClassName)}>
        {children}
      </div>
    </div>
  );

  return (
    <div
      className={cn("relative flex min-h-0 flex-1 flex-col", className)}
      data-chat-scroller="root"
      {...props}
    >
      {useScrollShadow ? (
        <ScrollShadow
          className="h-full min-h-0 flex-1"
          isEnabled={scrollFade}
          orientation="vertical"
          size={32}
        >
          {innerContent}
        </ScrollShadow>
      ) : (
        innerContent
      )}

      {showJumpButton && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3"
          data-no-drag=""
        >
          <Button
            className="pointer-events-auto min-h-11 gap-1.5 rounded-full border border-separator bg-surface px-4 text-xs font-semibold text-foreground shadow-sm"
            data-no-drag=""
            size="sm"
            variant="secondary"
            onPress={() => scrollToBottom("smooth")}
          >
            <ArrowDown aria-hidden="true" className="size-3.5" />
            <span>{jumpToLatestLabel}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
