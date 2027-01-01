# 02 — Fonts, Typography, Color Tokens, Themes & Z-Index Stack

Extracted verbatim from all 29 stylesheets of `https://www.gotcha.earth/`.

## 1. Webfonts & Font Stacks

- **Departure Mono (`loader.css`):**
  ```css
  @font-face {
    font-family: "Departure Mono";
    src: url("https://cdn.jsdelivr.net/fontsource/fonts/departure-mono@latest/latin-400-normal.woff2") format("woff2");
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }
  ```
- **Silkscreen (`<head>`):**
  `https://fonts.googleapis.com/css2?family=Silkscreen&display=swap`
- **CJK Fallback Stack (`loader.css`, `words.css`, `stage.css`):**
  `"Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif` (`.gl-cjk` weight `400`; `.sg-tongue` `font-size: 0.92em; letter-spacing: 0.12em`).
- **SHISH Persian/German adaptation note:** Use `IRANYekanXVF` for Persian prose/headings and keep `font-feature-settings: normal` + `dir="ltr"` for German words, tabular coordinates (`font-variant-numeric: tabular-nums`), and mono badges.

## 2. Complete Type Scale, Line-Height & Tracking

| Surface | Font | Size | Line-Height | Tracking | Notes |
| --- | --- | --- | --- | --- | --- |
| Preloader core (`.gl-core`) | Mono/Silkscreen | `calc(var(--gl-size) / 46)` (`--gl-size: min(max(50vh, 400px), 76vw, 700px)`) | — | — | Proportional scaling |
| Preloader title (`.gl-title > .gl-in`) | — | `1.83em` | `1.17` | — | Display headline |
| Preloader side (`.gl-left/.gl-right > .gl-in`) | — | `1.32em` | `1.05` | `0.02em` | Stacked labels |
| Preloader copy (`.gl-copy`) | — | `1.83em` | `1` | — | — |
| Preloader progress | Mono | `clamp(13px, 1.6vmin, 22px)` | — | `0.06em` | `000%`–`100%` |
| Nav/menu pills (`.hb-word`) | `Silkscreen` | `calc(var(--hb-r) * 0.3)` (`--hb-r: clamp(26px, 3.25vw, 44px)`) | `1` | `0.04em` | `.is-symbol`: `calc(var(--hb-r) * 0.5)`, tracking `0` |
| Eyes pill (`.fb`) | `Silkscreen` | `calc(var(--fb-r, var(--hb-r)) * 0.44)` | — | — | — |
| CODE pill (`.ec-word`) | `Silkscreen` | `calc(var(--ec-r) * var(--ec-text, 0.32))` | — | `0.04em` | — |
| CODE box mini badge (`.ec-sq`) | `Departure Mono` | `calc(var(--ec-sq, 16px) * 0.62)` | `1` | — | — |
| Dark mode tooltip (`.db-say`) | `Silkscreen` | `var(--db-text, 13px)` | `1` | `0.04em` | Weight `400` |
| Wordmark & Plate (`.fw`, `.pl-text`) | `Silkscreen` | `calc(var(--h) * 0.194)` (`--h: clamp(46px, 4.75vw, 96px)`) | `1.02` | `0.02em` | `.pl-text` `* var(--pl-text, 1)` |
| Year (`.fw-year`) | `Departure Mono` | `clamp(11px, 1.02vw, 21px)` | `1.17` | — | `uppercase` |
| Coordinates (`.fw-num`) | `Departure Mono` | `calc(clamp(11px, 1.12vw, 21px) * var(--fw-num-size, 1))` | `1.2` | — | `font-variant-numeric: tabular-nums` |
| Scroll hint (`.hn`) | `Departure Mono` | `clamp(11px, 1.12vw, 21px)` | `1` | `0.02em` | — |
| CODE modal body | `Departure Mono` | `calc(clamp(12px, 1vw, 21px) * var(--ec-size, 1))` | `1.35` | `0.05em` | `uppercase` |
| CODE modal title (`.ec-title`) | `Departure Mono` | `1.5em` | `1.15` | `0.07em` | — |
| CODE modal note (`.ec-note`) | `Departure Mono` | `0.8em` | — | `0.08em` | — |
| CODE input boxes (`.ec-box`) | `Departure Mono` | `1.75em` (`1.72em × 2em`) | — | — | 5 single-char slots |
| Token footer (`.tk-foot`) | `Departure Mono` | `calc(clamp(11.5px, 0.92vw, 19px) * var(--ec-size, 1))` | — | — | `h2` `1.35em`, `.tk-small` `0.68em`, `.tk-other` `0.72em` |
| Wheel SVG word (`.wh`) | `Silkscreen` | `3.9px` (SVG coords) | — | `0.03em` | `paint-order: stroke; stroke: var(--wh-yellow); stroke-width: 1.5px; stroke-linejoin: round;` |
| Wheel title (`.wh-title`) | `Departure Mono` | `clamp(9px, 0.76vw, 15px)` | `1` | `0.42em` | Wide tracked caption |
| Stage name (`.sg-name`) | `Departure Mono` | `24px` | `1` | `0.06em` | — |
| Stage footer (`.sg-foot`) | `Departure Mono` | `max(8px, calc(0.05 * var(--sg-r)))` | `1.34` | `0.01em` | `.sg-code` `700` / `0.05em`; `.sg-tiny` `0.62em` / `1.2` / `0.06em`; `.sg.is-small` `10px` |
| Goo gauge number (`.gg-n`) | `Silkscreen` | `13px` | `1` | — | — |
| Keychain & Bag (`.kc`, `.bg-swing`) | `Departure Mono` | `clamp(11px, 1.02vw, 21px)` | `1.5` | `0.02em` | `uppercase` |
| Receipt print lines (`.pr-line`) | `Departure Mono` | — | `1` | `0.02em` | Tight ASCII art rows |
| Bible bar (`.fd-bar`) | `Departure Mono` | `clamp(11px, 0.82vw, 15px)` | `1` | `0.12em` | `.fd-btn` `clamp(12px, 0.86vw, 16px)` |
| Info crawl column (`.nf-col`) | — | `calc(var(--w) / 16.4)` (`--w: min(calc(var(--nf-r) * 1.42), calc(100vw - 32px))`) | `1.4` | — | `-webkit-text-stroke: 0.03em var(--nf-ink)`; `.is-calm` `calc(var(--w) / 21)`; `.nf-again` `clamp(11px, 1.02vw, 21px)/1.5` |

- **Text scramble cell geometry:** `.gl-ch`, `.fw-ch` (`display: inline-block; overflow: hidden; height: 1.2em;`).

## 3. Color Tokens & Themes

### Loader (`loader.css`)
```css
--gl-bg: #0f0f0f;
--gl-ink: #f4f4f2;
--gl-text: #9c9c98;
--gl-line: #2c2c2c;
/* Rings: rgba(255,255,255,0.075) | Planet: rgba(255,255,255,0.26) | Planet-ring: rgba(255,255,255,0.22) | Dot: rgba(255,255,255,0.3) */
```

### Hero Default (`landing.css`, `words.css`, `cross.css`, `home.css`, `face.css`, `enter.css`, `ground.css`)
- Base: `--fz-dark: #1C1C1C;`, `body { background: #1C1C1C; }`, `--g-dark: 28, 28, 28;`, `--mark-c: #2B2B2B;`.
- **Frosted sheet (`.fz-frost`):** vertical `#78D4B6 → #66C6B0 → #5AB9AF → #55B0B2 → #58B1B5` + radial rim `rgba(58,172,120,0) → rgba(58,172,120,0.15) → rgba(40,150,100,0.40)`.
- **Vignette (`.fz-vig`):** `rgba(24,128,84,0) → rgba(22,120,78,0.40) → rgba(18,104,66,0.85) → rgb(16,86,55) → rgb(18,62,44) → rgb(23,46,37) → rgb(27,33,30) → #1C1C1C`.
- **Accents & UI ink:** `--fw-yellow: #DCFF00; --fw-grey: #AFB0B1; --fx-yellow: #DCFF00; --hb-ink: #1C1C1C; --hb-plain: #DADADA; --hb-eye-line: #FFFFFF; --hb-eye-dot: #DDFF00; --fb-plain: #AFB0B1; --fb-ink: #1D1D1D; --ec-plain: #DCFF00; --ec-ink: #1D1D1D;`.
- **Organic button wash (`home.js`):** `['#2EB9FF', '#0599F5', '#014893', '#1D1D1D']`.
- **Device frosted wash (`device.js`):** `wash: 0.5`, `washColor: '#0C86BC'`.

### CODE Modal (`enter.css`)
- `--ec-yellow: #DCFF00; --ec-grey: #AFB0B1; --ec-dark: #1C1C1C;`
- Veil: `rgba(20, 20, 20, var(--ec-dim, 0.5))`
- Card: `rgba(24, 24, 24, 0.84)`, border `rgba(175, 176, 177, 0.26)`, box border `rgba(175, 176, 177, 0.5)`.

### Dark / CAD Wireframe & Pale Modes (`dark.css`, `dark.js`, `hue.css`, `keychain.css`, `print.css`, `wheel.css`)
- Dark: `page: '#1C1C1C'`, `white: '#FFFFFF'`, `ink: '#1D1D1D'`, `wash: ['#A6A7A8', '#7C7D7E', '#5C5D5E', '#3E3E3F']`, `code.fill: '#DCFF00'`.
- `--db-plain: #AFB0B1;` (`hover` `#FFFFFF`), `.fz.is-dark :focus-visible { outline-color: #FFFFFF; }`, `.fz.is-dark ~ .kc { --kc-ink: #FFFFFF; }` (default `--kc-ink: #AFB0B1;`).
- Hue ends: `['#1E9BF0', '#A6DBAA']`, `ink: '#1C1C1C'`.
- Leaf/Light page vars: `--lf-page: #F3F1EC; --lf-ink: #1C1C1C; --lf-wheel: #D6D3CD;` (`.fz.on-leaf .fx { color: var(--lf-ink, #1C1C1C); }`).
- Pale cursor switches: `.fz.on-pale .fx`, `.fz.nf-pale .fx`, `.fz.on-print .fx` → `color: #1C1C1C;`.

### Plate 03 Wheel, Stage & Goo Gauge (`wheel.css`, `stage.css`, `goo.css`)
- `--wh-paper: #D9CFBA; --wh-blob: 30, 32, 38; --wh-ink: #161616; --wh-yellow: #DCFF00; --wh-tone: #1C1C1C; --wh-red: #E5202E; --wh-green: #0A8F4D; --wh-blue: #1E9BF0; --wh-grey: #AFB0B1; --wh-pill: #676756; --wh-inner: #F0EEED; --wh-over: rgba(22, 22, 22, 1);`
- Stage: `--sg-ink: #FFFFFF; --sg-yellow: #DCFF00; --sg-pill: #D9CFBA; --sg-dark: #1C1C1C; --sg-line: #AFB0B1;`, `colour: '#F0262A'`, `nightDeep: '#0F0F0F'`.
- Goo gauge: `--gg-ink: #AFB0B1; --gg-red: #F0262A;`.

### Plate 04–05 Bag, Print, Field/Bible & Info (`bag.css`, `print.css`, `field.css`, `info.css`)
- Bag: `--bg-ink: #FFFFFF;`, fade `rgba(28,28,28,0.86) → 0.74 → 0.3 → 0`, button `rgba(28,28,28,0.55)`.
- Print: `--pr-red: #F0262A; --pr-dark: #3A3A3B;`, receipt `paper: '#F8F7F3'`, `print: '#141414'`.
- Field/Bible: `--fd-white: #FFFFFF; --fd-grey: #AFB0B1; --fd-dark: #1C1C1C;` (`.fd.is-plain { background: #1C1C1C; }`).
- Info lens (day): `--nf-ink: #1C1C1C; --nf-a: #EAF1E4; --nf-b: #E1EBDA; --nf-c: #D6E2CE; --nf-1..7: 190,208,182 .. 35,37,34;`.
- Info lens (night `.nf.is-night`): `--nf-a: #F6F4F0; --nf-b: #F3F1EC; --nf-c: #E9E6E0; --nf-1..7: 214,211,205 .. 36,36,35;`.

### Cursor Trail & Stamp Palette (`cursor.js`)
`['#FF4354', '#35B4FF', '#2BE38A', '#FFFFFF', '#D99E0B', '#ED3572', '#24A0C4']` (filters out colors within Euclidean RGB distance `<= 85` of underlying surface).

## 4. Exact Z-Index Layer Stack

| Z-Index | Layers |
| --- | --- |
| `0` | `.gl-bg` (loader rings) |
| `1` | `.fz-ground`, `.gl-core` (inside loader), `.fz.is-third .fz-lens` |
| `2` | `.fz-stage`, `.fz-device`, `.fz-lens`, `.wh-behind`, `.pr`, `.fd-ink` |
| `3` | `.fz-strip`, `.kc` (`position: fixed`) |
| `4` | `.fz-vig`, `.fz-bubbles`, `.wh`, `.sg`, `.gg`, `.fd` |
| `5` | `.hb`, `.fb`, `.ec`, `.db`, `.fw` |
| `6` | `.fz-grain`, `.hb.is-open` |
| `7` | `.ec-veil`, `.ec-chroma`, `.ec-dots`, `.ec-pop`, `.hu`, `.hn`, `.nf` |
| `8` | `.fx`, `.fc-trail`, `.fc-prints`, `.fz.nf-on .hb` |
| `9999` | `.gl` (preloader overlay) |

## 5. Viewport & Responsive Layout Rules
- `html, body`: `margin: 0; padding: 0; height: 100%; overflow: hidden; background: #1C1C1C;` (virtual scroll stages only — keep normal scrolling in app forms).
- `html.sc-on { overflow: hidden; overscroll-behavior: none; }`
- `.fz`: `height: 100vh; height: 100dvh; overflow: hidden;`
- `@supports (height: 1dvh) { --lens-r: min(53.4dvh, 40vw); }`
- Portrait: `@media (max-aspect-ratio: 4/5) { --lens-r: 62vw; }`
