# 09 — Adaptive Performance Tiers, Fallbacks & Accessibility

Extracted verbatim from `landing.js` (`KEEP`), `enter.js`, `info.css`, and all 29 stylesheets of `https://www.gotcha.earth/`.

## 1. Automatic Device & Runtime Tier Matrix

| Class | Exact Detection Heuristic | Degradation Action |
| --- | --- | --- |
| `.is-handheld` | `!!window.gotchaAndroid \|\| /iPhone\|iPad\|iPod\|Android/i.test(navigator.userAgent) \|\| (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)` (unless `?thrift=0`) | Sets `.fz-hand` initially; hides DOM `.fz-grain` (`display: none`); draws grain inside `<canvas>`/`device.js` (ramps in over `1100ms` when `fz-light` activates); appends `, maximum-scale=1` to `<meta name="viewport">` on non-Android handhelds |
| `.fz-thrift` / `.fz-rest` | After `wait: 5300ms`: `> 20%` (`share: 0.2`) of `90` frames exceed `late: 21ms` for `twice: 2` consecutive runs (or `?thrift=1` / `sessionStorage['gotcha-thrift']`) | Alternates body/lights pass and strip repaints across frames; sets `.fz-rest` on handheld full thrift |
| `.fz-weak` | Preloader benchmark: `dev.bare` or frame time `> pace: 48ms` (desktop) / `phone: 26ms` (Android). Persists `'2'` in `sessionStorage` | Lowers WebGL mesh `128×86 → 64×43` (`fewBuf`); resets `will-change: auto` on wheel layers (`.wh-ly, .wh-c, .wh-blob`) |
| `.fz-weak2` | Runtime `tooSlow`: `>= 2` consecutive `1.3s+` windows with `>= 60%` frames `> poor: 42ms` while in thrift, or `avg > 75ms` direct. Persists `'3'` in `sessionStorage` | Enables `#define LEAN` shader path (drops organic wave wobble, heavy passes); hides `.ec-chroma` (`#ec-split`); pauses `.gb-p > b` bar animations |
| `.no-blur` | `enter.js` sets `veil.classList.toggle('no-blur', !(blur > 0))` when `CONFIG.pop.blurOn` is false or `blur <= 0` | Disables `backdrop-filter` on `.ec-veil`; boosts dim alpha by `+0.3` for legibility |
| `.is-plain` / `.is-dark-plain` | No-WebGL / no-canvas fallback path | Solid CSS backgrounds + blurred `.fz-device-fallback` (`blur(0.03 * --lens-r)` or `grayscale(1) brightness(0.8) blur(0.01 * --lens-r)`) |
| `.nf.is-lite` / `.nf.is-calm` | Info crawl low-perf / calm fallback | `.is-lite` drops `.is-1` & `.is-2` blur clones; `.is-calm` switches crawl to flat scrollable text (`mask-image: linear-gradient(180deg, #000 86%, transparent)`) |

## 2. Reduced Motion (`@media (prefers-reduced-motion: reduce)`)

Implemented across `loader.css`, `landing.css`, `words.css`, `cross.css`, `bar.css`, `enter.css`, `token.css`, `hue.css`, `hint.css`, `keychain.css`, `plate.css`, `wheel.css`, `goo.css`, `stage.css`, `print.css`, `field.css`, `cursor.css`, `bag.css`, and `info.css`:
```css
@media (prefers-reduced-motion: reduce) {
  .fz * {
    animation-duration: 0.001ms !important;
    animation-delay: 0ms !important;
    animation-iteration-count: 1 !important;
  }
}
```
- JS grain flicker (`landing.js`) checks `prefers-reduced-motion: reduce` and stops random `translate3d` jumps.
- Springs/transitions must immediately settle to their target state with no stuck `opacity: 0` or `blur(...)`.

## 3. Touch, Pointer & Mobile Engineering Rules

- **Hover & custom cursor gating:** strictly wrap pointer spotlights, crosshairs, and ghost trails inside `@media (hover: hover) and (pointer: fine)`.
- **Dynamic viewport:** always pair `height: 100vh;` with `height: 100dvh;` and `env(safe-area-inset-bottom)` for floating docks/buttons.
- **No accidental `overflow` clipping:** keep `overflow-y: auto` on form/onboarding views so small phones and mobile keyboards never trap CTAs.
- **URL debug overrides (`gotcha.earth` convention):** support clean query flags for testing tiers (`?thrift=0`, `?thrift=1`, `?grain=sheet`, `?clickme`) when building multi-tier visual systems.
- **Idle CPU = 0%:** stop every `requestAnimationFrame` spring loop as soon as position and velocity settle below threshold (`< 0.001` / `< 0.002`), and remove listeners / suspend `AudioContext` on unmount/idle.
