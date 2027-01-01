---
name: gotcha-earth
description: >-
  Complete zero-framework motion, WebGL SDF metaball, progressive blur, procedural film grain,
  typography reveal, micro-audio, and adaptive performance-tier specification extracted
  directly from https://www.gotcha.earth/. Use this skill when designing or building bespoke
  vanilla CSS/Canvas/WebGL animations, liquid/gooey splitting buttons, focus-blur text
  reveals, progressive blurs, reactive 2.5D depth-map characters, custom cursors, or
  lightweight motion systems without heavy runtime libraries like Framer Motion or GSAP.
---

# gotcha.earth — Modular Motion, Visual & Engineering Skill

Farmed directly from `https://www.gotcha.earth/` (**29 CSS modules**, **30 JS modules**, WebGL GLSL shaders, and Web Worker — **zero GSAP, zero Framer Motion, zero Three.js, zero Tailwind, zero `<video>` tags**).

Each topic lives in its own focused file inside [references/](./references/) so agents only load the exact section they need.

> **Scope note for multi-screen apps (like SHISH):** Keep your app framework (`Next.js` + `HeroUI v3` + `Tailwind`) for state, forms, RTL/LTR, routing, and accessibility. Apply these zero-library recipes selectively to signature interactive moments, liquid buttons, reveals, overlays, and ambient polish.

## Quick Section Index

| File | Load When Working On |
| --- | --- |
| [01-sections-map.md](./references/01-sections-map.md) | Full page anatomy: Preloader, `PLATE 01/05`–`05/05`, top controls/modals, and global systems |
| [02-typography-tokens.md](./references/02-typography-tokens.md) | Webfonts (`Departure Mono`, `Silkscreen`), `clamp()` type scale, tracking, all color palettes/themes, `z-index` stack, viewport rules |
| [03-blurs-masks-grain.md](./references/03-blurs-masks-grain.md) | All `filter: blur(...)`, 3-tier progressive blur, cursor blur spotlight, `backdrop-filter`, verbatim `#ec-split` SVG filter, masks, `clip-path`, glows, `will-change`, and `256×256` 24fps film grain |
| [04-easings-keyframes-physics.md](./references/04-easings-keyframes-physics.md) | All 14 `cubic-bezier(...)` curves, all 18 `@keyframes`, transition durations, sub-stepped spring math & presets, Quintic Hermite magnet scroll, hand tremor, corner ticks |
| [05-text-cursor-audio.md](./references/05-text-cursor-audio.md) | 24-step focus-blur typewriter, geometric scramble & ambient pings, crosshair lead prediction, fast-swipe ghost trail, click stamps, and WebAudio click-only cue map |
| [06-webgl-sdf-buttons.md](./references/06-webgl-sdf-buttons.md) | Dedicated ink canvases (`.hb-ink`, `.fb-ink`, `.ec-ink`, `.db-ink`), exact GLSL `pill`/`seg`/`melt` SDF, drifting organic wash, menu & bubble choreography, polar-arc `goo.js` slider, Canvas 2D SDF fallback |
| [07-webgl-character-shaders.md](./references/07-webgl-character-shaders.md) | 2.5D depth-map mesh + LED mask (`device.js`), off-thread `eyes-worker.js`, multi-pass DOF/bokeh `FINAL_FRAG`, `8×1024` LUT hue wave (`hue.js`), CAD wireframe draw-in (`dark.js`) |
| [08-plate-canvas-engines.md](./references/08-plate-canvas-engines.md) | Engine blueprints for `bubbles.js`, `strip.js`, `print.js`, `keychain.js`, `field.js`, `bible.js`, `bag.js`, `info.js`, `mark.js`, `ground.js`, and WebP frame sequences |
| [09-perf-tiers-accessibility.md](./references/09-perf-tiers-accessibility.md) | `.is-handheld`, `.fz-thrift`, `.fz-weak`, `.fz-weak2`, `.no-blur`, `.is-plain`/`.is-dark-plain`, `.nf.is-lite`/`.is-calm`, iOS zoom guard, and `prefers-reduced-motion` |

## Quick Technique Picker

- **Liquid / gooey splitting buttons** → [06-webgl-sdf-buttons.md](./references/06-webgl-sdf-buttons.md)
- **Analog film grain / progressive blur / chromatic RGB split** → [03-blurs-masks-grain.md](./references/03-blurs-masks-grain.md)
- **Reactive 3D-like mascot / depth-map shader / hue wave / CAD wireframe** → [07-webgl-character-shaders.md](./references/07-webgl-character-shaders.md)
- **Pure CSS springs, bezier curves, keyframes, virtual scroll** → [04-easings-keyframes-physics.md](./references/04-easings-keyframes-physics.md)
- **Typewriter blur-reveal, scramble, custom cursor, micro-audio** → [05-text-cursor-audio.md](./references/05-text-cursor-audio.md)
- **Mobile degradation & reduced-motion safeguards** → [09-perf-tiers-accessibility.md](./references/09-perf-tiers-accessibility.md)

## Core Workflow & Verification Checklist

1. **Pick the lightest primitive:** pure CSS `@keyframes` / `cubic-bezier` first; tiny `<canvas>` SDF for liquid buttons; WebGL/Worker only for hero 2.5D meshes or full-viewport shader compositions.
2. **Always sub-step springs (`n = 3` or `4`, `dt <= 0.032s`)** so animations stay rock-solid on low-FPS phones.
3. **Stop `rAF` loops when settled** (`|target - p| < 0.001 && |v| < 0.002`) → `0%` idle CPU.
4. **Prevent stacking-context traps** around `mix-blend-mode` elements (avoid unintended `z-index`, `filter: blur(0px)`, `transform`, or `opacity < 1` on ancestors).
5. **Confirm `0` new animation runtime dependencies** were added to `package.json`.
6. **Verify `prefers-reduced-motion: reduce`** and test on a real `390px` mobile viewport / iOS Safari.
