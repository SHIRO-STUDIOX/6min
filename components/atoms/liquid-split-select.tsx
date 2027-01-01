"use client";

import { Button } from "@heroui/react";
import { useTheme } from "next-themes";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

export interface LiquidSplitOption<T extends string = string> {
  id: T;
  label: string;
}

export interface LiquidSplitSelectProps<T extends string = string> {
  options: [LiquidSplitOption<T>, LiquidSplitOption<T>];
  value: T | null;
  placeholder: string;
  ariaLabel: string;
  hasError?: boolean;
  onChange: (next: T) => void;
}

const PILL_HEIGHT = 56; // Matches h-14 on name/age inputs 1:1.
const PILL_RADIUS = PILL_HEIGHT / 2;
const SPLIT_GAP = 22;
const MAX_TILT_DEG = 6; // Subtle opposite tilts when split (+6° right, -6° left).
const PAD_X = 16;
const PAD_Y = 24;

function clamp(n: number, min: number, max: number): number {
  return n < min ? min : n > max ? max : n;
}

/** Exact signed distance from (px, py) to a horizontal stadium/capsule. */
function sdHorizontalCapsule(
  px: number,
  py: number,
  cx: number,
  cy: number,
  halfSpan: number,
  radius: number
): number {
  const dx = Math.abs(px - cx) - halfSpan;
  const ax = dx > 0 ? dx : 0;
  const dy = py - cy;

  return Math.sqrt(ax * ax + dy * dy) - radius;
}

/** Approximate perimeter arc-length along a horizontal capsule for even dashes. */
function capsuleArcLength(
  px: number,
  py: number,
  cx: number,
  cy: number,
  halfSpan: number,
  radius: number
): number {
  const rx = px - cx;
  const ry = py - cy;

  if (rx > halfSpan) {
    return halfSpan + (Math.atan2(ry, rx - halfSpan) + Math.PI * 0.5) * radius;
  }

  if (rx < -halfSpan) {
    return (
      halfSpan * 2 +
      Math.PI * radius +
      halfSpan +
      (Math.atan2(-ry, -(rx + halfSpan)) + Math.PI * 0.5) * radius
    );
  }

  if (ry < 0) return rx + halfSpan;

  return halfSpan * 2 + Math.PI * radius + (halfSpan - rx);
}

/** Polynomial smooth-minimum (organic metaball liquid bridge). */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;

  return Math.min(a, b) - h * h * k * 0.25;
}

function mapRange(
  val: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number {
  const t = clamp((val - inMin) / (inMax - inMin), 0, 1);

  return outMin + (outMax - outMin) * t;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * LiquidSplitSelect — zero-dependency Canvas 2D SDF metaball button matching
 * the exact visual language of the onboarding text inputs (`h-14`, `26/32px`,
 * `0.10` frosted fill, `2px` dashed `0.55` white rim), while staying dead-center
 * when expanded into two separate droplets joined by a liquid neck.
 */
export function LiquidSplitSelect<T extends string = string>({
  options,
  value,
  placeholder,
  ariaLabel,
  hasError = false,
  onChange,
}: LiquidSplitSelectProps<T>) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : false;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const collapsedBtnRef = useRef<HTMLButtonElement | null>(null);
  const rightBtnRef = useRef<HTMLButtonElement | null>(null);
  const leftBtnRef = useRef<HTMLButtonElement | null>(null);
  const measureCollapsedRef = useRef<HTMLSpanElement | null>(null);
  const measureRightRef = useRef<HTMLSpanElement | null>(null);
  const measureLeftRef = useRef<HTMLSpanElement | null>(null);

  const targetRef = useRef(0);
  const springRef = useRef({ p: 0, v: 0 });
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const imageDataRef = useRef<ImageData | null>(null);

  const [dims, setDims] = useState({
    collapsedW: 196,
    rightW: 126,
    leftW: 170,
    gap: SPLIT_GAP,
  });

  const [rightOpt, leftOpt] = options; // RTL: index 0 sits right, index 1 sits left.
  const selectedOpt = value
    ? (options.find((item) => item.id === value) ?? null)
    : null;
  const collapsedLabel = selectedOpt ? selectedOpt.label : placeholder;

  useLayoutEffect(() => {
    const update = () => {
      const cW = Math.ceil(
        measureCollapsedRef.current?.getBoundingClientRect().width ?? 196
      );
      const rW = Math.ceil(
        measureRightRef.current?.getBoundingClientRect().width ?? 126
      );
      const lW = Math.ceil(
        measureLeftRef.current?.getBoundingClientRect().width ?? 170
      );
      const avail =
        rootRef.current?.parentElement?.getBoundingClientRect().width ?? 360;
      const maxGap = Math.max(12, Math.min(SPLIT_GAP, avail - rW - lW - 4));

      setDims((prev) =>
        prev.collapsedW === cW &&
        prev.rightW === rW &&
        prev.leftW === lW &&
        prev.gap === maxGap
          ? prev
          : { collapsedW: cW, rightW: rW, leftW: lW, gap: maxGap }
      );
    };

    update();
    const ro =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);

    if (ro && rootRef.current?.parentElement) {
      ro.observe(rootRef.current.parentElement);
    }

    return () => ro?.disconnect();
  }, [collapsedLabel, rightOpt.label, leftOpt.label]);

  const totalExpandedW = dims.leftW + dims.gap + dims.rightW;
  const stageW = Math.max(dims.collapsedW, totalExpandedW) + PAD_X * 2;
  const stageH = PILL_HEIGHT + PAD_Y * 2;
  const centerX = stageW / 2;
  const centerY = stageH / 2;

  // True symmetric centering: midpoint of [leftOpt, gap, rightOpt] === centerX.
  const targetLeftCx = -totalExpandedW / 2 + dims.leftW / 2;
  const targetRightCx = totalExpandedW / 2 - dims.rightW / 2;

  const renderRef = useRef<(p: number, v: number) => void>(() => {});

  renderRef.current = (p: number, v: number) => {
    const cBtn = collapsedBtnRef.current;
    const rBtn = rightBtnRef.current;
    const lBtn = leftBtnRef.current;

    if (cBtn) {
      const cOp = mapRange(p, 0, 0.22, 1, 0);
      const cSc = mapRange(p, 0, 0.3, 1, 0.92);

      cBtn.style.opacity = `${cOp}`;
      cBtn.style.transform = `scale(${cSc})`;
    }

    const sOp = mapRange(p, 0.22, 0.58, 0, 1);
    const sSc = mapRange(p, 0.2, 0.72, 0.9, 1);
    const rightTiltDeg = MAX_TILT_DEG * p;
    const leftTiltDeg = -MAX_TILT_DEG * p;

    if (rBtn) {
      rBtn.style.opacity = `${sOp}`;
      rBtn.style.transform = `translate3d(${targetRightCx * p}px, 0, 0) rotate(${rightTiltDeg}deg) scale(${sSc})`;
    }

    if (lBtn) {
      lBtn.style.opacity = `${sOp}`;
      lBtn.style.transform = `translate3d(${targetLeftCx * p}px, 0, 0) rotate(${leftTiltDeg}deg) scale(${sSc})`;
    }

    const canvas = canvasRef.current;

    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const wInt = canvas.width;
    const hInt = canvas.height;

    if (
      !imageDataRef.current ||
      imageDataRef.current.width !== wInt ||
      imageDataRef.current.height !== hInt
    ) {
      imageDataRef.current = ctx.createImageData(wInt, hInt);
    }

    const img = imageDataRef.current;
    const data = img.data;

    const velBoost = Math.min(10, Math.abs(v) * 2.4);
    const k = 15 + velBoost;
    const stretch = clamp(1 + Math.abs(v) * 0.018, 1, 1.07);
    const radius = PILL_RADIUS / stretch;

    const lW = Math.max(
      PILL_HEIGHT,
      dims.collapsedW + (dims.leftW - dims.collapsedW) * p
    );
    const rW = Math.max(
      PILL_HEIGHT,
      dims.collapsedW + (dims.rightW - dims.collapsedW) * p
    );
    const lCx = centerX + targetLeftCx * p;
    const rCx = centerX + targetRightCx * p;
    const lHalfSpan = Math.max(0, lW * 0.5 - radius);
    const rHalfSpan = Math.max(0, rW * 0.5 - radius);
    const leftRad = (-leftTiltDeg * Math.PI) / 180;
    const rightRad = (-rightTiltDeg * Math.PI) / 180;
    const cosL = Math.cos(leftRad);
    const sinL = Math.sin(leftRad);
    const cosR = Math.cos(rightRad);
    const sinR = Math.sin(rightRad);

    // Matches `bg-surface border-2 border-dashed border-border` in both light and dark modes
    const fillR = hasError ? 243 : isDark ? 39 : 255;
    const fillG = hasError ? 18 : isDark ? 39 : 255;
    const fillB = hasError ? 96 : isDark ? 42 : 255;
    const fillOpacity = hasError ? 0.14 : 1;
    const rimR = hasError ? 243 : isDark ? 82 : 212;
    const rimG = hasError ? 18 : isDark ? 82 : 212;
    const rimB = hasError ? 96 : isDark ? 91 : 216;
    const rimOpacity = hasError ? 0.92 : 1;
    const rimWidth = 2.0;
    const aa = 1.1;

    let idx = 0;

    for (let y = 0; y < hInt; y++) {
      const py = y + 0.5;
      const dy = py - centerY;

      for (let x = 0; x < wInt; x++) {
        const px = x + 0.5;
        const dxl = px - lCx;
        const dxr = px - rCx;
        const lx = lCx + dxl * cosL - dy * sinL;
        const ly = centerY + dxl * sinL + dy * cosL;
        const rx = rCx + dxr * cosR - dy * sinR;
        const ry = centerY + dxr * sinR + dy * cosR;
        const d1 = sdHorizontalCapsule(lx, ly, lCx, centerY, lHalfSpan, radius);
        const d2 = sdHorizontalCapsule(rx, ry, rCx, centerY, rHalfSpan, radius);
        const d = smin(d1, d2, k);

        if (d > aa + 1) {
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
          data[idx + 3] = 0;
        } else {
          const fillA = clamp(0.5 - d / aa, 0, 1) * fillOpacity;
          const rimDist = Math.abs(d + rimWidth * 0.5) - rimWidth * 0.5;
          let rimA = 0;

          if (rimDist < aa) {
            const arcS =
              d1 <= d2
                ? capsuleArcLength(lx, ly, lCx, centerY, lHalfSpan, radius)
                : capsuleArcLength(rx, ry, rCx, centerY, rHalfSpan, radius);
            const dash = clamp(0.5 + Math.sin(arcS * 0.52) * 3.5, 0, 1);

            rimA = clamp(0.5 - rimDist / aa, 0, 1) * rimOpacity * dash;
          }

          const outA = rimA + fillA * (1 - rimA);

          if (outA > 0) {
            data[idx] = Math.round(
              (rimR * rimA + fillR * fillA * (1 - rimA)) / outA
            );
            data[idx + 1] = Math.round(
              (rimG * rimA + fillG * fillA * (1 - rimA)) / outA
            );
            data[idx + 2] = Math.round(
              (rimB * rimA + fillB * fillA * (1 - rimA)) / outA
            );
          } else {
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
          }
          data[idx + 3] = Math.round(outA * 255);
        }

        idx += 4;
      }
    }

    ctx.putImageData(img, 0, 0);
  };

  useEffect(() => {
    targetRef.current = open ? 1 : 0;

    if (prefersReducedMotion()) {
      springRef.current.p = targetRef.current;
      springRef.current.v = 0;
      renderRef.current(targetRef.current, 0);

      return;
    }

    const stiffness = open ? 235 : 260;
    const damping = open ? 18 : 22;

    const tick = (now: number) => {
      const dt = lastTimeRef.current
        ? Math.min(0.032, (now - lastTimeRef.current) / 1000)
        : 0.016;

      lastTimeRef.current = now;

      const s = springRef.current;
      const force = (targetRef.current - s.p) * stiffness;

      s.v = (s.v + force * dt) * Math.exp(-damping * dt);
      s.p += s.v * dt;

      renderRef.current(s.p, s.v);

      if (
        Math.abs(targetRef.current - s.p) < 0.001 &&
        Math.abs(s.v) < 0.002
      ) {
        s.p = targetRef.current;
        s.v = 0;
        renderRef.current(s.p, 0);
        rafRef.current = null;
        lastTimeRef.current = 0;

        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    if (rafRef.current === null) {
      lastTimeRef.current = 0;
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [open]);

  useLayoutEffect(() => {
    renderRef.current(springRef.current.p, springRef.current.v);
  }, [stageW, stageH, hasError, dims, isDark]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleSelect = (id: T) => {
    onChange(id);
    setOpen(false);
  };

  const handleContainerKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className="relative flex w-full items-center justify-center overflow-visible select-none"
      data-madlibs-picker={ariaLabel}
      data-track-morphed={open ? "true" : "false"}
      role={open ? "group" : undefined}
      aria-label={open ? ariaLabel : undefined}
      onKeyDown={handleContainerKeyDown}
    >
      {/* Hidden natural-width probes matching name/age input font & height */}
      <div
        aria-hidden="true"
        className="pointer-events-none invisible fixed -top-[9999px] left-0 flex flex-nowrap gap-4"
      >
        <span
          ref={measureCollapsedRef}
          className="inline-flex h-14 items-center px-6 text-[32px] leading-none font-bold whitespace-nowrap"
        >
          {collapsedLabel}
        </span>
        <span
          ref={measureRightRef}
          className="inline-flex h-14 items-center px-4 text-[17px] leading-none font-bold whitespace-nowrap sm:px-6 sm:text-[24px]"
        >
          {rightOpt.label}
        </span>
        <span
          ref={measureLeftRef}
          className="inline-flex h-14 items-center px-4 text-[17px] leading-none font-bold whitespace-nowrap sm:px-6 sm:text-[24px]"
        >
          {leftOpt.label}
        </span>
      </div>

      {/* Centered stage: canvas always stays anchored on the exact center line */}
      <div
        className="relative flex w-full items-center justify-center overflow-visible"
        style={{ height: stageH }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
          height={Math.round(stageH)}
          style={{ width: stageW, height: stageH }}
          width={Math.round(stageW)}
        />

        <Button
          ref={collapsedBtnRef}
          aria-expanded={open}
          aria-label={ariaLabel}
          className={`absolute flex h-14 min-h-14 items-center justify-center rounded-full border-0 bg-transparent px-6 text-2xl leading-none font-bold whitespace-nowrap text-foreground shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-3xl ${
            open ? "pointer-events-none" : "cursor-pointer"
          }`}
          style={{ opacity: 1, width: dims.collapsedW }}
          excludeFromTabOrder={open}
          variant="ghost"
          onPress={() => setOpen(true)}
        >
          {collapsedLabel}
        </Button>

        <Button
          ref={rightBtnRef}
          aria-pressed={value === rightOpt.id}
          className={`absolute flex h-14 min-h-14 items-center justify-center rounded-full border-0 px-4 text-base leading-none font-bold whitespace-nowrap shadow-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-6 sm:text-2xl ${
            value === rightOpt.id
              ? "bg-foreground text-background"
              : "bg-transparent text-foreground"
          } ${open ? "cursor-pointer" : "pointer-events-none"}`}
          data-track-option={rightOpt.id}
          style={{ opacity: 0, width: dims.rightW }}
          excludeFromTabOrder={!open}
          variant="ghost"
          onPress={() => handleSelect(rightOpt.id)}
        >
          {rightOpt.label}
        </Button>

        <Button
          ref={leftBtnRef}
          aria-pressed={value === leftOpt.id}
          className={`absolute flex h-14 min-h-14 items-center justify-center rounded-full border-0 px-4 text-base leading-none font-bold whitespace-nowrap shadow-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-6 sm:text-2xl ${
            value === leftOpt.id
              ? "bg-foreground text-background"
              : "bg-transparent text-foreground"
          } ${open ? "cursor-pointer" : "pointer-events-none"}`}
          data-track-option={leftOpt.id}
          style={{ opacity: 0, width: dims.leftW }}
          excludeFromTabOrder={!open}
          variant="ghost"
          onPress={() => handleSelect(leftOpt.id)}
        >
          {leftOpt.label}
        </Button>
      </div>
    </div>
  );
}
