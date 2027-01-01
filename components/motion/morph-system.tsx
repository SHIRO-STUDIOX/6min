"use client";

import React, {
  createContext,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/**
 * Native CSS easing & stagger presets replacing the runtime motion library.
 */
export const MORPH_SPRINGS = {
  fluid: { easing: "cubic-bezier(0.22, 1, 0.36, 1)", duration: 240 },
  collapse: { easing: "cubic-bezier(0.22, 1, 0.36, 1)", duration: 180 },
  snappy: { easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", duration: 260 },
} as const;

export const MORPH_TRANSITIONS = {
  container: MORPH_SPRINGS.fluid,
  collapse: MORPH_SPRINGS.collapse,
  staggerStep: 0.028,
} as const;

export const MotionProvidedContext = createContext(true);

export function MorphBoundary({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export interface MorphPopoverProps {
  morphId?: string;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  cardWidth?: number;
  triggerRadius?: number;
  cardRadius?: number;
  cardClassName?: string;
  dialogAriaLabel?: string;
  renderTrigger: (state: {
    isOpen: boolean;
    open: () => void;
    toggle: () => void;
    iconLayoutId: string;
  }) => ReactNode;
  children:
    | ReactNode
    | ((helpers: { close: () => void; iconLayoutId: string }) => ReactNode);
}

/**
 * Lightweight zero-dependency MorphPopover using native CSS keyframes and
 * fixed anchor positioning with outside-click and Escape handling.
 */
export function MorphPopover({
  morphId,
  isOpen: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  cardWidth = 332,
  triggerRadius = 999,
  cardRadius = 22,
  cardClassName = "",
  dialogAriaLabel,
  renderTrigger,
  children,
}: MorphPopoverProps) {
  const generatedId = useId();
  const id = morphId ?? `morph-${generatedId}`;
  const iconLayoutId = `${id}-icon`;

  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = controlledOpen ?? uncontrolledOpen;

  const triggerSlotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const computeAnchor = useCallback(() => {
    const slot = triggerSlotRef.current;
    if (!slot || typeof window === "undefined") return { top: 12, left: 12 };
    const rect = slot.getBoundingClientRect();
    const responsiveCardWidth =
      window.innerWidth < 640 ? Math.min(cardWidth, 292) : cardWidth;
    const effectiveWidth = Math.min(responsiveCardWidth, window.innerWidth - 24);
    const left = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - effectiveWidth - 12),
    );
    const top = Math.max(12, Math.min(rect.top, window.innerHeight - 200));
    return { top, left };
  }, [cardWidth]);

  const setOpenState = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setAnchor(computeAnchor());
      } else {
        requestAnimationFrame(() => {
          const btn = triggerSlotRef.current?.querySelector("button");
          btn?.focus({ preventScroll: true });
        });
      }
      if (controlledOpen === undefined) setUncontrolledOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [computeAnchor, controlledOpen, onOpenChange],
  );

  const open = useCallback(() => setOpenState(true), [setOpenState]);
  const close = useCallback(() => setOpenState(false), [setOpenState]);
  const toggle = useCallback(
    () => setOpenState(!isOpen),
    [isOpen, setOpenState],
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      if (triggerSlotRef.current?.contains(target)) return;
      close();
    };

    const handleResize = () => {
      setAnchor(computeAnchor());
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [close, computeAnchor, isOpen]);

  const triggerNode = renderTrigger({
    isOpen,
    open,
    toggle,
    iconLayoutId,
  });

  const expandedCard = isOpen ? (
    <div
      style={{
        position: "fixed",
        top: anchor?.top ?? 12,
        left: anchor?.left ?? 12,
        zIndex: 50,
        maxWidth: "calc(100vw - 24px)",
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-label={dialogAriaLabel}
        data-morph-card={id}
        className={`shish-morph-enter morph-card-surface bg-surface-secondary/90 backdrop-blur-xl border border-border overflow-hidden shadow-none ${cardClassName}`}
        style={{ borderRadius: cardRadius }}
      >
        {typeof children === "function"
          ? children({ close, iconLayoutId })
          : children}
      </div>
    </div>
  ) : null;

  return (
    <div ref={triggerSlotRef} className="relative inline-flex">
      {!isOpen && (
        <div
          className="absolute inset-0 pointer-events-none bg-surface-secondary"
          style={{ borderRadius: triggerRadius }}
          aria-hidden="true"
        />
      )}
      <div
        className={`relative z-10 inline-flex transition-opacity duration-100 ${
          isOpen ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {triggerNode}
      </div>

      {mounted && typeof document !== "undefined"
        ? createPortal(expandedCard, document.body)
        : expandedCard}
    </div>
  );
}

export function MorphSurface({
  className = "",
  borderRadius,
  children,
}: {
  layoutId?: string;
  className?: string;
  borderRadius?: number;
  children: ReactNode;
}) {
  return (
    <div
      className={className}
      style={borderRadius !== undefined ? { borderRadius } : undefined}
    >
      {children}
    </div>
  );
}
