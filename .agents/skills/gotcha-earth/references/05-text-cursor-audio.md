# 05 — Typewriter, Scramble, Custom Cursor, Trails, Stamps & Micro-Audio

Extracted verbatim from `type.js`, `words.js`, `loader.js`, `cross.js`, `cursor.js`, and `sound.js` on `https://www.gotcha.earth/`.

## 1. Focus-Blur Typewriter (`type.js`)

- **Config:** `in: 0.036s`, `out: 0.022s`, `longest: [0.95, 0.5]s`, `letter: [0.34, 0.28]s`, `blur: 0.36` (of fontSize, clamped `[2.2, 9]px`), `human: 0.5` jitter.
- **Human typing rhythm:** `sum += 1 + 0.5 * (Math.random() - 0.5) * 1.6`.
- **24-step quantized per-letter paint** (minimizes browser repaints while looking silky):
  ```js
  const v = Math.round(rawV * 24) / 24;
  const opacity = smooth(0, 0.62, v);
  const blurPx = (1 - smooth(0.08, 1, v)) * c.far;
  ```

## 2. Geometric Symbol Scramble (`words.js`, `loader.js`)

- **Pools:**
  - `SYMBOLS`: `'△▽◇○□▲◆●■◢◣◤◥+×÷/\\|<>#*=~^:;┼'`
  - `LETTERS`: `'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'`
  - `DIGITS`: `'0123456789'`
- **Tick rate:** `every: 55 + Math.random() * 70` ms per character.
- **Landing transition:** switches from `SYMBOLS` to target pool (`LETTERS` / `DIGITS`) in the final **`16%`** before locking.
- **Timings:** `year.time: 650ms` (wait `350ms`), `credits.time: 600ms` (wait `500ms`), loader `textDuration: 3600ms` (`minDuration: 2600ms`, `hold: 550ms`, `rockDuration: 4500ms`).
- **Ambient coordinate pings (`words.js` `numbers`):** `atOnce: 7`, `every: [1.1, 3.2]s`, `stay: [3, 7.5]s`, `dot: 1s` yellow dot lead-in, `arrive: 0.75s`, `leave: 0.5s`, `inner: 0.62`, `outer: 1`, `ticking: 0.4`.

## 3. Custom Cursor, Fast-Swipe Trail & Click Stamps (`cross.js`, `cursor.js`)

- **Strict gating:** activate **only** on `@media (hover: hover) and (pointer: fine)`.
- **Velocity lead prediction (`cross.js`):** reticle size `clamp(min, max, innerWidth * size)`, positioned at `mx + vx * CONFIG.lead`, `my + vy * CONFIG.lead` using smoothed velocity (`took < 60ms`).
- **Blobby cross geometry (`cursor.js`):** `size: 0.19` (min `26px`), `tip: 0.24`, `lean: 0.22`, `round: 0.1`, `line: 1.5px`.
- **Fast-swipe ghost trail (`cursor.js` `trail`):**
  - Triggers when exponentially smoothed velocity (`1 - exp(-took / 40)`) `speed >= 3 * window.innerWidth` px/s over `far: 0.18 * W`.
  - Draws `count: 5` SVG `<path>` ghosts: `step: 0.8 * size`, `lag: 0.14s`, `hold: 0.5s`, opacity `near: 0.95 → last: 0.3`, `blur: 0.15 * size`, `grow: 0.25`, `pale: 0.35` (washed toward white), `rise: 0.1s`, `fall: 0.5s`.
  - Palette: `['#FF4354', '#35B4FF', '#2BE38A', '#FFFFFF', '#D99E0B', '#ED3572', '#24A0C4']`.
- **Click stamps (`cursor.js` `stamp`):**
  - `chance: 1`, `size: 1.2`, `stay: 1.6s`, `strength: 0.9`.
  - Dual layer: blurred ink bleed `.fc-ink` (`0.14 * size`) behind crisp `.fc-mark` (`max(0.6, soft * 0.2)`).
  - Contrast safeguard: skips colors within Euclidean RGB distance `<= 85` of underlying circle/leaf background (`seenOn`).

## 4. Micro-Audio Cue Map (`sound.js`)

- **Engine:** `WebAudio API` (`AudioContext` + `OfflineAudioContext` decode), master `volume: 0.42`.
- **Files:** 5 short MP3s — `click`, `close`, `hover` (`0.8×`), `tick` (`0.75×`), `switch` (`0.9×`).
- **Clean playback rules:**
  - Trim leading silence on decode: `from = (i - 40) / sampleRate`.
  - Cross-fade prior cue if interrupted: `gain.setTargetAtTime(0, t, 0.03)`.
  - Suspend `AudioContext` after **`15000ms` idle**.
  - **Click-only discipline:** zero sound on hover, scroll, or drag!
- **Exact selector → sound map:**
  - `.hb-main` → `close` / `click`
  - `.hb-item` → `HOME`: `hover`, `INFO`: `switch`, else: `tick`
  - `.nf-x` → `close` | `.nf-again` → `click`
  - `.db-main` → `switch`
  - `.fb-main, .sg-hit, .sg-btn` → cycle `['click', 'hover', 'tick']`
  - `.ec-main, .ec-drop` → `switch` | `.ec-x, .ec-shut` → `close` | `.ec-go` → `click`
  - `.bg-swing` → `tick` / `click`
  - `.wh-pill` → `hover`
  - `.fd-mark` → `switch` | `.fd-mid .fd-btn` → `tick` | `.fd-bar .fd-btn, .fd-away` → `close`
