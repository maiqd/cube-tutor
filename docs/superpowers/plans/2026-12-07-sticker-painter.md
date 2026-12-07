# Sticker Painter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Paint it" Practice mode where a learner paints their real cube's 54 stickers on a net and solves it with their learned stages, plus a locked "Camera (coming soon)" tab.

**Architecture:** A pure `core/cube/paint.ts` models the partially painted net and converts it to a `CubeState`. `solveFlow.runSolve` gets a `painted` input. A `StickerPainter` component renders net, palette, counters, and validation feedback, and `Practice.tsx` hosts it as a fourth mode.

**Tech Stack:** React 19, TypeScript, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-sticker-painter-design.md`

## Global Constraints

- `src/core/**` is pure TS: no React/DOM/Three/Zustand imports.
- `CubeState` = 54 chars, face order `U R F D L B`, row-major. Solved: Y×9 O×9 G×9 W×9 R×9 B×9 (so centers: U=Y, R=O, F=G, D=W, L=R, B=B at indices 4, 13, 22, 31, 40, 49).
- Core messages are `Msg` descriptors; every new learner-facing string needs both `en.ts` and `vi.ts` keys.
- No `getUserMedia` / camera code. The camera tab is disabled and labelled "Coming soon".
- Never show a walkthrough for an invalid cube. Don't change the solver, `validate()` or the `CubeState` format.
- Palette must not rely on color alone (text label per color).

## Review Focus

- Partially painted net (any empty sticker): no `CubeState`, "Solve it" disabled, no crash; the hint says how many stickers are left.
- Clicking a center sticker: nothing changes.
- Repainting a sticker with a different color updates counters correctly (old color count decreases).
- Complete net with 9 of each color but impossible pieces (e.g. two swapped stickers on one edge): validator message shown, "Solve it" disabled, 3D preview stays solved.
- Switching modes and back keeps the painted net; "Clear" resets to centers only.

File map: Create `src/core/cube/paint.ts` (+ `.test.ts`), `src/ui/practice/StickerPainter.tsx` (+ `.test.tsx`), `e2e/painter.spec.ts`. Modify `src/ui/practice/solveFlow.ts` (+ test), `src/ui/screens/Practice.tsx` (+ test), `src/i18n/en.ts`, `src/i18n/vi.ts`, `src/ui/theme.ts` (CSS).

---

### Task 1: Core paint model

**Files:**
- Create: `src/core/cube/paint.ts`
- Test: `src/core/cube/paint.test.ts`

**Interfaces:**
- Produces:
  - `type Paint = (Sticker | null)[]` (length 54)
  - `emptyPaint(): Paint`: all null except centers prefilled with their solved color
  - `isCenter(index: number): boolean`
  - `paintSticker(paint: Paint, index: number, color: Sticker): Paint`: returns a new array; returns `paint` unchanged for a center
  - `colorCounts(paint: Paint): Record<Sticker, number>`
  - `unpainted(paint: Paint): number`
  - `toCubeState(paint: Paint): CubeState | null`: null while any entry is null
  - `paintFromState(state: CubeState): Paint`
- Consumes: `Sticker`, `CubeState` from `./types`.

- [ ] **Step 1: Write failing tests** in `paint.test.ts`: `emptyPaint()` has 6 non-null entries (indices 4,13,22,31,40,49 = Y,O,G,W,R,B) and `unpainted === 48`; `paintSticker(p, 4, 'W')` returns the same array contents (center locked); `paintSticker(p, 0, 'R')` does not mutate `p`; counts decrease for the old color on repaint; `toCubeState(emptyPaint())` is `null`; `toCubeState(paintFromState(SOLVED_3x3)) === SOLVED_3x3`; round-trip of `engine3x3.scramble()` through `paintFromState` → `toCubeState` is identity.
- [ ] **Step 2: Run** `npx vitest run src/core/cube/paint.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** the interfaces above in `paint.ts`.
- [ ] **Step 4: Run** same command → PASS. Also `npx tsc -p tsconfig.app.json --noEmit` → no errors.
- [ ] **Step 5: Commit** `git add src/core/cube/paint.ts src/core/cube/paint.test.ts && git commit -m "feat(core): sticker paint model"`

### Task 2: `painted` solve input

**Files:**
- Modify: `src/ui/practice/solveFlow.ts` (`PracticeInput`, `runSolve`)
- Test: `src/ui/practice/solveFlow.test.ts`

**Interfaces:**
- Consumes: `solveState(state, learned)`.
- Produces: `PracticeInput` gains `{ mode: 'painted'; state: CubeState | null }`. `runSolve` returns `solveState(state, learned)`, or `{ ok: false, error: msg('practice.error.paintFirst') }` when `state` is null.
- Add `'practice.error.paintFirst'` to the core message ids if `msg()` requires it (check `src/core/messages.ts`); add EN/VI text in Task 4.

- [ ] **Step 1: Write failing tests**: `runSolve({mode:'painted', state: scrambledState}, allStages)` is `ok` and solves; `state: null` → `ok:false` with error id `practice.error.paintFirst`; an impossible state (swap two edge stickers of the solved state) → `ok:false` (validator reason).
- [ ] **Step 2: Run** `npx vitest run src/ui/practice/solveFlow.test.ts` → FAIL.
- [ ] **Step 3: Implement** the new `case 'painted'` in `runSolve`.
- [ ] **Step 4: Run** same command → PASS.
- [ ] **Step 5: Commit** `git commit -am "feat(practice): painted solve input"`

### Task 3: StickerPainter component

**Files:**
- Create: `src/ui/practice/StickerPainter.tsx`
- Test: `src/ui/practice/StickerPainter.test.tsx`
- Modify: `src/ui/theme.ts` (net grid, palette, locked-tab CSS using existing tokens and `--ct-st-*`)

**Interfaces:**
- Consumes: `Paint`, `paintSticker`, `colorCounts`, `unpainted`, `isCenter`, `toCubeState`, `emptyPaint` (Task 1); `validate` from `core/cube/validate`; `useT`, `tm`.
- Produces: `StickerPainter({ paint, onChange }: { paint: Paint; onChange(next: Paint): void })`. Owns only the selected-color state. Net layout: row 0: U; row 1: L F R B; row 2: D (each face a 3×3 grid of buttons, `aria-label` like "Front, row 1, column 2: green"). Palette: `role="radiogroup"` of 6 buttons with text labels. Counter line per color `"{color} {n}/9"`. A `role="status"` line: "{n} stickers left" while incomplete, the `tm(t, reason)` validator message when complete but invalid, a success text when valid. A Clear button calls `onChange(emptyPaint())`. A disabled tab/button "Scan with camera" with `aria-disabled="true"` and the visible "Coming soon" text.

- [ ] **Step 1: Write failing tests**: picking Red then clicking a non-center sticker calls `onChange` with that sticker red; clicking a center does not call `onChange`; counters show `Orange 1/9` for a fresh paint (center only); incomplete paint shows "48 stickers left"; a complete solved paint shows the valid message; a complete paint with two swapped edge stickers shows the validator message (`validate.edgeColors` or `validate.colorCount` text); the camera control is disabled and "Coming soon" is visible; Clear calls `onChange` with a paint whose `unpainted` is 48.
- [ ] **Step 2: Run** `npx vitest run src/ui/practice/StickerPainter.test.tsx` → FAIL.
- [ ] **Step 3: Implement** the component and CSS; use the `STICKER_COLORS` fills with a visible text label in the palette.
- [ ] **Step 4: Run** the test → PASS.
- [ ] **Step 5: Commit** `git add src/ui && git commit -m "feat(ui): sticker painter component"`

### Task 4: Practice mode wiring and i18n

**Files:**
- Modify: `src/ui/screens/Practice.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`, `src/core/messages.ts` (only if needed for `practice.error.paintFirst`)
- Test: `src/ui/screens/Practice.test.tsx`

**Interfaces:**
- Consumes: `StickerPainter`, `emptyPaint`, `toCubeState`, `validate`, `runSolve` painted input.
- Produces: `Mode` gains `'painted'`; `MODES` gains `{ id: 'painted', label: 'practice.mode.painted' }`. Paint state lives in `Practice` (`useState<Paint>(emptyPaint)`) so it survives mode switches. `display` for `painted` = `createTwistController({ initial })` where `initial` is the painted state only if complete AND `validate(...).ok`, else `SOLVED_3x3`. `solve` for `painted`: call `runSolve({ mode:'painted', state }, learned)`. The Solve button is disabled for painted unless `toCubeState` is non-null and valid. New i18n keys (EN + VI): `practice.mode.painted`, `practice.painted.intro` (includes "Hold your cube yellow on top, green facing you."), `practice.painted.left`, `practice.painted.valid`, `practice.painted.clear`, `practice.painted.camera`, `practice.painted.comingSoon`, `practice.painted.palette`, `practice.error.paintFirst`, and color names.

- [ ] **Step 1: Write failing tests** in `Practice.test.tsx`: the "Paint it" radio exists; selecting it shows the painter; Solve is disabled with an empty net; painting a solved cube's stickers (helper loops over `paintFromState(SOLVED_3x3)` clicks, or sets via exposed test path) with at least the first two stages learned enables Solve and "already solved" notice appears; the net survives switching to "Scramble" and back; both locales have every new key (follow the existing i18n parity test if one exists).
- [ ] **Step 2: Run** `npx vitest run src/ui/screens/Practice.test.tsx` → FAIL.
- [ ] **Step 3: Implement** the wiring and strings. Reuse the `ct-panel` / `ct-field-error` patterns already in `Practice.tsx`.
- [ ] **Step 4: Run** `npx vitest run` (full suite) → all PASS; `npx tsc -p tsconfig.app.json --noEmit` clean.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat(practice): Paint it mode"`

### Task 5: E2E and docs

**Files:**
- Create: `e2e/painter.spec.ts`
- Modify: `README.md` (roadmap item for sticker painter marked done; camera remains "coming soon"), `CLAUDE.md` (one line about the `painted` mode)

- [ ] **Step 1: Write e2e**: open Practice → choose "Paint it" → Solve disabled; paint a full solved cube (click every non-center sticker with its solved color) → valid message, Solve enabled; paint two swapped stickers → validator message and Solve disabled; "Scan with camera" is disabled and shows "Coming soon". Use the existing patterns in `e2e/practice.spec.ts` (localStorage seeding for learned stages).
- [ ] **Step 2: Run** `npx playwright test e2e/painter.spec.ts` → PASS (it fails first if run before Task 4).
- [ ] **Step 3: Run** `npx playwright test` (full e2e) → PASS.
- [ ] **Step 4: Update docs**, then **Commit** `git add -A && git commit -m "test(e2e): painter; docs"`

## Self-Review

- Spec coverage: the mode (T4), net/palette/centers/counters/validator (T3), Solve gating + learned stages (T2, T4), 3D preview rule (T4), locked camera tab (T3), EN+VI (T4), tests (T1–T5), pure-core rule (T1).
- Types: `Paint`, `paintSticker`, `toCubeState`, `unpainted`, `colorCounts`, `emptyPaint`, `paintFromState`, `isCenter` are used with the same names throughout.
