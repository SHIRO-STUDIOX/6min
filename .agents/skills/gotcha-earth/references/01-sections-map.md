# 01 — Complete Site Sections & Source Module Inventory

Verified inventory of `https://www.gotcha.earth/` ("GOTCHA.").

## 1. All 29 Stylesheets Loaded

`loader.css`, `landing.css`, `strip.css`, `home.css`, `face.css`, `bubbles.css`, `words.css`, `cross.css`, `ground.css`, `bar.css`, `enter.css`, `token.css`, `dark.css`, `type.css`, `hue.css`, `hint.css`, `pass.css`, `keychain.css`, `plate.css`, `mark.css`, `ticks.css`, `wheel.css`, `goo.css`, `stage.css`, `print.css`, `field.css`, `cursor.css`, `bag.css`, `info.css`.

## 2. All 30 JavaScript Modules Inspected

`loader.js`, `landing.js`, `device.js`, `eyes/eyes-worker.js` (imports `eyes-engine.js`, `eyes-data.js`), `home.js`, `face.js`, `enter.js`, `dark.js`, `goo.js`, `type.js`, `words.js`, `cursor.js`, `cross.js`, `pass.js`, `plate.js`, `wheel.js`, `stage.js`, `ticks.js`, `hue.js`, `sound.js`, `bubbles.js`, `strip.js`, `print.js`, `keychain.js`, `field.js`, `bible.js`, `bag.js`, `info.js`, `mark.js`, `ground.js`. *(Note: `scroll.js` returned `404` and was replaced by `pass.js`.)*

## 3. Section-by-Section Anatomy

### Preloader (`loader.css` / `loader.js`)
- Full-screen dark orbital SVG preloader (`000%`–`100%` progressbar).
- Rotating `.gl-orbit` / counter-rotating `.gl-upright` rings (`60s linear infinite`).
- Scrambled geometric reveal copy: `"THE YEAR OF THE GOTCHA."`, `"由人类驱动的科技"`, `"DESIGNED BY JESS WISEMAN"`, `"ENGINEERED BY WORK LOUDER."`, `"EST. 2026"`.
- Hidden GPU benchmark runs here to pre-assign `.fz-weak` / `.fz-weak2`.

### `PLATE 01/05` — Hero & Reactive Character
- Teal-green grainy vignette with subtle contour line art.
- Centered WebGL 2.5D glowing character (`canvas#device.fz-device`, `device/device.webp`, `device/device-map.png`, `eyes/eyes.png` + `eyes-worker.js`).
- Neon lime-yellow `"GOTCHA."` wordmark + dots + emblem (`words.js`) + dual-canvas barcode strip (`.fz-strip`, `strip.js`).
- Rising cursor-reactive outline bubbles (`canvas.fz-bubbles`, `bubbles.js`).
- Opening iris vignette reveal (`fzIris`).

### Persistent Top Controls & Modals (`home.js`, `face.js`, `dark.js`, `enter.js`, `hue.js`)
- **Top-left Menu (`.hb` / `.hb-ink`):** Expands gooey metaball cluster (`SHOP`, home icon, `INFO`), setting `aria-expanded="true"` and `.hb.is-open`.
- **Top-center `"Change the eyes"` (`.fb` / `.fb-ink`):** Cycles eye expression presets (`eyes.png`, `eyes-cross.png`, `eyes-big-eyes.png`, `eyes-wing.png`, `eyes-lash.png`).
- **Top-right `"Dark mode"` (`.db` / `.db-ink`):** Toggles `aria-pressed="true"`, `has-cross`, and `on-leaf` on `<main>`, morphing hero into `#1C1C1C` CAD wireframe with neon yellow accents + periodic speech bubble (`say`).
- **Bottom-center `"Colours of this page"` (`.hu` / `.hu-hit`):** Scrubs hue palette via baked `8×1024` LUT wave (`hue.js`).
- **`"(•-•)CODE(•-•)"` pill (`.ec` / `.ec-ink`):** Opens backdrop-blurred modal (`.ec-pop.is-on`) with `#ec-split` chromatic aberration, pre-rendered WebP frame sequence (`frames/rock_000..071+.webp`), 5-box code input, email field, and `CLAIM` button.

### `PLATE 02/05` — Scan & Keychain (`pass.js`, `keychain.js`)
- Blurred X-ray silhouette with 4 diagonal color tick marks and corner registration marks.
- Virtual magnet scroll (`pass.js`), organic hand tremor, frosted hand overlay (`keychain/hand.webp`, 16 film frames).
- Canvas 2D CAD bounding-box + eyedropper color picker + local focus-drift blur overlay (`keychain.js`).

### `PLATE 03/05` (`is-third`) — Wheel & Evolution Stages (`wheel.js`, `stage.js`, `goo.js`, `ticks.js`)
- Centered blurred lens/wheel (`"The wheel"`, `"EVOLUTIONS"`) with ink emblem and radial colored ticks.
- 3 stages: `['INFANT', 'MIMICS', 'FRAGILE']`, `['JUNIOR', 'SETTLES', 'TOUGHER']`, `['MATURE', 'YOURS', 'HARDY']`.
- Glowing red creature + `"Which stage of growing up"` (`Stage 1 of 3`–`Stage 3 of 3`).
- Curved polar-coordinate SDF metaball slider (`goo.js`) and 4-corner focus ticks (`ticks.js`).

### `PLATE 04/05` (`is-fourth`) — Fisheye Grid, Bible & Keychain Bag (`field.js`, `bible.js`, `bag.js`)
- WebGL fisheye halftone dot grid warped around a red dot mark (`#F0262A`) with finger-drag overlay (`field/hand-finger.webp`).
- `"Open the GOTCHA Bible"` interactive 10-page book viewer (`01/10`, `field/bible/`).
- `"GOTCHA ACCESSORY"` / `"GOTCHA HOUSING"` keychain card (`.kc`) and animated line-art bag (`howto/art.json`, `bag.js`).

### `PLATE 05/05` (`is-fifth`) — Thermal Receipt & Info (`print.js`, `info.js`)
- Grainy light surface with red top slot (`"SCROLL TO PRINT ME"`).
- Green die-cut frame (`"GOTCHA GANG 2027"`) tilting toward pointer with shine pass.
- Scroll-printed ASCII-art thermal receipt (`"TECH POWERED BY HUMANS"`) and red footer (`"IN GOTCHA WE TRUST. WITH ❤️ FROM THE GOTCHA TEAM"`).
- Star Wars-style `39°` progressive-blur Info crawl over a 150-star + moon Canvas 2D sky (`info.js`).

### Global Persistent Systems
- **Microscope plate indicator (`plate.js`):** Bottom-right SVG slide tracker (`PLATE 01/05` → `05/05`, `OUT = 0.42`).
- **Corner logo docking (`mark.js`):** Translates/scales bottom-left logo across scroll into a fixed left-edge watermark.
- **Background grid lens (`ground.js`):** `.fz-lens` Canvas 2D turning grid dots into crosses under pointer.
- **Custom cursor, swipe trail & click stamps (`cross.js`, `cursor.js`).**
- **Micro-audio WebAudio cue system (`sound.js`):** `sounds/click.mp3`, `close.mp3`, `hover.mp3`, `tick.mp3`, `switch.mp3`.
- **DOM Counts Observed:** `31` `<canvas>`, `92` inline `<svg>`, `1` `<svg><filter>` (`#ec-split`), `0` `<video>`, `0` `<iframe>`, `786` dynamic inline `style` attributes.
