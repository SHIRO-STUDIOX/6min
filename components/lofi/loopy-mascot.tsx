"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { m, useMotionValue, useReducedMotion, useSpring } from "motion/react";

export type LoopyState = "idle" | "wave";

export interface LoopyMascotProps {
  state?: LoopyState;
  size?: number;
  alt?: string;
  className?: string;
  /** Keep looping the active clip (e.g. intro hero). When false, plays once and settles to idle until hovered/clicked. */
  loop?: boolean;
  /** Enable playful hover/click replay and gentle pointer parallax tilt. */
  interactive?: boolean;
}

function detectWebmAlphaSupport(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  // Safari/iOS WebKit can decode VP9 WebM without rendering its alpha plane; use animated WebP there.
  const isSafari =
    /safari/i.test(ua) && !/chrome|chromium|crios|android|edg/i.test(ua);
  if (isSafari) return false;
  const video = document.createElement("video");
  return video.canPlayType('video/webm; codecs="vp9"') !== "";
}

export interface LoopyAvatarProps {
  state?: LoopyState;
  size?: number;
  alt?: string;
  className?: string;
  /** Keep looping inside the avatar circle, or play once and settle until hover/click. */
  loop?: boolean;
}

/**
 * Circular white-backed animated profile avatar for Loopy in chat threads.
 * Renders the exact same WebM-alpha / animated WebP pipeline inside a crisp
 * white ring with playful hover/click replay.
 */
export function LoopyAvatar({
  state = "wave",
  size = 48,
  alt = "پروفایل لوپی",
  className = "",
  loop = true,
}: LoopyAvatarProps) {
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-2 ring-white/85 shadow-sm ${className}`.trim()}
      data-loopy-avatar
      style={{ height: size, width: size }}
    >
      <div
        className="flex items-end justify-center"
        style={{
          height: size,
          transform: "scale(1.12) translateY(7%)",
          transformOrigin: "center bottom",
          width: size,
        }}
      >
        <LoopyMascot
          interactive
          alt={alt}
          loop={loop}
          size={size}
          state={state}
        />
      </div>
    </div>
  );
}

/**
 * High-fidelity 3D clay mascot powered by transparent VP9 WebM (24fps) with
 * universal animated WebP alpha fallback (Safari/iOS) and static idle pose for
 * prefers-reduced-motion. Supports gentle pointer tilt, hover/click replay.
 */
export function LoopyMascot({
  state = "wave",
  size = 96,
  alt = "لوپی",
  className = "",
  loop = true,
  interactive = true,
}: LoopyMascotProps) {
  const prefersReduced = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [canUseWebm, setCanUseWebm] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(state === "wave");
  const [bounceKey, setBounceKey] = useState<number>(0);

  // Subtle 3D parallax tilt toward the pointer
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const rotateX = useSpring(rawTiltX, { stiffness: 220, damping: 20 });
  const rotateY = useSpring(rawTiltY, { stiffness: 220, damping: 20 });

  useEffect(() => {
    setCanUseWebm(detectWebmAlphaSupport());
  }, []);

  useEffect(() => {
    setIsPlaying(state === "wave");
  }, [state]);

  const replayWave = useCallback(() => {
    if (prefersReduced) return;
    setIsPlaying(true);
    setBounceKey((k) => k + 1);
    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    }
  }, [prefersReduced]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || prefersReduced) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      rawTiltY.set(nx * 10);
      rawTiltX.set(-ny * 8);
    },
    [interactive, prefersReduced, rawTiltX, rawTiltY],
  );

  const handlePointerLeave = useCallback(() => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  }, [rawTiltX, rawTiltY]);

  const handleEnded = useCallback(() => {
    if (!loop) {
      setIsPlaying(false);
    }
  }, [loop]);

  const showStaticIdle = Boolean(prefersReduced) || !isPlaying;
  const showWebmVideo = !showStaticIdle && canUseWebm;

  return (
    <m.div
      animate={
        prefersReduced
          ? undefined
          : bounceKey > 0
            ? { scaleX: [1, 1.07, 0.96, 1], scaleY: [1, 0.92, 1.05, 1] }
            : isPlaying
              ? undefined
              : { scaleY: [1, 1.016, 1], y: [0, -1.5, 0] }
      }
      aria-label={alt}
      className={`relative inline-flex shrink-0 select-none items-end justify-center ${
        interactive && !prefersReduced ? "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" : ""
      } ${className}`.trim()}
      data-loopy-state={showStaticIdle ? "idle" : "wave"}
      data-loopy-transport={
        showStaticIdle ? "static-webp" : showWebmVideo ? "webm-alpha" : "anim-webp"
      }
      data-no-drag
      role={interactive ? "button" : "img"}
      style={{
        height: size,
        perspective: 500,
        rotateX: interactive && !prefersReduced ? rotateX : 0,
        rotateY: interactive && !prefersReduced ? rotateY : 0,
        transformOrigin: "center bottom",
        width: size,
      }}
      tabIndex={interactive ? 0 : undefined}
      transition={
        bounceKey > 0
          ? { duration: 0.42, ease: "easeOut" }
          : { duration: 3.4, ease: "easeInOut", repeat: Infinity }
      }
      onClick={interactive ? replayWave : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                replayWave();
              }
            }
          : undefined
      }
      onPointerEnter={interactive && !isPlaying ? replayWave : undefined}
      onPointerLeave={handlePointerLeave}
      onPointerMove={handlePointerMove}
    >
      {showStaticIdle ? (
        <img
          alt={alt}
          className="pointer-events-none h-full w-full object-contain"
          decoding="async"
          draggable={false}
          height={size}
          src="/images/loopy/idle.webp"
          width={size}
        />
      ) : showWebmVideo ? (
        <video
          ref={videoRef}
          aria-hidden="true"
          autoPlay
          className="pointer-events-none h-full w-full object-contain"
          height={size}
          loop={loop}
          muted
          playsInline
          poster="/images/loopy/wave-poster.webp"
          preload="auto"
          width={size}
          onEnded={handleEnded}
        >
          <source src="/images/loopy/wave.webm" type='video/webm; codecs="vp9"' />
        </video>
      ) : (
        <img
          alt={alt}
          className="pointer-events-none h-full w-full object-contain"
          decoding="async"
          draggable={false}
          height={size}
          src="/images/loopy/wave.webp"
          width={size}
        />
      )}
    </m.div>
  );
}
