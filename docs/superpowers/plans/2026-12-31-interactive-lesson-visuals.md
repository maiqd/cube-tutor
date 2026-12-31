# Interactive Lesson Visuals & Explanations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace walls of text in beginner Rubik's lessons with 3D sticker spotlighting, clickable inline spotlight chips, annotated algorithm beats, a live 3D case switcher, and a dynamic Front-face (`F`) rotator.

**Architecture:** Pure cube-index helpers (`rotateCubeY`, `permuteIndices`) in `src/core/cube/cube3.ts` keep all 54 facelet indices and algorithm notations invariant across horizontal cube rotations and animated beats. A structured `LessonGuide` registry (`src/ui/lesson/lessonGuide.ts`) drives four small UI components (`FrontFaceToggle`, `LessonCaseBar`, `LessonGuideSteps`, `AlgorithmBeats`) wired into `Lesson.tsx` and `LessonPlayground.tsx`, with `CubeMesh` / `CubeScene` rendering pulsing emissive highlights and soft dimming on the 3D cube.

**Tech Stack:** React 19, TypeScript, Three.js / `@react-three/fiber` / `@react-three/drei`, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-31-interactive-lesson-visuals-design.md`

## Global Constraints

- Full Vietnamese (`vi`) and English (`en`) parity in `src/i18n/vi.ts` and `src/i18n/en.ts`; Vietnamese copy must follow `docs/superpowers/specs/vi-glossary.md` (address learner as "bạn", use "khối Rubik" / "Rubik", keep universal English algorithm names and move letters unchanged).
- Do not modify solver logic (`src/core/solver/*`), `beginnerCurriculum` stage/lesson/algorithm structure (`src/core/curriculum/beginner.ts`), Practice screen, or Library screen.
- Every `beginner.en.ts` algorithm notation string must remain present in the corresponding `beginner.vi.ts` lesson body (`beginner.test.ts` invariant).
- Respect `prefers-reduced-motion` (static bright emissive glow instead of pulsing animation).
- `Try it yourself` must always reset to canonical `tryInitial`, clear spotlight, and reset `frontRot` to `0` so grading is unchanged.

## Review Focus

- **Rotating Front (F) while an algorithm is mid-playback:** Playback must cleanly reset to the rotated starting state without leaving stale moves in flight or desyncing stickers. (Tested in Task 5)
- **Clicking a beat card while viewing a multi-repeat (`3×`/`5×`) or "stuck" case:** Must switch back to the canonical `1×` case before playing that beat, so the beat explanation matches what's on the 3D cube. (Tested in Task 5)
- **Moving-piece highlight tracking across a multi-move beat:** Highlighted indices must permute as each move lands (`permuteIndices`), never snapping off onto unrelated facelets mid-beat. (Tested in Task 1 & Task 5)
- **Clearing spotlight / toggling the same chip twice:** Clicking an active spotlight chip or clicking "Clear highlight" must restore all 54 stickers to normal brightness (`highlight = []`). (Tested in Task 2 & Task 5)
- **Entering `Try it yourself` from a rotated/case/spotlight state:** Must clear spotlight, reset `frontRot` to `0`, and load `tryInitial` so the learner is graded against the canonical setup. (Tested in Task 5)

---

### Task 1: Add `rotateCubeY` and `permuteIndices` to `src/core/cube/cube3.ts`

**Files:**
- Modify: `src/core/cube/cube3.ts`
- Test: `src/core/cube/cube3.test.ts`

**Interfaces:**
- Consumes: `FACELETS`, `CW_PERM`, `SOLVED_3x3`, `Move`, `CubeState` in `src/core/cube/cube3.ts`
- Produces:
  - `rotateCubeY(state: CubeState, quarterTurns: number): CubeState` — rotates the whole cube horizontally clockwise as seen from U (bringing `R → F → L → B → R` per turn, keeping `U` on top and `D` on bottom). `quarterTurns` is normalized modulo 4.
  - `permuteIndices(indices: readonly number[], moves: readonly Move[]): number[]` — returns the destination facelet indices after applying `moves` in order, using `CW_PERM`.

- [ ] **Step 1: Write failing tests in `src/core/cube/cube3.test.ts`**

Add tests asserting:
- `rotateCubeY(SOLVED_3x3, 0)` equals `SOLVED_3x3` and `rotateCubeY(SOLVED_3x3, 4)` equals `SOLVED_3x3`.
- `rotateCubeY(SOLVED_3x3, 1)` puts Orange (`O`) on F (`state[22] === 'O'`), Blue (`B`) on R (`state[13] === 'B'`), Red (`R`) on B (`state[49] === 'R'`), Green (`G`) on L (`state[40] === 'G'`), while keeping Yellow (`Y`) on U (`state[4] === 'Y'`) and White (`W`) on D (`state[31] === 'W'`).
- `rotateCubeY` works on a masked/ghosted 54-char string containing `_` characters and preserves all 54 length.
- `permuteIndices([20], [{ face: 'R', turn: '' }])` moves front-right-top `F2` (index 20) to `U2` (index 2); `permuteIndices([20], [{ face: 'R', turn: '' }, { face: 'R', turn: "'" }])` returns `[20]`.
- `permuteIndices` with a 4-move `R U R' U'` followed by its inverse returns the original indices.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/cube/cube3.test.ts`
Expected: FAIL (`rotateCubeY` / `permuteIndices` not exported).

- [ ] **Step 3: Implement `rotateCubeY` and `permuteIndices` in `src/core/cube/cube3.ts`**

- Build `Y_PERM: number[]` once at module load using `FACELETS` and `rotateCw(f.pos, NORMAL.U)` / `rotateCw(f.normal, NORMAL.U)` (so `Y_PERM[dest] = src`), and implement `rotateCubeY(state, quarterTurns)` by applying `Y_PERM` `((quarterTurns % 4) + 4) % 4` times.
- Build `CW_DEST[face][src] = dest` (inverse lookup of `CW_PERM[face]`) and implement `permuteIndices(indices, moves)` by mapping each index through `CW_DEST[face]` `1 / 2 / 3` times for `'' / '2' / "'"`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/cube/cube3.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/cube/cube3.ts src/core/cube/cube3.test.ts
git commit -m "feat(cube): add rotateCubeY and permuteIndices helpers"
```

---

### Task 2: Add 3D sticker spotlighting to `CubeMesh` and `CubeScene`

**Files:**
- Modify: `src/ui/scene/CubeMesh.tsx`
- Modify: `src/ui/scene/CubeScene.tsx`
- Create: `src/ui/scene/stickerHighlight.ts`
- Test: `src/ui/scene/stickerHighlight.test.ts`

**Interfaces:**
- Consumes: `STICKER_COLORS` from `src/ui/scene/cubeGeometry.ts`, `useReducedMotion` from `src/ui/scene/reducedMotion.ts`
- Produces:
  - `CubeScene` prop `highlight?: readonly number[]` (forwarded to `CubeMesh`).
  - `CubeMesh` prop `highlight?: readonly number[]`.
  - Pure helper `computeStickerHighlight(index: number, baseColor: string, highlightSet: ReadonlySet<number> | null, pulsePhase: number): { color: string; emissive: string; emissiveIntensity: number }` in `src/ui/scene/stickerHighlight.ts`.

- [ ] **Step 1: Write failing tests in `src/ui/scene/stickerHighlight.test.ts`**

Assert:
- When `highlightSet` is `null` or empty, returns `{ color: baseColor, emissive: '#000000', emissiveIntensity: 0 }`.
- When `index` is in `highlightSet`, returns `emissiveIntensity > 0` (varying smoothly with `pulsePhase` in `[0.35, 0.75]`) and keeps `color: baseColor`.
- When `highlightSet` is non-empty and `index` is NOT in `highlightSet`, returns a visibly dimmed color (lower RGB luminance than `baseColor`) and `emissiveIntensity: 0`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/scene/stickerHighlight.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `stickerHighlight.ts` and wire `highlight` into `CubeMesh.tsx` and `CubeScene.tsx`**

- In `stickerHighlight.ts`, implement `computeStickerHighlight` (dim non-highlighted colors by scaling RGB channels by `0.34`, and set highlighted `emissive` to `baseColor` with `emissiveIntensity = 0.55 + 0.2 * Math.sin(pulsePhase)`).
- In `CubeMesh.tsx`, accept `highlight?: readonly number[]`, track `highlightSet = highlight && highlight.length > 0 ? new Set(highlight) : null`, read `useReducedMotion()`, and update each sticker material's `color`, `emissive`, and `emissiveIntensity` in `useFrame` (using a fixed `pulsePhase = Math.PI / 2` when reduced motion is enabled, or advancing phase by `delta * 4` when animated; when `highlightSet` transitions back to `null`, restore normal colors and zero emissive).
- In `CubeScene.tsx`, accept `highlight?: readonly number[]` and pass it to `<CubeMesh />` plus expose `data-highlight-count={highlight?.length || undefined}` on `.cube-scene` for DOM/test observability.

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/ui/scene/stickerHighlight.test.ts src/ui/screens/Lesson.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/scene/stickerHighlight.ts src/ui/scene/stickerHighlight.test.ts src/ui/scene/CubeMesh.tsx src/ui/scene/CubeScene.tsx
git commit -m "feat(scene): add 3D sticker spotlight glow and dimming"
```

---

### Task 3: Create `LessonGuide` registry, bilingual copy, and concise lesson intros

**Files:**
- Create: `src/ui/lesson/lessonGuide.ts`
- Test: `src/ui/lesson/lessonGuide.test.ts`
- Modify: `src/i18n/en.ts`
- Modify: `src/i18n/vi.ts`
- Modify: `src/core/curriculum/text/beginner.en.ts`
- Modify: `src/core/curriculum/text/beginner.vi.ts`
- Modify: `src/ui/lesson/lessonVisuals.ts`
- Modify: `src/ui/lesson/lessonVisuals.test.ts`

**Interfaces:**
- Consumes: `SOLVED_3x3`, `engine3x3`, `parseNotation`, `invertMoves`, `beginnerCurriculum`, `setupStateFor`, `goalStateFor`, `MessageKey`
- Produces in `src/ui/lesson/lessonGuide.ts`:
  - `export type GuideSegment = { kind: 'text'; key: MessageKey } | { kind: 'chip'; spotlight: string; labelKey: MessageKey }`
  - `export interface GuideSpotlight { labelKey: MessageKey; stickers: readonly number[] }`
  - `export interface GuideCase { id: string; labelKey: MessageKey; noteKey: MessageKey; state: CubeState; highlight: readonly number[]; moves: readonly Move[]; repeatCount?: number; canonical?: boolean }`
  - `export interface GuideBeat { moves: readonly Move[]; titleKey: MessageKey; descKey: MessageKey; highlight: readonly number[] }`
  - `export interface LessonGuide { canRotateFront?: boolean; steps: readonly (readonly GuideSegment[])[]; spotlights: Record<string, GuideSpotlight>; cases?: readonly GuideCase[]; beats?: Record<string, readonly GuideBeat[]>; comboId?: string; comboMoves?: readonly Move[] }`
  - `export function lessonGuideFor(lessonId: string): LessonGuide | undefined`
  - `export const FRONT_FACES: readonly { colorKey: MessageKey; rightColorKey: MessageKey }[]` (4 entries for `frontRot = 0..3`: Green/Orange, Orange/Blue, Blue/Red, Red/Green)

- [ ] **Step 1: Write failing tests in `src/ui/lesson/lessonGuide.test.ts`**

Assert:
- Every lesson ID in `beginnerCurriculum` (all 11 lessons) has a `lessonGuideFor(id)` entry with `steps.length >= 2`.
- Every `chip` segment references an existing key in `guide.spotlights`, and every spotlight/case/beat `highlight` index is an integer in `0..53`.
- Every algorithm referenced in `beginnerCurriculum` has a `beats` entry whose concatenated `moves` equals the exact `alg.moves` from `beginnerCurriculum`.
- `permute-corners-edges` has `comboId: 'edge-cycle'`, `comboMoves` equal to `Sune + U + Mirror sune + U'`, 4 beats, and 2 cases.
- Every `case.state` has length 54, and applying `case.moves` to each canonical `1×` / multi-repeat Right hook case (`1×`, `3×`, `5×`) solves the target corner into `DFR` with white facing down (`D2 === 'W'`).
- `canRotateFront` is `true` for all lessons except `cross-build` (where it is falsy).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/lesson/lessonGuide.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `lessonGuide.ts`, add EN/VI i18n keys, tighten `beginner.en.ts`/`beginner.vi.ts`, and trim redundant setup cards in `lessonVisuals.ts`**

- Author all 11 lesson guides in `src/ui/lesson/lessonGuide.ts` matching the exact cases, beats, and spotlights in the spec (using real `engine3x3.applyMoves` / `invertMoves` states so every 3D playback lands accurately!).
- Add all `guide.*` keys to `src/i18n/en.ts` and `src/i18n/vi.ts` (keeping both files' key sets 100% identical — verified by `src/i18n/i18n.test.ts`).
- Shorten `beginner.en.ts` and `beginner.vi.ts` lesson `body` strings to crisp 1–2 sentence intros (keeping every required algorithm notation string so `beginner.test.ts` passes).
- In `src/ui/lesson/lessonVisuals.ts`, keep `goal` cards (and `DAISY_STEPS` for `cross-build`), removing the redundant static `setup` flat-net cards on algorithm lessons that now use the live 3D Case Switcher; update `lessonVisuals.test.ts` accordingly.

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/ui/lesson/lessonGuide.test.ts src/ui/lesson/lessonVisuals.test.ts src/core/curriculum/beginner.test.ts src/i18n/i18n.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/lesson/lessonGuide.ts src/ui/lesson/lessonGuide.test.ts src/ui/lesson/lessonVisuals.ts src/ui/lesson/lessonVisuals.test.ts src/i18n/en.ts src/i18n/vi.ts src/core/curriculum/text/beginner.en.ts src/core/curriculum/text/beginner.vi.ts
git commit -m "feat(lesson): add structured LessonGuide data, beats, cases, and bilingual copy"
```

---

### Task 4: Build interactive lesson UI components & theme styles

**Files:**
- Create: `src/ui/lesson/FrontFaceToggle.tsx`
- Create: `src/ui/lesson/LessonCaseBar.tsx`
- Create: `src/ui/lesson/LessonGuideSteps.tsx`
- Create: `src/ui/lesson/AlgorithmBeats.tsx`
- Modify: `src/ui/theme.ts`
- Test: `src/ui/lesson/LessonGuideUI.test.tsx`

**Interfaces:**
- Consumes: `LessonGuide`, `GuideCase`, `GuideBeat`, `FRONT_FACES` from `./lessonGuide`, `formatMoves` from `../../core/cube/moves`, `useT` from `../../i18n`
- Produces:
  - `FrontFaceToggle({ frontRot, onRotate }: { frontRot: number; onRotate: () => void })`
  - `LessonCaseBar({ cases, activeCaseId, onSelectCase }: { cases: readonly GuideCase[]; activeCaseId: string; onSelectCase: (id: string) => void })`
  - `LessonGuideSteps({ guide, activeSpotlight, onToggleSpotlight, onClearSpotlight }: { guide: LessonGuide; activeSpotlight: string | null; onToggleSpotlight: (id: string) => void; onClearSpotlight: () => void })`
  - `AlgorithmBeats({ beats, activeBeatIndex, repeatInfo, onSelectBeat }: { beats: readonly GuideBeat[]; activeBeatIndex: number; repeatInfo?: { current: number; total: number } | null; onSelectBeat: (index: number) => void })`

- [ ] **Step 1: Write failing tests in `src/ui/lesson/LessonGuideUI.test.tsx`**

Assert:
- `FrontFaceToggle` displays current Front & Right face names and calls `onRotate` on click.
- `LessonCaseBar` marks the active case pill with `aria-pressed="true"`, displays its 1-line note, and calls `onSelectCase` when another pill is clicked.
- `LessonGuideSteps` renders numbered steps with clickable spotlight chips (`aria-pressed`), calls `onToggleSpotlight(id)`, and shows the "Clear highlight" button only when `activeSpotlight !== null`.
- `AlgorithmBeats` renders each beat's move notation, title, and description; marks `activeBeatIndex` with `aria-current="step"`; renders the repeat badge when `repeatInfo` is provided; calls `onSelectBeat(i)` on click.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/lesson/LessonGuideUI.test.tsx`
Expected: FAIL (components not found).

- [ ] **Step 3: Implement the 4 components and add CSS classes to `src/ui/theme.ts`**

Add clean, responsive styles (`.ct-guide-steps`, `.ct-spotlight-chip`, `.ct-spotlight-chip-on`, `.ct-case-bar`, `.ct-case-pill`, `.ct-case-note`, `.ct-beats`, `.ct-beat-card`, `.ct-beat-card-on`, `.ct-front-toggle`) to `src/ui/theme.ts` using existing theme CSS variables (`--ct-surface`, `--ct-border`, `--ct-accent`, `--ct-accent-text`, `--ct-muted`, `--ct-focus`) so both Toy Box and Night Session themes look cohesive.

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/ui/lesson/LessonGuideUI.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/lesson/FrontFaceToggle.tsx src/ui/lesson/LessonCaseBar.tsx src/ui/lesson/LessonGuideSteps.tsx src/ui/lesson/AlgorithmBeats.tsx src/ui/theme.ts src/ui/lesson/LessonGuideUI.test.tsx
git commit -m "feat(lesson): add FrontFaceToggle, LessonCaseBar, LessonGuideSteps, and AlgorithmBeats UI"
```

---

### Task 5: Wire interactive guide, spotlight tracking, case switcher, and beats into `Lesson.tsx` and `LessonPlayground.tsx`

**Files:**
- Modify: `src/ui/screens/Lesson.tsx`
- Modify: `src/ui/lesson/LessonPlayground.tsx`
- Modify: `src/ui/screens/Lesson.test.tsx`

**Interfaces:**
- Consumes: `rotateCubeY`, `permuteIndices` from `../../core/cube/cube3`, `lessonGuideFor` from `../lesson/lessonGuide`, `FrontFaceToggle`, `LessonCaseBar`, `LessonGuideSteps`, `AlgorithmBeats`, `CubeScene` (`highlight` prop), `createPlayback`, `locateMove` from `../practice/playback`
- Produces: Complete Approach B interactive lesson experience across all 11 lessons.

- [ ] **Step 1: Write failing tests in `src/ui/screens/Lesson.test.tsx`**

Update the first-layer body assertion to match the concise intro + add tests covering all 5 Review Focus cases:
1. Clicking a spotlight chip toggles 3D highlight (`data-highlight-count` on `.cube-scene`); clicking the same chip again (or clicking Clear highlight) clears it.
2. Switching cases on `first-layer` (e.g. to `3×`) updates the active case note and sets up 12 moves (3 repeats of 4), showing the repeat counter during playback while keeping 4 beat cards.
3. Clicking a beat card while viewing the `3×` or `stuck` case switches back to the canonical `1×` case and plays that beat cleanly with `permuteIndices`-tracked highlights.
4. Clicking `Rotate Front (F)` cycles the Front face label and resets any in-flight playback cleanly to the rotated state.
5. Entering `Try it yourself` clears spotlight, resets `frontRot` to `0`, and still grades the canonical challenge accurately.
6. `permute-corners-edges` renders a 3D `CubeScene`, `LessonCaseBar`, `AlgorithmBeats` (4 beats), and `PlayerBar`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/screens/Lesson.test.tsx`
Expected: FAIL (new controls/behaviors not wired yet).

- [ ] **Step 3: Wire Approach B into `Lesson.tsx` and `LessonPlayground.tsx`**

- In `LessonDemo` (`Lesson.tsx`):
  - Read `guide = lessonGuideFor(lesson.id)`.
  - Track `frontRot` (`0..3`), `activeCaseId`, `activeSpotlight`, and `selectedBeat`.
  - Build playback with beat step arrays (repeating beats `repeatCount` times for multi-repeat cases like Right hook `3×`/`5×`), starting from `rotateCubeY(caseState, frontRot)`.
  - When clicking a beat `k`: if currently on a non-canonical case, switch to the canonical case; build a fresh playback starting at the cube state right before beat `k` (applying preceding beats' moves to `rotateCubeY(canonicalState, frontRot)`), and call `playback.step()` to animate just beat `k`.
  - Compute active `highlight`:
    - In `try` mode: `undefined`.
    - When playback is active (`engaged` and `shownIndex >= 0`): locate the current beat & move offset within that beat, and compute `permuteIndices(beat.highlight, beat.moves.slice(0, moveOffsetWithinBeat))` so the glow tracks moving pieces move-by-move!
    - Otherwise: `activeSpotlight ? guide.spotlights[activeSpotlight]?.stickers : activeCase?.highlight`.
  - Rotating Front (`onRotate`) increments `frontRot = (r + 1) % 4`, pauses/rebuilds playback from the newly rotated starting state, and keeps the current spotlight/case cleanly.
  - Entering `Try it yourself` sets `frontRot = 0`, `activeSpotlight = null`, `selectedBeat = null`, and loads canonical `tryInitial`.
- In `LessonPlayground.tsx`:
  - Wire `guide`, `frontRot`, `activeSpotlight`, `FrontFaceToggle`, and `LessonGuideSteps` into `notation-hold`, `notation-moves`, and `cross-build` (no `FrontFaceToggle` on `cross-build`).
  - Add a `'combo'` playground branch for `permute-corners-edges` that renders `CubeScene` + `FrontFaceToggle` + `LessonCaseBar` + `LessonGuideSteps` + `AlgorithmBeats` + `PlayerBar` driven by `guide.comboMoves` and `guide.beats['edge-cycle']`.

- [ ] **Step 4: Run full test suite**

Run: `npm test -- --run`
Expected: ALL test files PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/screens/Lesson.tsx src/ui/lesson/LessonPlayground.tsx src/ui/screens/Lesson.test.tsx
git commit -m "feat(lesson): wire 3D spotlighting, case switcher, annotated beats, and Front-face toggle"
```

---

### Task 6: Final verification & production build

**Files:**
- Verify all modified/created files across the branch.

- [ ] **Step 1: Run full test suite and production build**

Run: `npm test -- --run && npm run build`
Expected: All tests PASS and Vite + PWA build exits with code 0.

- [ ] **Step 2: Check `git status` and review diff summary**

Run: `git status && git log --oneline origin/main..HEAD`
Expected: Clean working tree, tidy commit sequence on `docs/beginner-lesson-explanations`.
