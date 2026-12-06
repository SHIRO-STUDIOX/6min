# ADR-015 — Animation runtime (`motion`) and BottomDock learner navigation

The interactive learning shell uses `motion/react` (`LazyMotion` with `domMax` provided once at the root in `app/providers.tsx` and guarded by `MotionProvidedContext` inside `components/motion/morph-system.tsx` for standalone Sandbox and unit-test rendering) to power shared-element transitions (`MorphPopover`, `DockItemPill`, and interactive cards). Removing `motion` or downgrading shared-element transitions violates the current UI specification.

The persistent bottom navigation dock (`components/organisms/bottom-dock.tsx`) exposes three learner destinations with the approved labels: `"نقشه"` (`/`), `"کلاس درس"` (`/classroom/...`), and `"پروفایل"` (`/profile`). This explicitly updates the earlier label phrasing in historical ADR notes (`"امروز"` vs `"کلاس درس"`). Focus Mode (`"حالت تمرکز"`) was intentionally removed from `Classroom` in commit `a088fdf`.

The `/sandbox` and `/sandbox/preview` developer showcase routes are guarded at request time to return `404 Not Found` whenever `SHISH_ENV === "production"`, while remaining enabled in development (`npm run sandbox`) and Playwright tests (`SHISH_ENV=test`).
