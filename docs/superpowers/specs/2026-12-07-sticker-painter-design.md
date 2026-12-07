# Sticker Painter (Practice "Paint it" mode) — Design

## Intent
Let a learner solve their real, physical cube: paint its 54 stickers on an unfolded net, then use the existing "Solve it" flow, which only uses the stages they've learned. Camera scanning is the later, optional way to fill the same net.

## Goals
- New 4th Practice mode **"Paint it"** beside scramble / typed / twist.
- Net (U on top; L F R B in a row; D below) with a 6-color palette. Click a sticker to paint it with the selected color.
- Centers are fixed and not paintable. A hint says: "Hold your cube yellow on top, green facing you."
- Live feedback: per-color counter (e.g. "Orange 7/9") and the validator's friendly message (corner/edge/twist/flip/swap) under the net.
- "Solve it" is disabled until the net is complete (54 stickers painted) and valid. It then reuses `solveState`, the learned-stage gating and the Walkthrough.
- 3D preview shows the painted cube once it is complete and valid, otherwise the solved cube.
- A "Scan with camera" tab is visible but locked with a "Coming soon" label (no `getUserMedia` call).
- EN + VI strings; tests.

## Non-goals / anti-goals
- No camera or color-detection code yet.
- No Kociemba / optimal solver (separate roadmap item).
- No changes to the solver, validator, or `CubeState` format.
- Must never crash or show a solve for an invalid cube.

## Constraints
- `src/core/**` stays pure TS (no React/DOM).
- `CubeState` (54 chars, U R F D L B order, row-major) is the only exchange format.
- Learner-facing core messages are `Msg` descriptors, translated in the UI.
- White stays on D. Fixed centers guarantee this.

## Approaches
- **A. Fourth Practice mode (chosen):** smallest change; reuses solve and walkthrough.
- B. Separate `/scan` route: duplicates solve UI or needs a refactor.
- C. Paint on the 3D cube: back/bottom faces are hard to reach, and it is poor on touch.

## Design
- `src/core/cube/paint.ts` (pure): `emptyPaint(): (Color | null)[]` (54 entries, centers prefilled); `paintSticker(paint, index, color)` (ignores centers); `colorCounts(paint)`; `toCubeState(paint): CubeState | null` (null while any sticker is empty). Validation uses the existing `validate()`.
- `src/ui/practice/StickerPainter.tsx`: net grid, palette (radio group, keyboard accessible with labels, not color-only), counters, validation message, Clear button, and the locked "Camera (coming soon)" tab (disabled, `aria-disabled`).
- `Practice.tsx`: add `'painted'` to `Mode`; hold paint state; `display` uses the painted state when complete and valid; `solve` calls `solveState`. Run `validate()` for the live message (also reuses the existing error outcome path).
- `solveFlow.ts`: add `{ mode: 'painted'; state }` input to `runSolve`, so the seam and its tests stay in one place.
- i18n keys in `en.ts` / `vi.ts`; styles in `index.css` (reuse the existing theme tokens, with sticker colors from `theme.ts`).

## Tests
- Core: paint helpers, centers locked, `toCubeState` round-trips solved and scrambled states, and invalid paints (swapped stickers) fail validation.
- UI: palette selection, painting, counters, locked camera tab, "Solve it" gating.
- E2E: paint a solved cube and a scrambled one, then solve with the learned stages.

## Left to the builder
Exact net sizing and styling, palette order, tab/button copy wording, and where the painter code lives under `src/ui/practice/`.
