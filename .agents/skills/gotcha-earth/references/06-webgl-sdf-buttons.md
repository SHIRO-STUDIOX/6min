# 06 — WebGL SDF Metaball Ink Buttons & Curved Arc Slider

Extracted verbatim from `home.js`, `face.js`, `enter.js`, `dark.js`, and `goo.js` on `https://www.gotcha.earth/`.

## 1. Architecture: Dedicated Tiny Canvas Per Button Group

`gotcha.earth` does **not** use CSS `filter: blur()+contrast()` or SVG `<filter>` gooey tricks for buttons. Each button group owns a dedicated tiny `<canvas>` right behind its crisp clickable DOM labels:
- `.hb-ink`: `220×232` (Menu cluster)
- `.fb-ink`: `308×97` (Eyes expression pill)
- `.ec-ink`: `312×188` (`CODE` pill + side buds)
- `.db-ink`: `151×145` (Dark mode button + speech bubble)

## 2. Core GLSL 2D SDF Primitives (Verbatim)

```glsl
// Horizontal stadium / rounded capsule SDF
float pill(vec2 p, vec4 b) {
  if (b.w < 0.3) return 1e4;
  vec2 q = abs(p - b.xy) - vec2(max(b.z - b.w, 0.), 0.);
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - b.w;
}

// Oriented line segment / liquid bridge capsule SDF
float seg(vec2 p, vec4 l, float r) {
  if (r < 0.2) return 1e4;
  vec2 pa = p - l.xy, ba = l.zw - l.xy;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.);
  return length(pa - ba * h) - r;
}

// Polynomial smooth-minimum (organic metaball liquid melt)
float melt(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * 0.25;
}
```

### Cursor Soft-Edge Blur, Cutout Bar & Drifting Organic Wash (`home.js`)
```glsl
// Soft anti-aliased edge that melts near cursor
float near = length(uMouse - p) / uReach;
float m = uWash * smoothstep(1., 0.45, near);
float edge = mix(0.7, max(0.7, uBlur), m);
float a = smoothstep(edge, -edge, d);

// Cutout negative-space eye bar inside the SDF
a *= smoothstep(-0.7, 0.7, seg(p, uBar, uBarR));

// Drifting organic multi-color pool wash
// Palette: uC0..uC3 = ['#2EB9FF', '#0599F5', '#014893', '#1D1D1D']
// strength: 0.96, reach: 1.9, blur: 0.29, time: 0.45
float w = 0.5 + 0.25 * (
  sin(p.x * 0.043 + uTime * 0.8 + 1.6 * sin(p.y * 0.031 + uTime * 0.5)) +
  cos(p.y * 0.049 - uTime * 0.6 + 1.3 * sin(p.x * 0.027 - uTime * 0.4))
);
```

## 3. Button Choreography & Constants

- **Menu (`home.js`):** sub-stepped spring `n = 3`, `stagger: 0.085s`, `pop: 150`, `settle: 15`, `swell: 0.14`, `neck: 0.17`, `goo: 0.34`, `item: 0.5`, `pad: 0.5`. Eye tracking: `travel: 0.09`, `dotTravel: 0.06`, `range: 9`, `speed: 3.2`, `damping: 0.45`, `lag: 0.6`. Click spin: `turns: 1`, `spin: 1.3`, `wobble: 0.5`, `rock: 5`.
- **Dark-Mode Speech Bubble (`dark.js` `say`):** `first: 45s` (`?clickme`: `3s`/`7s`), `every: [2.5, 3.5]min`, `stay: 6s`; `swell` spring `k = 240, c = 17`, `flap` spring `k = 210, c = 8.5`; wobble `sin(t * speed + from)` across 3 blobs + `linkR[0]`.
- **`CODE` Pill & Bud (`enter.js`):** 3-part pill + eye ends + `drop` bud (`close: 240ms`). Opening modal drives `#ec-split` SVG `feOffset dx` chromatic aberration and `--ec-blur: 14px` veil.

## 4. Polar-Arc Curved Goo Slider (`goo.js`)

Maps Cartesian fragment coords into polar arc coordinates around the evolution wheel circumference before running the exact same SDF melt math:
```glsl
vec2 p = vec2((atan(w.y, w.x) - uCurve.y) * uCurve.x, length(w) - uCurve.x);
```
- Constants: `out: 1.145`, `step: 22.5°`, `size: [0.05, 0.061, 0.073]`, `magnet: 0.3`, `stretch: 0.62`, `neck: 0.36`, `goo: 0.75`, `spring: 95`, `settle: 12.5`, `swell: 0.12`, `line: 1.3`, `dot: 3`, `ink: '#AFB0B1'`, `faint: 0.6`.
- Uses two-point spring (`head` + `tail`) sub-stepped `n = 4` (`h = dt / 4`).

## 5. Lightweight Canvas 2D SDF Fallback (Zero WebGL Context Usage)

When building a single splitting pill (e.g. SHISH's `components/atoms/liquid-split-select.tsx`), evaluate `sdHorizontalCapsule` + `smin` directly into a small `ImageData` buffer (`~360×78px`):
- `~0.15ms/frame`, 60–120fps on iOS Safari & Android Chrome.
- Zero `ctx.filter`, zero SVG blur, zero WebGL context slot consumed.
- Renders both frosted fill and unified outer rim outline (`1.6px`) flowing seamlessly around the liquid bridge.
- Stops `rAF` immediately when settled (`0%` idle CPU).
