# Lesson Visuals, Collapsible Daisy Hint & Realistic Demo Setups

**Date:** 2026-12-07
**Status:** Draft (pending user approval)

## Intent & Why

Learners using the beginner 3x3 tutor currently hit three friction points:

1. **White cross (Daisy method) is vague and always exposed.** The Daisy explanation is a dense block of prose appended to the main lesson body with no visual, making it hard to understand while also spoiling the intuitive puzzle for learners who want to figure out the cross themselves.
2. **Algorithm lessons start from a solved cube and lack expected-result diagrams.** From `first-layer` onward, `LessonDemo` plays every algorithm on `SOLVED_3x3`, which visually *un-solves* a solved cube instead of showing a piece being solved into place. There is also no diagram showing what the cube should look like at the end of the stage.
3. **Instruction steps are hard to picture from text alone.** Descriptions like *"Turn the top until an edge's front sticker matches the front center, and the edge has no yellow on it"* are difficult for a beginner to visualize without an example cube diagram right beside the instruction.

## Goals

- Replace the inline Daisy prose in `cross-build` with a **collapsed-by-default disclosure** ("Need a hint? Try the Daisy method") that reveals a clear, 3-step visual walkthrough when opened.
- Start the 3D demo (and Try-it challenge) for every algorithm lesson from a **realistic setup state** (`invertMoves(alg.moves)` applied to `SOLVED_3x3`), so playing or performing the algorithm visibly solves the target piece/pattern into place.
- Provide **focused 2D step-by-step example diagrams** (extending `StickerDiagram` with greyed-out irrelevant stickers and optional sticker highlights) plus an **Expected result** diagram for every lesson from `first-layer` through `permute-corners`.
- Keep both English (`en`) and Vietnamese (`vi`, following `docs/superpowers/specs/vi-glossary.md`) copy in complete parity.

## Non-Goals

- Replacing the main 3D WebGL `CubeScene` or rendering multiple WebGL canvases on a single lesson page.
- Changing the curriculum's stage order, algorithm notation, or solver logic.
- Adding interactive move-by-move validation for the Daisy hint (the existing cross playground + "Hint: next move" button already handle practice).

## Anti-Goals

- Cluttering lessons with walls of unguided diagrams — every diagram must have a short, concrete caption explaining what to look for, and irrelevant stickers must be greyed out (`GHOST`) so the learner's eye goes straight to the relevant pieces.
- Breaking `Try it yourself` or existing progress tracking.

## Approaches Considered

1. **Focused 2D net diagrams + realistic 3D setup state (Selected)**
   - Extend `StickerDiagram` with an optional `highlight?: number[]` prop to ring key stickers (e.g., the edge being matched or the corner above its slot).
   - Add a declarative per-lesson visual guide (steps + expected result) in the UI layer, plus a collapsible `<details>` disclosure for the White Cross Daisy method.
   - Start algorithm `LessonDemo` playback and Try-it from `invertMoves(alg.moves)` applied to `SOLVED_3x3`.
   - *Trade-off:* 2D net diagrams are flat rather than 3D isometric, but they are instant to render, lightweight, accessible, consistent with the existing Path and Cross diagrams, and avoid WebGL context limits.
2. **Multiple mini 3D WebGL snapshots per lesson**
   - Render a separate 3D cube canvas for each step example.
   - *Trade-off:* Shows a 3D perspective angle, but multiple WebGL contexts degrade performance on mobile/Safari and add significant complexity.
3. **Interactive 3D preset buttons only (no static diagrams)**
   - Keep a single 3D canvas and add buttons to jump to step states.
   - *Trade-off:* Requires clicking to see each step instead of scanning the visual guide alongside the text.

**Decision:** Approach 1 was selected by the user.

## Design Details

### 1. StickerDiagram Highlighting (`src/ui/StickerDiagram.tsx`)

- Add an optional `highlight?: readonly number[]` prop (facelet indices `0..53`).
- Highlighted stickers receive an extra CSS class (`ct-sticker-highlight`) with a crisp high-contrast stroke so learners can immediately spot the target piece(s) against the greyed-out context.
- Backwards-compatible: omitting `highlight` renders identically to today.

### 2. White Cross Collapsible Daisy Suggestion (`src/ui/lesson/LessonPlayground.tsx`)

- Remove the inline `"Suggestion — the Daisy method: ..."` sentence from `cross-build` body text in `beginner.en.ts` and `beginner.vi.ts`.
- In `LessonPlayground` for `kind === 'cross'`, render a collapsible disclosure (`<details className="ct-hint-disclosure">`) **closed by default**, with summary `"Need a hint? Try the Daisy method"`.
- Inside the disclosure, display 3 concise visual steps using `StickerDiagram`:
  1. **Make the Daisy on top:** 4 white edges on `U` around the yellow center (`U1, U3, U5, U7` white, `U4` yellow, highlighted). Short note on lifting edges up without knocking others off.
  2. **Match a side color:** Turn `U` so one white edge's side sticker matches its center (e.g., `U7` white, `F1` green matching `F4` green, highlighted).
  3. **Drop it to the bottom:** Turn that face 180° (`F2`) so the white-green edge lands on the bottom (`D1` white, `F7` green matching `F4` green, highlighted). Repeat for all 4 edges.

### 3. Realistic 3D Setup State for Algorithm Lessons (`src/ui/screens/Lesson.tsx`, `src/ui/lesson/tryIt.ts`)

- Define a helper `setupStateFor(alg: Algorithm): CubeState` that returns `engine3x3.applyMoves(SOLVED_3x3, invertMoves(alg.moves))`.
- In `LessonDemo`:
  - Each algorithm's `Playback` starts from `setupStateFor(alg)` instead of `SOLVED_3x3`.
  - The learner's idle/Try-it `TwistController` starts from `setupStateFor(shownAlg)` (or `setupStateFor(challenge)` in Try-it mode).
  - Playing the algorithm visibly solves the setup state into `SOLVED_3x3`.
- In `tryIt.ts`:
  - Update `checkTryIt(learnerState, algorithm, from = SOLVED_3x3)` so `LessonDemo` passes `setupStateFor(challenge)` as `from`.
  - Update `no-moves` check in `Lesson.tsx` to compare `cube === initialTryState` instead of `cube === SOLVED_3x3`.
  - Update `tryit.intro` and `tryit.noMoves` i18n strings (both `en` and `vi`) so they say the cube is "set up and ready" rather than "solved and ready".

### 4. Step-by-Step Visual Guides & Expected Result Diagrams (`src/ui/lesson/lessonVisuals.ts`)

Create a data-driven visual guide registry in the UI layer (`src/ui/lesson/lessonVisuals.ts`) keyed by `lessonId`, returning an ordered list of visual cards `{ id, titleKey, captionKey, labelKey, state, highlight?, kind: 'step' | 'goal' }`.

Coverage across all lessons from `first-layer` onward:

| Lesson ID | Step Example Diagrams | Expected Result Diagram |
|---|---|---|
| `first-layer-right-hook` | White corner on top above its front-right slot (derived from `setupStateFor(rightHook)`, masked to white cross + centers + target corner, corner highlighted) | First layer complete (`stageDiagram('first-layer')`) |
| `second-layer-right` | Top-front edge with no yellow: front sticker matches front center, top sticker matches right center (derived from `setupStateFor(secondRight)`, masked to first layer + centers + target edge, highlighted) | Right middle-layer slot filled / second layer complete (`stageDiagram('second-layer')`) |
| `second-layer-left` | Top edge with no yellow: side sticker matches its center, top sticker matches the center to its left (derived from `setupStateFor(secondLeft)`, masked to first layer + centers + target edge, highlighted) | Left middle-layer slot filled / second layer complete (`stageDiagram('second-layer')`) |
| `yellow-cross-cases` | 3 pattern diagrams side-by-side: **Dot** (U4), **L-shape** (back-left: U1, U3, U4), **Line** (horizontal: U3, U4, U5), each masked to first two layers + yellow top edges | Yellow cross on top (`stageDiagram('yellow-cross')`) |
| `orient-corners-sune` | Single yellow corner at front-left (`U6` + yellow cross, derived from `setupStateFor(sune)`, corner highlighted) | Whole top face yellow (`stageDiagram('orient-corners')`) |
| `orient-corners-mirror` | Single yellow corner at front-right (`U8` + yellow cross, derived from `setupStateFor(suneMirror)`, corner highlighted) | Whole top face yellow (`stageDiagram('orient-corners')`) |
| `permute-corners-cycle` | Top all yellow with 3 corners needing a cycle (derived from `setupStateFor(cornerCycle)`, top side-row corners highlighted) | Top corners matched to side centers |
| `permute-corners-edges` | *(No extra setup step needed; reuses Sune family)* | Fully solved cube (`SOLVED_3x3`) |

`LessonDemo` renders the lesson's visual guide (a responsive grid of step/goal figure cards) directly below the lesson copy. `LessonPlayground` also renders any visual guide for non-algorithm lessons that have one (such as `permute-corners-edges`, which currently has no playground).

### 5. Styling & Layout (`src/index.css`)

- Style `.ct-hint-disclosure` (collapsible `<details>` with subtle border, clear chevron/button cue, smooth spacing).
- Style `.ct-visual-guide` as a responsive multi-column card grid (1 column on narrow mobile, 2–3 columns on wider screens) so step diagrams sit cleanly side by side without pushing the algorithm player too far down.
- Style `.ct-sticker-highlight` with a crisp accent stroke/ring that remains legible in both Toybox and Night themes.

## What's Left to the Builder

- Exact SVG stroke width and color tokens for `.ct-sticker-highlight` across both themes.
- Exact masking helper in `lessonVisuals.ts` to derive step diagram facelet strings from real cube states (`setupStateFor(...)`) so every diagram is guaranteed physically valid and matches the 3D scene.
- Unit and component tests verifying:
  - Daisy hint is collapsed by default and reveals its 3 visual steps on click.
  - Algorithm lessons start from their setup state and playing the algorithm reaches `SOLVED_3x3`.
  - Try-it checks against the setup state and completes when the learner performs the algorithm.
  - Every lesson from `first-layer` onward renders its step and expected-result diagrams.
  - Full `en` / `vi` i18n placeholder parity.
