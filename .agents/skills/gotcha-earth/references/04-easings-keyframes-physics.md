# 04 — Easing Curves, Keyframes, Springs & Virtual Scroll Physics

Extracted verbatim from `https://www.gotcha.earth/`.

## 1. All 14 Unique `cubic-bezier(...)` Curves

| Curve | Duration | Usage | Character |
| --- | --- | --- | --- |
| `cubic-bezier(0.65, 0, 0.2, 1)` | `2s` (delay `0.2s`) | `landing.css` (`fzIris`) | Dramatic iris open |
| `cubic-bezier(0.34, 1.56, 0.64, 1)` | `0.3s` | `cross.css` (`.fx-ring`, `.fx-dot`) | Crisp spring overshoot |
| `cubic-bezier(0.2, 1.4, 0.4, 1)` | `0.3s` | `words.css` (`fw-pip-in`) | Snappy dot pop |
| `cubic-bezier(0.2, 1.35, 0.4, 1)` | `0.5s` | `enter.css` (`.ec-pop.is-on .ec-card`) | Cushioned modal pop |
| `cubic-bezier(0.6, 0, 0.2, 1)` | `0.55s` | `keychain.css` (`.kc-pill::before` `clip-path`) | Editorial wipe |
| `cubic-bezier(0.3, 1.5, 0.5, 1)` | `0.9s` (`+0.12s` stagger) | `keychain.css` (`.kc-marks svg`) | Bouncy marks |
| `cubic-bezier(0.3, 1.55, 0.5, 1)` | `0.55s` (delay `0.75s`) | `stage.css` (`.sg.is-here .sg-dot`) | Playful delayed land |
| `cubic-bezier(0.3, 1.6, 0.5, 1)` | `0.45s` (`* 0.045s` stagger) | `stage.css` (`.sg-btn`, `.sg-eye` `0.35s`) | Energetic tactile buttons |
| `cubic-bezier(0.25, 0.85, 0.25, 1)` | `0.42s` | `stage.css` (`.sg-at`) | Smooth damped glide |
| `cubic-bezier(0.3, 1.9, 0.5, 1)` | `0.5s` / `0.35s` | `print.css` (`.pr-heart`, delay `0.62s`), `field.css` (`.fd-btn`, `scale: 1.13`) | Exaggerated elastic pop |
| `cubic-bezier(0.2, 0.7, 0.3, 1)` | `calc(var(--fc-stay, 1.6s) * 0.5)` | `cursor.css` (`fc-mark`) | Crisp stamp impact |
| `cubic-bezier(0.25, 0.46, 0.45, 0.94)` | `var(--du, 0.6s)` | `bag.css` (`.bg-fig.is-in .bg-l` stroke draw) | Smooth pen draw |
| `cubic-bezier(0.2, 0.8, 0.2, 1)` | `0.9s` | `info.css` (`.nf.is-in .nf-lens`) | Cinematic decel settle |
| `cubic-bezier(0.3, 0.9, 0.3, 1)` | `0.6s` | `info.css` (`.nf-again svg`) | Clean mechanical spin |

**Transition durations inventory:** `0.01s`, `0.1s`, `0.14s`, `0.15s`, `0.16s`, `0.18s`, `0.2s`, `0.25s`, `0.28s`, `0.3s`, `0.35s`, `0.4s`, `0.42s`, `0.45s`, `0.5s`, `0.55s`, `0.6s`, `0.7s`, `0.8s`, `0.9s`, `1.1s`, `1.6s`, `2.2s` (visibility delays: `0.6s` on `.hb`, `0.7s` on `.gl`, `2.2s` on `.ec-card`).

## 2. All 18 `@keyframes` Rules

1. `gl-orbit` (`loader.css`): `rotate(var(--from, 0deg)) → rotate(calc(var(--from, 0deg) + 360deg))` (`var(--t, 60s) linear infinite`)
2. `gl-upright` (`loader.css`): `rotate(calc(var(--from, 0deg) * -1)) → rotate(calc(var(--from, 0deg) * -1 - 360deg))` (`var(--t, 60s) linear infinite`)
3. `fzIris` (`landing.css`): `--vig-r: calc(var(--lens-r) * var(--vig-start)) → var(--lens-r)` (`2s cubic-bezier(0.65, 0, 0.2, 1) 0.2s both`)
4. `fw-pip-in` (`words.css`): `scale(0) opacity(0) → scale(1) opacity(1)` (`0.3s cubic-bezier(0.2, 1.4, 0.4, 1) both`)
5. `fw-pip-beat` (`words.css`): `opacity: 1 → 0.45` (`0.7s ease-in-out 0.3s infinite alternate`)
6. `gb-a` / `gb-b` / `gb-c` (`bar.css`): `translateX` + `scaleX(1 ↔ 0.94..0.97)` across `4.7s–8.3s ease-in-out infinite alternate` (delays `-2s`, `-3s`)
7. `ec-caret` (`enter.css`): `0% opacity:1, 50% opacity:0` (`1.05s steps(1) infinite`)
8. `ec-shake` (`enter.css`): `0%,100% none; 18% -0.45em; 38% +0.4em; 58% -0.25em; 78% +0.14em` (`0.42s ease`)
9. `hn-nod` (`hint.css`): `0%,100% translate(0, 0); 50% translate(0, 0.36em)` (`2.2s ease-in-out infinite`)
10. `pr-nod` (`print.css`): `0%,100% translate(0, 0); 50% translate(0, 0.42em)` (`2.2s ease-in-out infinite`)
11. `pr-beat` (`print.css`): `0%,46%,100% scale:1; 11% calc(1 + 0.17 * var(--pr-beat)); 21% calc(1 + 0.03 * var(--pr-beat)); 31% calc(1 + 0.11 * var(--pr-beat))` (`1.9s ease-in-out 1.4s infinite`)
12. `sgLine` (`stage.css`): `from { background: var(--sg-pill); }` (`0.18s ease`)
13. `sgPill` (`stage.css`): `from { background: var(--sg-line); }` (`0.5s ease`)
14. `whLand` (`wheel.css`): `0% { fill: #FFFFFF; } 100% { fill: var(--wh-yellow); }` (`0.5s ease-out`)
15. `fc-mark` (`cursor.css`): `0% opacity:0 scale(1.45); 16% opacity:1 scale(0.92); 34% opacity:1 scale(1); 100% opacity:0 scale(1)` (`calc(var(--fc-stay, 1.6s) * 0.5) cubic-bezier(0.2, 0.7, 0.3, 1) both`)
16. `fc-ink` (`cursor.css`): `0% opacity:0 scale(0.8); 14% opacity:0.85 scale(1); 45% opacity:0.75 scale(1.08); 100% opacity:0 scale(1.3)` (`var(--fc-stay, 1.6s) ease-out both`)
17. `bg-nudge` (`bag.css`): `0%,84%,100% rotate(0deg); 88% rotate(12deg); 92% rotate(-7deg); 96% rotate(3deg)` (`6.5s ease-in-out infinite`)
18. `bg-rock` (`bag.css`): `0%,100% translateX(-0.14em); 50% translateX(0.14em)` (`1.11s ease-in-out infinite`)

## 3. Sub-Stepped Spring Integration (`n = 3` or `4`)

Prevents spring blow-ups on low-FPS phones or tab switches by splitting clamped `dt <= 0.032` into sub-steps:
```js
function stepSpring(state, target, k, c, dt, n = 3) {
  const h = Math.min(0.032, dt) / n;
  for (let i = 0; i < n; i++) {
    state.v += (k * (target - state.x) - c * state.v) * h;
    state.x += state.v * h;
  }
}
```
Verified spring constants across `gotcha.earth`:
- **Menu pop (`home.js`):** `k = 150, c = 15, stagger = 0.085s`
- **Dark speech bubble (`dark.js`):** swell `k = 240, c = 17` | bouncy flap `k = 210, c = 8.5`
- **Curved goo slider (`goo.js`, `n = 4`):** `k = 95, c = 12.5` (two-point `head` + `tail`)
- **Wheel detent (`wheel.js`):** `k = 150, c = 15` | idle nudge `omega = -760 * CONFIG.print.tug` every `6500ms`
- **Device momentum tow (`pass.js`):** `k = 100, c = 13.6` (`want = clamp(-rate * 0.085 * D.drag, -0.17, 0.17)`)
- **Field dot inertia (`field.js`):** `k = 150 + 90 * LUCK[i]`, `c = 15`
- **Print die-cut card tilt (`print.js`):** `k = 95, c = 15` (`far: 3.8, press: 4, shine: 0.16`)

## 4. Virtual Magnet Scroll, Hand Tremor & Focus Ticks (`pass.js`, `ticks.js`, `plate.js`)

- **`CONFIG.magnet`:** `pull: 0.30` (window heights), `give: 0.16`, `time: 2.7s`, `back: 2.1s`, `keep: 0.55`, `wait: 0.16s` (fallback `scroll.js`: `length: 1.5, follow: 7.5`).
- **Snap duration:** `Math.max(0.5, (to ? M.time : M.back) * Math.pow(Math.abs(to - p), 0.6))`.
- **Quintic Hermite glide curve (`along(g)`):**
  ```js
  const t = g.t, t3 = t * t * t;
  const b = t3 * (10 + t * (6 * t - 15));
  return g.from + (g.to - g.from) * b + g.v * (t - t3 * (6 - 8 * t + 3 * t * t));
  ```
- **Magnetic pull resistance:**
  `u = lead * (1.25 - 0.25 * lead); to = at ? 1 - u * 0.06 : u * M.give; p += (to - p) * (1 - Math.exp(-(lead > 0 ? 10 : 6.5) * dt));`
- **Organic hand tremor (`CONFIG.hand`):** `sway: 1, slip: 1, twitch: 1, device: 0.35`; multi-sine wobble `wob(clock, 5.3, 8.1, 12.9)`.
- **Lens aberration during transition (`pass.js`):** `focus: 1, hunt: 1, tilt: 0.6, curve: 0.5, bend: 0.16, zoom: 0.22, fringe: 0.008, blend: 1.2, light: 0.14, swim: 1`.
- **Plate state toggles:** `is-third` (`wheel.js`, `q > 0`), `is-fourth` (`field.js`, `on`), `is-fifth` (`field.js`, `u >= 1 && flatK === 1`).
- **4-corner focus ticks (`ticks.js`):** length & radial distance scale with `Math.abs(focus)`, rotating `clamp(focus * 0.085 * CONFIG.turn, -slack, slack)`, settling back into dots.
- **Microscope indicator (`plate.js`):** updates SVG slide (`OUT = 0.42`) and `PLATE 01/05` counter from `(p, focus)`.
