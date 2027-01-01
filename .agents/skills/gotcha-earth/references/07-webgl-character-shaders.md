# 07 — 2.5D Depth-Map Character, Eyes Worker, Hue LUT Wave & CAD Wireframe

Extracted verbatim from `device.js` (`94 KB`), `eyes/eyes-worker.js` (`14 KB`), `hue.js`, `dark.js`, and `landing.js`.

## 1. Real WebGL 2.5D Depth-Map Mesh (`device.js`)

Replaces Three.js and heavy `.glb` 3D models with **1 flat image (`device.webp`) + 1 dual-channel map (`device-map.png`)**:
- **Triangle grid:** `GX = 128, GY = 86` (`64 × 43` via `fewBuf` on `.fz-weak`).
- **`device-map.png` channel packing:**
  - **Red channel (`r`) = Z-depth relief**, sampled via CPU 2D canvas `getImageData` with bilinear interpolation:
    ```js
    const INFO = {
      aspect: 1.4815,
      zMin: 0.0373,
      zMax: 0.1118,
      screen: { x0: 0.205, y0: 0.2267, x1: 0.7745, y1: 0.7578 },
    };
    verts[n++] = u - 0.5;
    verts[n++] = (0.5 - v) / INFO.aspect;
    verts[n++] = INFO.zMin + (r / 255) * (INFO.zMax - INFO.zMin);
    verts[n++] = u;
    verts[n++] = v;
    ```
  - **Green channel (`g`) = LED screen mask**, clipping live eyes & unlit LED dots to the glass area in `FRAG`:
    ```glsl
    float scr = texture2D(uMap, vUv).g;
    vec2 g = (vUv - uScreen.xy) / (uScreen.zw - uScreen.xy) * uGrid;
    bool onScreen = scr > 0.02 && g.x > 0.0 && g.y > 0.0 && g.x < uGrid.x && g.y < uGrid.y;
    float edge = smoothstep(0.05, 0.6, scr);
    ```
- **Vertex rotation & perspective projection (`VERT`):**
  ```glsl
  attribute vec3 aPos; attribute vec2 aUv;
  uniform mat3 uRot; uniform vec2 uScale; uniform float uCam;
  varying vec2 vUv;
  void main() {
    vec3 p = uRot * aPos;
    float w = uCam - p.z;
    gl_Position = vec4(p.x * uScale.x * uCam, p.y * uScale.y * uCam, -p.z * 2.0 * w, w);
    vUv = aUv;
  }
  ```

## 2. Mouse-Tracking Spring, Parallax & Click Hit-Test (`landing.js`)

- `CONFIG.turn`: `yaw: 18°`, `pitch: 12°`, `follow: 0.11s`, `parallax: 14px` (at `1440px` width).
- Critically damped spring (`w = 1.6 / Math.max(0.04, Tn.follow)`) layered onto ambient sine float (`drift: 0.03`, `bob: 0.045`, `tilt: 6°`, `roll: 2.5°`).
- Parallax moves device opposite cursor: `dx -= c.x * depth; dy -= c.y * depth * 0.6;`.
- **Ellipse hit-test:** `dx * dx + dy * dy < 1` (`r.width * 0.44`, `r.height * 0.45`), toggling `.fz-over-device`.
- **Click vs double-click:** waits `CONFIG.eyes.doubleClick` (`260ms`) — single click = `dev.nextDesign()`, double click = `dev.playEmote()`.

## 3. Off-Main-Thread Eyes Engine (`eyes/eyes-worker.js`)

- Runs `self.GotchaFace.FaceEngine` (`importScripts('eyes-engine.js', 'eyes-data.js')`) in a dedicated Web Worker.
- Sequentially fetches `eyes-cross.png`, `eyes-big-eyes.png`, `eyes-wing.png`, `eyes-lash.png` (+ younger `ages` variants) via `fetch → createImageBitmap → OffscreenCanvas (MAX = 768)`.
- Builds rigs with `rigFrom(...)` and `closeSeam(...)` (`SEAM = 0.3` overlap for joined designs like `Lash`).
- Handles messages: `init`, `look`, `design`, `play`, `kick`, `run`, `ages`, `age`.
- Outputs low-res LED framebuffer (`cols: 76 × rows`, `cols * rows * 4` bytes RGBA) at `30fps` (bursts to `~60fps` on `look` when `performance.now() - last > 12ms`), posted to main thread as `uEyes` texture.
- Eye tracking physics: `eyeTravel: 5.5`, `pupilTravel: 3.6`, `speed: 9`, `damping: 0.85`, `lag: 0.2`.

## 4. Multi-Pass Blur, Bokeh & `FINAL_FRAG` Post-Processing (`device.js`)

1. **Body stream:** blurred into 4 mip levels (`uB0`–`uB3`) via `BLUR_FRAG`.
2. **LED lights stream (`uPart > 0.5`):** blurred via `BOKEH_FRAG` into ring/halo/glow targets (`uEye`, `uHalo`, `uSoft`).
3. **`FINAL_FRAG`:**
   - Warps focus using two drifting value-noise clouds (`n1`, `n2`).
   - Lifts dark tones with screen-blended wash: `col = 1.0 - (1.0 - col) * (1.0 - uWashCol * uWash)` (`wash: 0.5`, `washColor: '#0C86BC'`).
   - Reveals unlit LED grid patches (`uGridAmt`) + composites DOF bokeh rings (`uEyeCol`, `uEyeCore`, `uHotCol`, `uHotCore`).
   - Applies vignette, radial-faded `256×256` 24fps overlay film grain (`reach: 1.15` radii via `1.0 - smoothstep(uGrain.y - 0.15, uGrain.y, length(pr))`), `1.5 / 255.0` anti-banding dither, and transparent outside vignette (`uPage.w > 1.0`) when `.fz-ground` sits underneath.

## 5. Baked `8×1024` LUT Hue Wave (`hue.js`, `device.js`)

- Pre-bakes all 4 color ramps (`vignette`, `frostDown`, `frostRound`, `dye`) into one `8 × 1024` RGBA lookup texture (`uRamp`, 2 rows per ramp: default vs target).
- `CONFIG`: `time: 1.5s`, `soft: 0.34`, `look: 'a'`, `place: 'under'`, `scale: 1.08`, `soft2: [4.2, 1.1]`, `ends: ['#1E9BF0', '#A6DBAA']`, `ink: '#1C1C1C'`, `rim: [0.982, 0.984]`, `lines: [0.90, 1.03]`, `nudge: [3.2, 38]s`.
- Wave radius: `wave.far = (run * run * (3 - 2 * run) * 0.6 + run * 0.4) * (far + wave.soft)`.
- Organic GLSL edge wobble (`#ifndef LEAN`):
  ```glsl
  far *= 1.0 + 0.045 * sin(a * 5.0 + far * 0.004) + 0.025 * sin(a * 12.0 - far * 0.007);
  ```
- `DYE_AT` preserves cyan LED eye brightness while compressing body highlights (`0.4 + (l - 0.4) * 0.48`).

## 6. CAD Wireframe Dark Mode Sweep (`dark.js`, `device.js`)

- `CONFIG`: `page: '#1C1C1C'`, `white: '#FFFFFF'`, `ink: '#1D1D1D'`, `wash: ['#A6A7A8', '#7C7D7E', '#5C5D5E', '#3E3E3F']`, `device: { line: 1.1, strength: 0.82, eyes: 1, depth: 1 }`, `code: { fill: '#DCFF00' }`, `strip: { glow: 0 }`, `bubbles: { opacity: 0.4, line: 1.7 }`, `wave: { time: 1.5, soft: 0.34, draw: 1.5 }`.
- Sweeps via `WAVE` into `DARK_FRAG` (monochrome noise grain) + `LINE_VERT`/`LINE_FRAG`, rendering `OUTLINE` and `FRONT` point arrays as depth-separated thin WebGL ribbon meshes progressively drawn over `draw: 1.5s`:
  `1.0 - smoothstep(uLine.w - 0.07, uLine.w, vHow.x)`.
