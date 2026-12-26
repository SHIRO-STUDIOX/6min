"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  LayoutGroup,
  LazyMotion,
  MotionConfig,
  domMax,
  m,
  type Transition,
} from "motion/react";

/**
 * Reusable spring & transition presets for the SHISH morph animation system.
 * Tuned for GPU-composited layout morphing at 60/120fps.
 */
export const MORPH_SPRINGS = {
  /** Primary pill-to-card morph spring: smooth, organic settle without jitter. */
  fluid: {
    type: "spring",
    stiffness: 350,
    damping: 31,
    mass: 0.85,
  } satisfies Transition,
  /** Close/collapse spring: slightly tighter return into the trigger button. */
  collapse: {
    type: "spring",
    stiffness: 420,
    damping: 35,
    mass: 0.8,
  } satisfies Transition,
  /** Snappy micro-spring for badges, day circles, and icon handoffs. */
  snappy: {
    type: "spring",
    stiffness: 460,
    damping: 34,
    mass: 0.7,
  } satisfies Transition,
} as const;

export const MORPH_TRANSITIONS = {
  container: MORPH_SPRINGS.fluid,
  collapse: MORPH_SPRINGS.collapse,
  contentEnter: {
    duration: 0.2,
    delay: 0.05,
    ease: [0.22, 1, 0.36, 1],
  } satisfies Transition,
  contentExit: {
    duration: 0.1,
    ease: [0.4, 0, 1, 1],
  } satisfies Transition,
  staggerStep: 0.028,
} as const;

export const MotionProvidedContext = createContext(false);

/**
 * Local Motion boundary so morph components also work cleanly inside isolated
 * tests or Sandbox stories without needing root Providers, while avoiding
 * nested LazyMotion providers under app root.
 */
export function MorphBoundary({ children }: { children: ReactNode }) {
  const hasMotion = useContext(MotionProvidedContext);
  if (hasMotion) return <>{children}</>;
  return (
    <LazyMotion features={domMax}>
      <MotionConfig reducedMotion="user">
        <MotionProvidedContext.Provider value={true}>
          {children}
        </MotionProvidedContext.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

export interface MorphPopoverProps {
  morphId?: string;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  cardWidth?: number;
  triggerRadius?: number;
  cardRadius?: number;
  spring?: Transition;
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
 * Reusable in-place shared-element Morph container.
 * Uses motion's LayoutGroup + layoutId to morph directly from the compact trigger
 * button's exact coordinates into a shadowless card and smoothly back into the button.
 */
export function MorphPopover({
  morphId,
  isOpen: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  cardWidth = 332,
  triggerRadius = 999,
  cardRadius = 22,
  spring = MORPH_SPRINGS.fluid,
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
        // Restore keyboard focus to the trigger button when closing.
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
      <m.div
        ref={cardRef}
        layoutId={id}
        transition={spring}
        role="dialog"
        aria-label={dialogAriaLabel}
        data-morph-card={id}
        className={`morph-card-surface bg-surface-secondary/90 backdrop-blur-xl border border-border overflow-hidden shadow-none ${cardClassName}`}
        style={{ borderRadius: cardRadius }}
      >
        <m.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={MORPH_TRANSITIONS.contentEnter}
        >
          {typeof children === "function"
            ? children({ close, iconLayoutId })
            : children}
        </m.div>
      </m.div>
    </div>
  ) : null;

  return (
    <MorphBoundary>
      <LayoutGroup id={id}>
        <div ref={triggerSlotRef} className="relative inline-flex">
          {!isOpen && (
            <m.div
              layoutId={id}
              transition={MORPH_SPRINGS.collapse}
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
        </div>

        {mounted && typeof document !== "undefined"
          ? createPortal(expandedCard, document.body)
          : expandedCard}
      </LayoutGroup>
    </MorphBoundary>
  );
}

/**
 * Reusable in-flow shared-element morph container for non-portal UI surfaces
 * (e.g. expandable cards, segmented pills, bottom dock indicators).
 */
export function MorphSurface({
  layoutId,
  className = "",
  borderRadius,
  transition = MORPH_SPRINGS.fluid,
  children,
}: {
  layoutId: string;
  className?: string;
  borderRadius?: number;
  transition?: Transition;
  children: ReactNode;
}) {
  return (
    <m.div
      layout
      layoutId={layoutId}
      transition={transition}
      className={className}
      style={borderRadius !== undefined ? { borderRadius } : undefined}
    >
      {children}
    </m.div>
  );
}
