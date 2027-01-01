"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { KLOOCH_CLIPS, type KloochState } from "./klooch-clips";
import { usePrefersReducedMotion } from "./loopy-typing-bubble";

export interface KloochMascotProps {
  /** Current semantic state of the mascot. */
  state: KloochState;
  /** Optional explicit className controlling size (defaults to square). */
  className?: string;
  /** Accessible label when meaningful; hidden from screen readers when empty. */
  ariaLabel?: string;
  /** Fires when a non-looping clip reaches its end (before optional chaining). */
  onClipEnded?: (state: KloochState) => void;
  /** Toggle automatic chaining for one-shot clips (e.g. welcome -> talking). */
  autoChain?: boolean;
}

type LayerSlot = {
  slot: 0 | 1;
  state: KloochState | null;
  ready: boolean;
  key: number;
};

/**
 * Safari/iOS WebM VP9 alpha lacks transparency compositing, so fall back to
 * the white MP4 variant there (paired with `mix-blend-multiply` in light mode
 * so white becomes transparent against gray `bg-background`).
 */
function shouldUseAlphaWebm(): boolean {
  if (typeof navigator === "undefined") return true;
  const ua = navigator.userAgent;
  // Never match Windows/Android Chromium or WebViews; only real Apple Safari lacks VP9 alpha compositing.
  const isRealAppleDevice = /iPhone|iPad|iPod|Macintosh/i.test(ua);
  const isSafari =
    /\bVersion\/[\d.]+.*Safari\b/i.test(ua) &&
    !/Chrome|CriOS|Chromium|Edg|OPR|Firefox|FxiOS/i.test(ua);

  return !(isRealAppleDevice && isSafari);
}

const PREBUFFER_LEAD_SEC = 0.85;
const CROSSFADE_LEAD_SEC = 0.14;
const CROSSFADE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Double-buffered, organically crossfaded Klooch video mascot:
 * - Pre-buffers the chained `next` clip ~0.85s BEFORE a one-shot clip ends so frame 0 is decoded and ready.
 * - Crossfades seamlessly over 340ms with a tiny breathing scale cushion (0.975 -> 1) and zero freeze/flash.
 * - Uses synchronous refs so transition checks never suffer from stale React closures.
 * - Ignores benign aborted range requests and falls back to white MP4 only on real decode errors.
 */
export function KloochMascot({
  state,
  className = "size-44",
  ariaLabel,
  onClipEnded,
  autoChain = true,
}: KloochMascotProps) {
  const prefersReduced = usePrefersReducedMotion();
  const [useAlpha, setUseAlpha] = useState(true);
  const [activeLayer, setActiveLayer] = useState<0 | 1>(0);
  const [layers, setLayers] = useState<[LayerSlot, LayerSlot]>([
    { key: 1, ready: false, slot: 0, state },
    { key: 2, ready: false, slot: 1, state: null },
  ]);
  const [failed, setFailed] = useState(false);

  const layerRefs = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([
    null,
    null,
  ]);
  const activeLayerRef = useRef<0 | 1>(0);
  const layerMetaRef = useRef<[LayerSlot, LayerSlot]>([
    { key: 1, ready: false, slot: 0, state },
    { key: 2, ready: false, slot: 1, state: null },
  ]);
  const seqRef = useRef(2);
  const lastPropStateRef = useRef<KloochState>(state);
  const desiredStateRef = useRef<KloochState>(state);
  const prebufferedForKeyRef = useRef<number | null>(null);
  const promotedKeyRef = useRef<number | null>(null);
  const endedKeyRef = useRef<number | null>(null);
  const onEndedRef = useRef(onClipEnded);
  const preloadedUrlsRef = useRef<Set<string>>(new Set());

  onEndedRef.current = onClipEnded;

  useEffect(() => {
    setUseAlpha(shouldUseAlphaWebm());
  }, []);

  const srcFor = useCallback(
    (clipState: KloochState) => {
      const clip = KLOOCH_CLIPS[clipState];

      return useAlpha ? clip.alpha : clip.white;
    },
    [useAlpha],
  );

  const commitLayers = useCallback((next: [LayerSlot, LayerSlot]) => {
    layerMetaRef.current = next;
    setLayers(next);
  }, []);

  const queueOnBackLayer = useCallback(
    (nextState: KloochState, promoteImmediately: boolean) => {
      const currentFront = activeLayerRef.current;
      const backSlot: 0 | 1 = currentFront === 0 ? 1 : 0;
      const existingBack = layerMetaRef.current[backSlot];

      if (promoteImmediately) {
        desiredStateRef.current = nextState;
      }

      // If the exact clip is already pre-buffered on the back layer, promote it immediately!
      if (existingBack.state === nextState) {
        if (promoteImmediately && existingBack.ready) {
          promotedKeyRef.current = existingBack.key;
          const el = layerRefs.current[backSlot];

          if (el && !prefersReduced) {
            try {
              el.currentTime = 0;
            } catch {
              // Ignore seek errors before metadata is ready.
            }
            void el.play().catch(() => {});
          }
          activeLayerRef.current = backSlot;
          setActiveLayer(backSlot);
        }

        return;
      }

      seqRef.current += 1;
      const nextKey = seqRef.current;
      const updated: [LayerSlot, LayerSlot] = [
        layerMetaRef.current[0],
        layerMetaRef.current[1],
      ];

      updated[backSlot] = {
        key: nextKey,
        ready: false,
        slot: backSlot,
        state: nextState,
      };
      commitLayers(updated);
    },
    [commitLayers, prefersReduced],
  );

  // Lazily preload likely upcoming clip URLs into browser HTTP cache.
  useEffect(() => {
    const activeState = layers[activeLayer].state;

    if (!activeState) return;
    const clip = KLOOCH_CLIPS[activeState];
    const nextIds = clip.preload ?? [];

    for (const nextId of nextIds) {
      const url = srcFor(nextId);

      if (preloadedUrlsRef.current.has(url)) continue;
      preloadedUrlsRef.current.add(url);
      const link = document.createElement("link");

      link.rel = "preload";
      link.as = "video";
      link.href = url;
      document.head.appendChild(link);
    }
  }, [activeLayer, layers, srcFor]);

  // Queue incoming state onto the hidden layer ONLY when the parent prop changes.
  useEffect(() => {
    if (lastPropStateRef.current === state) return;
    lastPropStateRef.current = state;
    setFailed(false);

    const frontMeta = layerMetaRef.current[activeLayerRef.current];

    if (frontMeta.state === state) {
      desiredStateRef.current = state;

      return;
    }

    queueOnBackLayer(state, true);
  }, [queueOnBackLayer, state]);

  const handleLayerReady = (slot: 0 | 1, layerKey: number) => {
    const meta = layerMetaRef.current[slot];

    if (meta.key !== layerKey || !meta.state) return;

    const videoEl = layerRefs.current[slot];
    const isDesiredFront =
      slot !== activeLayerRef.current && meta.state === desiredStateRef.current;
    const isInitialFront = slot === activeLayerRef.current;

    if (!meta.ready) {
      const updated: [LayerSlot, LayerSlot] = [
        layerMetaRef.current[0],
        layerMetaRef.current[1],
      ];

      updated[slot] = { ...meta, ready: true };
      commitLayers(updated);
    }

    if (isInitialFront) {
      if (videoEl) {
        if (prefersReduced) {
          videoEl.pause();
        } else {
          void videoEl.play().catch(() => {});
        }
      }

      return;
    }

    if (isDesiredFront && promotedKeyRef.current !== layerKey) {
      promotedKeyRef.current = layerKey;
      if (videoEl) {
        if (prefersReduced) {
          videoEl.pause();
        } else {
          try {
            videoEl.currentTime = 0;
          } catch {
            // Ignore seek failure.
          }
          void videoEl.play().catch(() => {});
        }
      }
      activeLayerRef.current = slot;
      setActiveLayer(slot);
    } else if (videoEl) {
      // Keep pre-buffered next clip paused cleanly at frame 0 until handoff.
      videoEl.pause();
    }
  };

  const triggerChain = (slot: 0 | 1, layerKey: number) => {
    if (slot !== activeLayerRef.current) return;
    if (endedKeyRef.current === layerKey) return;
    const meta = layerMetaRef.current[slot];

    if (meta.key !== layerKey || !meta.state) return;
    const clip = KLOOCH_CLIPS[meta.state];

    if (clip.loop) return;

    endedKeyRef.current = layerKey;
    onEndedRef.current?.(meta.state);

    if (autoChain && clip.next) {
      queueOnBackLayer(clip.next, true);
    }
  };

  const handleLayerTimeUpdate = (slot: 0 | 1, layerKey: number) => {
    if (!autoChain || slot !== activeLayerRef.current) return;
    const meta = layerMetaRef.current[slot];

    if (meta.key !== layerKey || !meta.state) return;
    const clip = KLOOCH_CLIPS[meta.state];

    if (clip.loop || !clip.next) return;
    const videoEl = layerRefs.current[slot];

    if (!videoEl || !Number.isFinite(videoEl.duration) || videoEl.duration <= 0) {
      return;
    }

    const remaining = videoEl.duration - videoEl.currentTime;

    // Pre-decode next clip silently ahead of time so handoff never freezes.
    if (
      remaining <= PREBUFFER_LEAD_SEC &&
      prebufferedForKeyRef.current !== layerKey
    ) {
      prebufferedForKeyRef.current = layerKey;
      queueOnBackLayer(clip.next, false);
    }

    // Crossfade slightly before the final frame hits EOF for a seamless blend.
    if (remaining <= CROSSFADE_LEAD_SEC) {
      triggerChain(slot, layerKey);
    }
  };

  const handleLayerError = (slot: 0 | 1) => {
    const videoEl = layerRefs.current[slot];
    const code = videoEl?.error?.code;

    // Ignore benign network aborts (code 1 = MEDIA_ERR_ABORTED) and background slots.
    if (slot !== activeLayerRef.current || code === 1) return;

    if (useAlpha && (code === 3 || code === 4)) {
      setUseAlpha(false);
    } else if (!useAlpha && (code === 3 || code === 4)) {
      setFailed(true);
    }
  };

  if (failed) {
    return (
      <div
        aria-hidden={!ariaLabel}
        aria-label={ariaLabel}
        className={`flex items-center justify-center rounded-full bg-surface-secondary ${className}`}
      >
        <span className="size-1/2 rounded-full bg-accent/80" />
      </div>
    );
  }

  return (
    <div
      aria-hidden={!ariaLabel}
      aria-label={ariaLabel}
      className={`relative shrink-0 select-none ${
        useAlpha ? "" : "overflow-hidden rounded-full bg-surface"
      } ${className}`}
      data-klooch-format={useAlpha ? "alpha" : "white"}
      data-klooch-mascot
      data-klooch-state={layers[activeLayer].state ?? state}
      role={ariaLabel ? "img" : undefined}
    >
      {layers.map((layer) => {
        if (!layer.state) return null;
        const clip = KLOOCH_CLIPS[layer.state];
        const isFront = layer.slot === activeLayer;
        const isVisible = isFront && layer.ready;

        return (
          <video
            key={layer.key}
            ref={(el) => {
              layerRefs.current[layer.slot] = el;
            }}
            autoPlay={!prefersReduced && isFront}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain will-change-[opacity,transform] motion-reduce:transition-none"
            loop={clip.loop && !prefersReduced}
            muted
            playsInline
            preload="auto"
            src={srcFor(layer.state)}
            style={{
              opacity: isVisible ? 1 : 0,
              transform: prefersReduced
                ? undefined
                : isVisible
                  ? "scale(1)"
                  : "scale(0.975)",
              transition: prefersReduced
                ? undefined
                : `opacity 340ms ${CROSSFADE_EASING}, transform 380ms ${CROSSFADE_EASING}`,
            }}
            onCanPlay={() => handleLayerReady(layer.slot, layer.key)}
            onEnded={() => triggerChain(layer.slot, layer.key)}
            onError={() => handleLayerError(layer.slot)}
            onLoadedData={() => handleLayerReady(layer.slot, layer.key)}
            onTimeUpdate={() => handleLayerTimeUpdate(layer.slot, layer.key)}
          />
        );
      })}
    </div>
  );
}
