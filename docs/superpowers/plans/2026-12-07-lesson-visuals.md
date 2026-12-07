# Lesson Visuals, Collapsible Daisy Hint & Realistic Demo Setups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enhance the beginner 3x3 tutor with a collapsed-by-default visual Daisy hint for the white cross, realistic setup states for all algorithm 3D demos and Try-it challenges, and focused 2D step-by-step + expected-result diagrams for every lesson from first-layer corners onward.

**Architecture:** Extend `StickerDiagram` with an optional `highlight` facelet-index prop so key pieces stand out against greyed-out (`GHOST`) stickers. Add a pure UI-layer visual guide module (`lessonVisuals.ts`) that derives physically valid step diagrams from real cube states (`setupStateFor(alg)` using `invertMoves`), paired with a `LessonVisualGuide` component and a `<details>` disclosure in `LessonPlayground` for the Daisy method. Update `LessonDemo` and `tryIt.ts` so algorithm playback and Try-it start from `setupStateFor(alg)` and visibly solve to `SOLVED_3x3`.

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, CSS custom properties (Toybox & Night themes), bilingual i18n (`en` / `vi`).

**Spec:** `docs/superpowers/specs/2026-12-07-lesson-visuals-design.md`

## Global Constraints

- Both English (`src/i18n/en.ts`, `src/core/curriculum/text/beginner.en.ts`) and Vietnamese (`src/i18n/vi.ts`, `src/core/curriculum/text/beginner.vi.ts`, following `docs/superpowers/specs/vi-glossary.md`) must stay in full key and placeholder parity.
- No extra WebGL canvases on lesson screens — all inline step/goal diagrams use the lightweight SVG `StickerDiagram`.
- Do not change stage order, algorithm notation, or solver logic.
- Collapsible Daisy suggestion on `cross-build` MUST be closed by default (`<details>` without `open`).

## Review Focus

- Switching between lessons in a multi-lesson stage (`second-layer`, `orient-corners`, `permute-corners`) resets the 3D scene to the *new* lesson's `setupStateFor(alg)`, not `SOLVED_3x3` or the previous lesson's state. (Pinned in Task 2)
- Pressing `Start over` or replaying after an algorithm finishes returns to `setupStateFor(alg)` rather than `SOLVED_3x3`. (Pinned in Task 2)
- In Try-it mode, pressing `Check my answer` with zero moves shows the `no-moves` feedback (comparing against `setupStateFor(challenge)` rather than `SOLVED_3x3`), and performing the algorithm reaches `SOLVED_3x3` and marks the lesson complete. (Pinned in Task 2)
- Every step diagram in `lessonVisuals.ts` is exactly 54 characters, contains only valid sticker letters or `GHOST`, and every `highlight` index is in `0..53` and points to a non-ghost sticker. (Pinned in Task 3)
- `permute-corners-edges` (a non-algorithm lesson with no interactive playground) still renders its expected-result solved-cube diagram alongside its copy. (Pinned in Task 4)

---

### Task 1: Add optional sticker highlighting to `StickerDiagram`

**Files:**
- Modify: `src/ui/StickerDiagram.tsx:29-70`
- Modify: `src/index.css`
- Test: `src/ui/StickerDiagram.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  export function StickerDiagram(props: {
    state: string
    showFaceLetters?: boolean
    highlight?: readonly number[]
    label?: string
    className?: string
  }): JSX.Element
  ```
  Highlighted stickers (`0..53` facelet index in `highlight`) render with class `ct-sticker-highlight` and `data-highlight="true"`.

- [ ] **Step 1: Write the failing test in `src/ui/StickerDiagram.test.tsx`**

```ts
test('highlight marks the listed facelet indices with a highlight class and attribute', () => {
  const { container } = render(<StickerDiagram state={SOLVED_3x3} highlight={[1, 19, 28]} />)
  const highlighted = container.querySelectorAll('rect.ct-sticker-highlight[data-highlight="true"]')
  expect(highlighted).toHaveLength(3)
  expect(container.querySelectorAll('[data-face="U"] rect[data-highlight="true"]')).toHaveLength(1)
  expect(container.querySelectorAll('[data-face="F"] rect[data-highlight="true"]')).toHaveLength(1)
  expect(container.querySelectorAll('[data-face="D"] rect[data-highlight="true"]')).toHaveLength(1)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/StickerDiagram.test.tsx`
Expected: FAIL (`highlighted` has length 0).

- [ ] **Step 3: Implement `highlight` prop in `src/ui/StickerDiagram.tsx` and CSS in `src/index.css`**

In `src/ui/StickerDiagram.tsx`, accept `highlight?: readonly number[]`, build a `Set<number>` when provided, compute `const idx = f * 9 + i`, and apply `ct-sticker-highlight` class + `data-highlight={isHighlighted ? 'true' : undefined}` on the `<rect>`.
In `src/index.css`, add `.ct-sticker-highlight` with a crisp accent stroke (`stroke: var(--ink)`, `stroke-width: 1.5`) so highlighted stickers stand out clearly in both Toybox and Night themes.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/ui/StickerDiagram.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/StickerDiagram.tsx src/ui/StickerDiagram.test.tsx src/index.css
git commit -m "feat(ui): add optional sticker highlighting to StickerDiagram"
```

---

### Task 2: Realistic 3D setup state for algorithm demos and Try-it

**Files:**
- Modify: `src/ui/lesson/tryIt.ts:1-17`
- Modify: `src/ui/screens/Lesson.tsx:180-352`
- Modify: `src/i18n/en.ts:238-246`
- Modify: `src/i18n/vi.ts` (matching `tryit.intro` and `tryit.noMoves` keys)
- Test: `src/ui/lesson/tryIt.test.ts`
- Test: `src/ui/screens/Lesson.test.tsx`

**Interfaces:**
- Produces (in `src/ui/lesson/tryIt.ts`):
  ```ts
  export function setupStateFor(algorithm: Algorithm): CubeState
  export function checkTryIt(learnerState: CubeState, algorithm: Algorithm, from?: CubeState): boolean
  ```
  `setupStateFor(alg)` returns `engine3x3.applyMoves(SOLVED_3x3, invertMoves(alg.moves))`.
  `checkTryIt(learnerState, algorithm, from = SOLVED_3x3)` checks `learnerState === expectedStateAfter(algorithm, from)`.

- [ ] **Step 1: Write failing unit tests in `src/ui/lesson/tryIt.test.ts`**

Add tests asserting:
- `setupStateFor(alg)` applied with `alg.moves` equals `SOLVED_3x3` for every algorithm in `beginnerCurriculum`.
- `setupStateFor(alg)` is not `SOLVED_3x3` for every beginner algorithm.
- `checkTryIt(SOLVED_3x3, alg, setupStateFor(alg))` returns `true`, and `checkTryIt(setupStateFor(alg), alg, setupStateFor(alg))` returns `false`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/lesson/tryIt.test.ts`
Expected: FAIL (`setupStateFor` not exported).

- [ ] **Step 3: Implement `setupStateFor` and optional `from` parameter in `src/ui/lesson/tryIt.ts`**

Import `invertMoves` from `../../core/cube/moves`. Export `setupStateFor(algorithm)` and add `from: CubeState = SOLVED_3x3` to `checkTryIt`.

- [ ] **Step 4: Update `LessonDemo` in `src/ui/screens/Lesson.tsx` and Try-it i18n strings**

- Update `makePlayback(alg, instant)` to create `createTwistController({ initial: setupStateFor(alg) })`.
- Initialize `LessonDemo`'s `controller` with `{ initial: algorithms[0] ? setupStateFor(algorithms[0]) : SOLVED_3x3 }`.
- In `restart(alg, autoplay)` and `startTry()`, initialize `controller` with `setupStateFor(alg)` / `setupStateFor(challenge)`.
- In the Try-it `useEffect`, pass `tryInitial = setupStateFor(challenge)` to `checkTryIt(cube, challenge, tryInitial)` and check `cube !== tryInitial` (and `cube === tryInitial` for `'no-moves'`).
- Update `tryit.intro` and `tryit.noMoves` in `src/i18n/en.ts` and `src/i18n/vi.ts` to say the cube is set up and ready (keeping `{notation}` placeholder intact and matching Vietnamese glossary).

- [ ] **Step 5: Update `src/ui/screens/Lesson.test.tsx` for setup-state behavior**

Update existing `Play`, `Try it`, and `changing lesson` tests to assert:
- Starting state is `setupStateFor(alg)` (not `SOLVED_3x3`).
- Playing the algorithm finishes at `SOLVED_3x3`.
- Stepping `Next move` / `Previous move` steps from `setupStateFor(alg)` forward/backward.
- `Start over` and `Reset` return to `setupStateFor(alg)`.
- Changing lesson in `second-layer` resets the controller to `setupStateFor(secondLeft)`.
- Zero moves in Try-it shows the `no-moves` message (`make the moves` in `en`, `Khối Rubik vẫn chưa được xoay` in `vi`).

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run src/ui/lesson/tryIt.test.ts src/ui/screens/Lesson.test.tsx src/i18n/i18n.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/ui/lesson/tryIt.ts src/ui/lesson/tryIt.test.ts src/ui/screens/Lesson.tsx src/ui/screens/Lesson.test.tsx src/i18n/en.ts src/i18n/vi.ts
git commit -m "feat(lesson): start algorithm demos and Try-it from realistic setup states"
```

---

### Task 3: Create lesson visual guide registry, i18n copy, and `LessonVisualGuide` component

**Files:**
- Create: `src/ui/lesson/lessonVisuals.ts`
- Create: `src/ui/lesson/LessonVisualGuide.tsx`
- Create: `src/ui/lesson/lessonVisuals.test.ts`
- Modify: `src/i18n/en.ts`
- Modify: `src/i18n/vi.ts`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: `StickerDiagram`, `GHOST` from `../StickerDiagram`; `stageDiagram` from `../path/stageDiagrams`; `setupStateFor` from `./tryIt`; `beginnerCurriculum` from `../../core/curriculum/beginner`.
- Produces:
  ```ts
  export interface VisualCard {
    id: string
    kind: 'step' | 'goal'
    titleKey: MessageKey
    captionKey: MessageKey
    labelKey: MessageKey
    state: string
    highlight?: readonly number[]
  }

  export const DAISY_STEPS: readonly VisualCard[]
  export function lessonVisuals(lessonId: string): readonly VisualCard[]
  export function LessonVisualGuide({ cards, heading }: { cards: readonly VisualCard[]; heading?: string }): JSX.Element | null
  ```

- [ ] **Step 1: Write the failing test in `src/ui/lesson/lessonVisuals.test.ts`**

Test:
- `DAISY_STEPS` has 3 steps (`daisy-top`, `daisy-match`, `daisy-drop`), each with a 54-char state and valid non-ghost `highlight` indices in `0..53`.
- Step 1 (`daisy-top`) has 4 white edges on `U` (`U1, U3, U5, U7`) around yellow `U4`.
- Step 2 (`daisy-match`) has `U7 === 'W'`, `F1 === 'G'`, `F4 === 'G'`.
- Step 3 (`daisy-drop`) has `D1 === 'W'`, `F7 === 'G'`, `F4 === 'G'`.
- Every lesson from `first-layer-right-hook` through `permute-corners-edges` returns non-empty `lessonVisuals(lessonId)` containing at least one `'goal'` card, and every lesson with a setup step (`first-layer-right-hook`, `second-layer-right`, `second-layer-left`, `yellow-cross-cases`, `orient-corners-sune`, `orient-corners-mirror`, `permute-corners-cycle`) includes at least one `'step'` card.
- Every card's `state` is 54 chars of valid sticker colors or `GHOST`, and every `highlight` index is in `0..53` and not `GHOST`.
- `second-layer-right` step 1 shows `F1 === 'G'`, `F4 === 'G'`, `U7 === 'O'`, `R4 === 'O'` (green front matching green center, orange top matching right center, no yellow on the edge).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/lesson/lessonVisuals.test.ts`
Expected: FAIL (`lessonVisuals.ts` does not exist).

- [ ] **Step 3: Add English and Vietnamese visual guide strings in `src/i18n/en.ts` and `src/i18n/vi.ts`**

Add keys for:
- Daisy disclosure summary (`lesson.visual.daisySummary`) and 3 Daisy steps (`title`, `caption`, `label` for `daisyTop`, `daisyMatch`, `daisyDrop`).
- Visual guide section heading (`lesson.visual.guideTitle`, `lesson.visual.stepTag`, `lesson.visual.goalTag`).
- Step & Goal cards (`title`, `caption`, `label`) for:
  - `first-layer-right-hook` (corner above slot + first layer goal)
  - `second-layer-right` (front-matched edge going right + second layer goal)
  - `second-layer-left` (side-matched edge going left + second layer goal)
  - `yellow-cross-cases` (Dot, L-shape, Line + yellow cross goal)
  - `orient-corners-sune` (1 yellow corner front-left + yellow top goal)
  - `orient-corners-mirror` (1 yellow corner front-right + yellow top goal)
  - `permute-corners-cycle` (corners misaligned on yellow top + corners placed goal)
  - `permute-corners-edges` (solved cube goal)

- [ ] **Step 4: Implement `src/ui/lesson/lessonVisuals.ts` and `src/ui/lesson/LessonVisualGuide.tsx` + CSS**

- Implement a `mask(state, cells)` helper that keeps listed facelet indices from a real `CubeState` (such as `setupStateFor(alg)` or `SOLVED_3x3`) and ghosts the rest, plus a `paint(overrides)` helper for abstract pattern cases (Daisy, Dot/L/Line).
- Implement `LessonVisualGuide` rendering a `<section className="ct-visual-guide">` with responsive `<figure className="ct-visual-card">` items, each showing a small step/goal tag, title, `<StickerDiagram state={card.state} highlight={card.highlight} label={t(card.labelKey)} />`, and `<figcaption>`.
- Add responsive grid styles for `.ct-visual-guide` and `.ct-visual-card` in `src/index.css`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/ui/lesson/lessonVisuals.test.ts src/i18n/i18n.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/ui/lesson/lessonVisuals.ts src/ui/lesson/LessonVisualGuide.tsx src/ui/lesson/lessonVisuals.test.ts src/i18n/en.ts src/i18n/vi.ts src/index.css
git commit -m "feat(lesson): add per-lesson visual guides and Daisy step diagrams"
```

---

### Task 4: Wire collapsible Daisy hint and visual guides into lesson screens

**Files:**
- Modify: `src/core/curriculum/text/beginner.en.ts:16`
- Modify: `src/core/curriculum/text/beginner.vi.ts:25`
- Modify: `src/ui/lesson/LessonPlayground.tsx:41-160`
- Modify: `src/ui/screens/Lesson.tsx:279-300`
- Modify: `src/index.css`
- Test: `src/ui/screens/Lesson.test.tsx`

**Interfaces:**
- Consumes: `DAISY_STEPS`, `lessonVisuals`, `LessonVisualGuide` from `./lessonVisuals` / `../lesson/LessonVisualGuide`.

- [ ] **Step 1: Write failing component tests in `src/ui/screens/Lesson.test.tsx`**

Add tests asserting:
- On `cross`: the main body no longer contains the inline `"Suggestion — the Daisy method:"` paragraph; a `<details>` element with summary matching `/daisy/i` is present and **closed by default** (`not.toHaveAttribute('open')`); clicking the summary opens it and shows the 3 Daisy step diagrams.
- On `first-layer`, `second-layer`, `yellow-cross`, `orient-corners`, and `permute-corners` (including lesson 2 `permute-corners-edges`), the visual guide diagrams render with accessible `role="img"` labels.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/screens/Lesson.test.tsx`
Expected: FAIL (Daisy disclosure not rendered; algorithm lessons have no diagrams).

- [ ] **Step 3: Update curriculum copy and wire components**

- Remove the inline `"Suggestion — the Daisy method: ..."` prose from `cross-build` in `src/core/curriculum/text/beginner.en.ts` and `src/core/curriculum/text/beginner.vi.ts`.
- In `src/ui/lesson/LessonPlayground.tsx`:
  - For `kind === 'cross'`, render a `<details className="ct-hint-disclosure">` (closed by default) with `<summary>{t('lesson.visual.daisySummary')}</summary>` containing `<LessonVisualGuide cards={DAISY_STEPS} />`.
  - When `!kind` (e.g., `permute-corners-edges`), still render `<LessonVisualGuide cards={lessonVisuals(lessonId)} />` after `copy` if cards exist.
- In `src/ui/screens/Lesson.tsx` (`LessonDemo`):
  - Render `<LessonVisualGuide cards={lessonVisuals(lesson.id)} />` directly below `{copy}`.
- Style `.ct-hint-disclosure` in `src/index.css` (bordered card, clear summary toggle indicator, comfortable spacing).

- [ ] **Step 4: Run full verification suite**

Run:
- `npx vitest run`
- `npm run lint`
- `npm run build`
Expected: All tests pass, zero lint errors, clean production build.

- [ ] **Step 5: Commit**

```bash
git add src/core/curriculum/text/beginner.en.ts src/core/curriculum/text/beginner.vi.ts src/ui/lesson/LessonPlayground.tsx src/ui/screens/Lesson.tsx src/ui/screens/Lesson.test.tsx src/index.css
git commit -m "feat(lesson): add collapsible visual Daisy hint and step diagrams to lessons"
```
