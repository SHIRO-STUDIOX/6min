# 03 — Blurs, Progressive Blurs, SVG Filters, Masks, Clip-Paths & Film Grain

Extracted verbatim from `https://www.gotcha.earth/`.

## 1. All CSS `filter: blur(...)` Formulas

| Element | Formula | Purpose |
| --- | --- | --- |
| `.fz-device-fallback` | `blur(calc(var(--lens-r) * 0.03))` (`dark-plain`: `grayscale(1) brightness(0.8) blur(calc(var(--lens-r) * 0.01))`) | Soft fallback when WebGL is unavailable |
| `.fz-strip-glow` | `blur(calc(var(--sw) * var(--strip-glow-blur)))` (`--strip-glow-blur: 0.0165`) | Blurred glow duplicate behind `.fz-strip-sharp` |
| `.fw-soft` | `blur(calc(1em * var(--fw-hover-blur, 0.17)))` | Cursor-revealed blurred text duplicate |
| `.fw-nums.is-soft .fw-num` | `blur(var(--soft))` | Soft focus depth on ambient coordinate numbers |
| `.fx-glow` | `blur(calc(var(--fx-dot) * 0.32))` | Crosshair center glow |
| `.hu`, `.fz.ec-open .hu`, `.gg` | `blur(6px) → none` | Focus-in arrival / modal dimming |
| `.wh-title`, `.sg-foot` | `blur(5px) → none` / `blur(0)` (warm: `blur(3px)`) | Focus reveal |
| `.nf-line` (progressive crawl) | `blur(var(--b))` (`0.056em` / `0.085em` / `0.27em`) | 3-tier progressive blur crawl |
| `.fc-ink` / trail ghosts | `0.14 * size` (stamp), `0.15 * size` (trail), `max(0.6, soft * 0.2)` (crisp mark) | Ink bleed behind crisp stamp |

## 2. Progressive 3-Tier Blur Stack (`info.css`)

Fakes a `39°` depth-of-field perspective text crawl cheaply by stacking **3 DOM copies** at escalating blur levels masked to overlapping vertical gradient bands:
- Tier 0 (`.nf-slope`): `--b: 0.056em`, mask band `11% → 27%`
- Tier 1 (`.nf-slope.is-1`): `--b: 0.085em`, mask band `5% → 13% → 27%`
- Tier 2 (`.nf-slope.is-2`): `--b: 0.27em`, mask band `0% → 7% → 15%`
- Flat scrollable fallback (`.nf.is-calm .nf-run`): `mask-image: linear-gradient(180deg, #000 86%, transparent);`
- Low-perf fallback (`.nf.is-lite`): disables `.is-1` and `.is-2`.

## 3. Dual-Layer Cursor-Revealed Blur Spotlight (`words.css` + `words.js`)

Duplicates any word/title into `.fw-sharp` and `.fw-soft` (`twoLayers(host)`) inside a host carrying `--pad: 0.7em; --hx: 50%; --hy: 50%; --hr: 1px;` (`blur: 0.17`, `size: 4.2` letter heights, exponential follow `1 - exp(-10 * dt)`):
- `.fw-sharp`: `mask-image: radial-gradient(circle var(--hr) at var(--hx) var(--hy), transparent 25%, #000 100%);`
- `.fw-soft`: `mask-image: radial-gradient(circle var(--hr) at var(--hx) var(--hy), #000 25%, transparent 100%);` + `filter: blur(calc(1em * 0.17));`

## 4. `backdrop-filter` & Verbatim SVG Chromatic Aberration Filter (`#ec-split`)

```css
.ec-veil {
  background: rgba(20, 20, 20, var(--ec-dim, 0.5));
  -webkit-backdrop-filter: blur(var(--ec-blur, 14px));
  backdrop-filter: blur(var(--ec-blur, 14px));
}
.ec-veil.no-blur {
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  background: rgba(20, 20, 20, calc(var(--ec-dim, 0.5) + 0.3));
}
.ec-chroma {
  -webkit-backdrop-filter: url(#ec-split);
  backdrop-filter: url(#ec-split);
}
```
Only **1** `<filter>` exists in the entire DOM (verbatim from `enter.js` — RGB horizontal split `±8px`):
```xml
<filter id="ec-split" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feOffset in="SourceGraphic" dx="8" dy="0" result="r0"/>
  <feColorMatrix in="r0" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
  <feOffset in="SourceGraphic" dx="-8" dy="0" result="b0"/>
  <feColorMatrix in="b0" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
  <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
  <feBlend in="r" in2="g" mode="screen" result="rg"/>
  <feBlend in="rg" in2="b" mode="screen"/>
</filter>
```
*(Animate `feOffset dx` for refraction pops; hide `.ec-chroma` under `.no-blur` / `.fz-weak2`.)*

## 5. Masks, Clip-Paths, Glows & `will-change`

- **Dynamic circular cutouts (`ground.css`):** `clip-path: path(evenodd, "M 0 0 H <W> V <H> H 0 Z M ... a ...")` on `.fz-dotgrid` & `.fz-marks`.
- **Corner triangles (`ground.css` `.fz-tri`):** `polygon(0 0, 100% 0, 0 100%)` (tl), `polygon(0 0, 100% 0, 100% 100%)` (tr), `polygon(0 0, 0 100%, 100% 100%)` (bl), `polygon(100% 0, 100% 100%, 0 100%)` (br).
- **Pill wipe reveal (`keychain.css`):** `.kc-pill.is-in::before` `clip-path: inset(0 100% 0 0)` → `clip-path: inset(0)` (`0.55s cubic-bezier(0.6, 0, 0.2, 1)`).
- **Visually hidden:** `.nf-read { clip-path: inset(50%); }`.
- **SVG masks:** `.gl-logo` `mask: url("gotcha-wordmark.svg") center / contain no-repeat;`; `dark.css` `mask: url(dark/wing.svg) center / 100% 100% no-repeat;`; `.sg-eye` `mask: center / 100% 100% no-repeat;`.
- **Radial & directional masks:** `.nf-lens` `radial-gradient(circle closest-side, #000 99%, transparent 100%)`; `.nf-moon` `60%..96%`; `.nf-lens::after` `62%..97%`; `.wh-grid` `linear-gradient(90deg, #000 12%, transparent 56%)`; `.wh-ly` `-webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;`.
- **Glows (`text-shadow` / `box-shadow`):**
  - `.fw-num`: `text-shadow: 0 0 0.5em rgba(220, 255, 0, calc(0.35 * var(--fw-num-glow, 1)));`
  - `.fw-pip`: `box-shadow: 0 0 calc(var(--d) * 0.55) rgba(220, 255, 0, calc(0.55 * var(--fw-num-glow, 1)));`
  - `.gb-code > i.is-solid`: `box-shadow: 1px 0 0 currentColor;`
  - `.ec.is-plain.is-line .ec-main`: `box-shadow: inset 0 0 0 2px var(--ec-ink);`
  - `.wh.is-plain .wh-paper`: `box-shadow: 0 0 0 100vmax var(--wh-tone);`
- **`mix-blend-mode`:** `.fz-grain { mix-blend-mode: overlay; }`.
- **`will-change`:** `transform` on `.fz-grain`, `.fz-lens`, `.hb-main`/`.fb-eyes`/`.ec-main`/`.db-main`/`.fd-mark`/`.tk-rock`/`.wh-lens`/`.pr-page`/`.pr-card`/`.gb-p > b`/`.nf`/`.nf-col`/`.fx`; `transform, opacity` on `.pl-move`, `.wh-disc`, `.wh-blob`, `.fc-ghost`; `translate` on `.fz > .wh`, `.wh-sky`, `.sg`, `.gg` (`.fz-weak` relaxes `.wh-ly, .wh-c, .wh-blob` to `will-change: auto`).

## 6. Procedural `256×256` 24fps Film Grain (`landing.js` + `landing.css`)

Not an image sequence, not an SVG filter, not CSS `@keyframes`:
```js
const TILE = 256;
const grainSize = Math.round(TILE * Math.max(0.5, 1.15)); // 294px
const noise = new Uint8ClampedArray(TILE * TILE);
for (let i = 0; i < noise.length; i++) {
  // 3-sample average around mid-grey 128 = soft analog Gaussian grain
  noise[i] = 128 + ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 460;
}
const c = document.createElement("canvas");
c.width = c.height = TILE;
const g = c.getContext("2d");
const im = g.createImageData(TILE, TILE);
const d = im.data;
for (let i = 0, o = 0; i < noise.length; i++, o += 4) {
  d[o] = d[o + 1] = d[o + 2] = noise[i];
  d[o + 3] = 255;
}
g.putImageData(im, 0, 0);
grain.style.backgroundImage = "url(" + c.toDataURL("image/png") + ")";
grain.style.backgroundSize = grainSize + "px " + grainSize + "px";
grain.style.inset = -grainSize + "px";
grain.style.opacity = 0.12;
// Jump at 24fps via rAF (disabled on prefers-reduced-motion):
grain.style.transform =
  "translate3d(" + Math.round(Math.random() * grainSize) + "px," +
  Math.round(Math.random() * grainSize) + "px,0)";
```
```css
.fz-grain {
  position: absolute;
  pointer-events: none;
  z-index: 6;
  background-repeat: repeat;
  mix-blend-mode: overlay;
  will-change: transform;
}
.fz:not(.is-in) .fz-grain,
.fz.is-handheld .fz-grain,
.fz.fz-light .fz-grain {
  display: none;
}
```
> **Gotchas:**
> 1. `mix-blend-mode: overlay` **vanishes mathematically on pure `#FFFFFF`**. Use low normal alpha (`0.08–0.12`) or `multiply` when grain must appear over white highlights.
> 2. Any ancestor with `z-index`, `filter: blur(0px)`, `transform`, or `opacity < 1` creates a stacking context that blocks `mix-blend-mode`.
> 3. On handhelds (`.is-handheld`) and after page arrival (`.fz-light`), draw the `256×256` buffer inside the main canvas/WebGL shader using Photoshop overlay math:
>    `mix(seen, mix(2.0 * seen * s, 1.0 - 2.0 * (1.0 - seen) * (1.0 - s), step(0.5, seen)), amt)` + `1.5 / 255.0` anti-banding dither.
