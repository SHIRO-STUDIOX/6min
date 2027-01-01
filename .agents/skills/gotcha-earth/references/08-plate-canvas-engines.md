# 08 — Plate Canvas Engines, WebGL Dot Field & Frame Sequences

Extracted verbatim from `bubbles.js`, `strip.js`, `wheel.js`, `stage.js`, `keychain.js`, `field.js`, `bible.js`, `bag.js`, `print.js`, `info.js`, `mark.js`, and `ground.js`.

## 1. Hero Outline Bubbles (`bubbles.js`)
- Canvas 2D (`fps: 30`, `wait: 250ms`), tracing `SHAPES` as faint mirrored white outlines climbing both sides of the hero circle.
- `style: 'bubble'` deforms nearby vertices into a cursor-following bubble (`leave: 0.5s` blur fade).

## 2. Dual-Canvas Focus-Drift Barcode Strip (`strip.js`)
- Renders `gotcha-strip.svg` onto **two** Canvas 2D layers: blurred `.fz-strip-glow` behind crisp `.fz-strip-sharp`.
- Parts bloom in from blurred blobs and drift subtly.
- Autonomous focus-drift patches: `every: [1.6, 4.4]s`, `size: [0.09, 0.2]`, `blur: 0.009 * W`, `slide: 0.05 * W`.
- Pointer defocus around cursor: `reach: 0.55`.

## 3. Plate 02 CAD Keychain Overlay (`keychain.js`)
- Canvas 2D (`fps: 30`) CAD-style layer drawing animated bounding boxes (`handles: 'squares'`), drifting eyedropper color picker (`atOnce: 6`, `every: [0.8, 2.4]s`), dual rim rings, and local focus-drift patches (`every: [1.6, 4.4]s`).

## 4. Plate 03 Evolution Wheel & Stage (`wheel.js`, `stage.js`)
- `wheel.js`: `place: [0.278, 0.536]`, `size: 0.43`, `step: 120°`, `twist: 150°`, `turned: 32°`.
- Stages: `['INFANT', 'MIMICS', 'FRAGILE']`, `['JUNIOR', 'SETTLES', 'TOUGHER']`, `['MATURE', 'YOURS', 'HARDY']`.
- Detent spring (`n = 3`): `spring: 150, settle: 15` (`omega += (-150 * (theta - goal) - 15 * omega) * h`); idle nudge `omega = -760 * CONFIG.print.tug` every `6500ms`.
- Sky gradient: `linear-gradient(180deg, rgba(0,0,0,S.top), rgba(0,0,0,0) 34%), linear-gradient(90deg, ...)` with 8 smoothstepped stops.
- `stage.js`: `place: [0.8285, 0.531]`, `colour: '#F0262A'`, `nightDeep: '#0F0F0F'`, `goo.sticky: 0.95`, `shake: 0.05`.

## 5. Plate 04 Fisheye Dot Field & Bible (`field.js`, `bible.js`)
- `field.js`: WebGL triangle-mesh grid (`dots.length * 54` floats) warped by inverse-lookup superellipse fisheye lens (`normOf`, `TABLE[200]`, `outer`/`inner` smooth-min) + damped per-dot spring inertia (`stiff: 150 + 90 * LUCK[i]`, damping `15`) + finger-drag overlay (`field/hand-finger.webp`) + red mark `#F0262A`.
- `bible.js`: 10 interactive book pages (`field/bible/`) with fold-perspective blur and progressive darkening.

## 6. Animated Line-Art Bag & Pendulum Charm (`bag.js`)
- Canvas 2D stroke-by-stroke playback of `howto/art.json` (`bright: 0.21`) with soft shadow/glow passes.
- Swaying bag + pendulum charm physics triggered by mouse (`SWING`/`STILL`, `CLIP IT ON`/`UNCLIP IT`).
- Autonomous focus-drift blur patches (`every: [2.4, 6]s`).

## 7. Plate 05 Scroll-Printed ASCII Thermal Receipt (`print.js`)
- Canvas 2D (`fps: 24`, `scroll: 1.25vh`) converting a portrait into ASCII receipt rows (`PRINT` density table, `paper: '#F8F7F3'`, `print: '#141414'`, `slip: 'TECH POWERED BY HUMANS'`, `ask: 'SCROLL TO PRINT ME'` from `0.60`).
- Passes behind mouse-tilting green die-cut card (`tilt: { far: 3.8, press: 4, shine: 0.16, spring: 95, settle: 15 }`, grain `0.07`).

## 8. Info Perspective Crawl & Star Sky (`info.js`)
- `39°` tilted crawl (`tilt: 39`, `small: 0.5`) faked cheaply by rendering 3 stacked DOM copies (`.nf-slope.is-0/1/2`) at escalating CSS blur levels masked to vertical bands (see [03-blurs-masks-grain.md](./03-blurs-masks-grain.md)).
- Drawn over a 150-star + moon Canvas 2D sky (`grain: 0.075`).

## 9. Logo Docking, Grid Lens & WebP Sequences (`mark.js`, `ground.js`, `enter.js`)
- `mark.js`: smoothly translates/scales bottom-left logo via `smooth(from, to, p)` across scroll into fixed left-edge watermark.
- `ground.js`: DPR-snapped Canvas 2D cursor lens (`.fz-lens`) over `.fz-dotgrid` / `.fz-marks` swelling grid intersections/dots into small crosses around pointer.
- **Pre-rendered WebP frame sequences (`frames/rock_000..071+.webp`):** zero `<video>` tags on the entire site — gives deterministic, scrubbable, codec-proof 3D spins across every browser and mobile device.
