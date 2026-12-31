# Interactive Lesson Visuals & Explanations — Design

## Intent & Why

Beginner Rubik's cube lessons should not be walls of text. Reading paragraphs forces learners to mentally simulate 3D rotations and guess which piece a sentence refers to, while rote-memorizing move strings hides *why* an algorithm works.

This redesign replaces multi-paragraph prose with direct 3D visual teaching:
- **Show where to look:** clicking a phrase like *"a top edge with no yellow"* or *"target front-right slot"* immediately makes those exact stickers **glow on the 3D cube** and softly dims the rest.
- **Show how algorithms work:** break every algorithm into short **annotated beats** (e.g. `U` *Push away* → `R U' R'` *Lift & pair* → `U' F' U F` *Insert pair*) that play on the 3D cube while spotlighting the tracked pieces.
- **Match the cube in your hands:** let learners switch between real **cases** right on the 3D cube (e.g. Right hook 1× / 3× / 5× / stuck, Yellow cross Dot / L / Line) and **rotate which side face is Front (F)** so beginners never think green is permanently locked to F.

## Goals, Non-Goals, Anti-Goals

### Goals
- Add 3D sticker spotlighting (`highlight`) to `CubeScene` / `CubeMesh` (pulsing glow on highlighted stickers, soft dim on non-highlighted stickers; static glow under `prefers-reduced-motion`).
- Replace the dense multi-paragraph lesson body with 2–3 short, scannable numbered steps containing inline clickable **spotlight chips**.
- Group algorithm moves into **annotated beats** that highlight live during playback and can be clicked individually to play just that beat on the 3D cube.
- Add a **Live 3D Case Switcher** under the cube for multi-case lessons so learners can jump to their exact case and watch/step through it.
- Add a **Rotate Front (F)** toggle on orientation-relevant lessons so learners can cycle any of the four side faces (green, orange, blue, red) to Front while keeping yellow on top and white on bottom.
- Maintain full Vietnamese (`vi`) and English (`en`) parity, following `docs/superpowers/specs/vi-glossary.md`, and keep all existing `Try it yourself` challenges and unit tests green.

### Non-Goals
- Changing the solver, curriculum stage order, algorithm notations, Practice screen, or Library screen.
- Replacing the single-page lesson layout with a slide-by-slide wizard.
- Adding automated camera-orbit animations (`OrbitControls` stays free for the learner to drag at any time).

### Anti-Goals
- Long walls of prose.
- Implying green is always Front (F).
- Breaking `Try it yourself` verification or `beginner.test.ts` curriculum invariants.

## Approaches Considered

| Approach | Description | Trade-offs |
|---|---|---|
| **A — Spotlight + Beats** | Short steps with clickable 3D spotlight chips + annotated algorithm beats; keeps static 2D cards for alternate cases. | Fastest to ship, but multi-case lessons (Right hook 1×/3×/5×, Yellow cross Dot/L/Line, stuck pieces) still rely on static flat diagrams or prose. |
| **B — Spotlight + Beats + Live 3D Case Switcher *(Selected)*** | Everything in A, plus an interactive **Case Switcher** right under the 3D cube (and dynamic **Rotate Front (F)** control). Keeps 2D diagrams only as compact "Expected result" references. | Requires defining preset cube states and spotlight sticker indices per lesson, but eliminates walls of text and lets beginners match the cube in their hands in one click. |
| **C — Slide-by-Slide Wizard** | Replaces the lesson page with a multi-step wizard (1 idea per screen). | Minimal text per screen, but hides the lesson overview and algorithm while reading setup, and requires rewriting the `Lesson` screen flow. |

**Decision:** **Approach B**, chosen by the user after testing interactive mockups of all three approaches.

## Design

### 1. 3D Sticker Spotlighting (`CubeScene` & `CubeMesh`)
- Add an optional `highlight?: readonly number[]` prop (indices `0..53` into `CubeState`) to `CubeScene` and `CubeMesh`.
- When `highlight` is non-empty:
  - Highlighted stickers receive an emissive glow that pulses gently in `useFrame` (static bright emissive when `prefers-reduced-motion` is enabled).
  - Non-highlighted stickers softly dim (reduced brightness/intensity) while keeping the plastic cubie body unchanged so the cube remains readable.
- When `highlight` is empty or omitted, all stickers render with their normal un-dimmed appearance.
- **Tracking moving pieces during beats *(architectural call)*:** Expose a small pure helper `permuteIndices(indices: readonly number[], move: Move): number[]` (using `src/core/cube/cube3.ts`'s `CW_PERM`) so that as each move in a multi-move beat lands, the active 3D spotlight follows the moving stickers automatically (e.g., keeping the glow on the white corner throughout `R U' R'` instead of snapping off onto unrelated facelets).

### 2. Horizontal Front-Face Rotation (`rotateY`)
- Add a pure helper `rotateCubeY(state: CubeState, quarterTurns: number): CubeState` that rotates the entire cube horizontally around the U–D axis (keeping yellow on U and white on D, cycling the 4 side faces).
- **Why state rotation instead of camera rotation:** Rotating the displayed preset state by `y` means all facelet indices (`U8`, `F2`, `R0`, `F4`, `R4`, etc.) and all algorithm moves (`R U R' U'`, `U R U' R' U' F' U F`, etc.) remain **100% invariant** — every spotlight chip, beat highlight, and playback sequence automatically works for any Front face!
- On lessons with `canRotateFront: true` — specifically `notation-hold`, `notation-moves` (wired in `LessonPlayground`), and all 8 algorithm / last-layer lessons (`first-layer-right-hook`, `second-layer-right`, `second-layer-left`, `yellow-cross-cases`, `orient-corners-sune`, `orient-corners-mirror`, `permute-corners-cycle`, `permute-corners-edges`) — render a compact control under the 3D scene: `Rotate Front (F): <Current Front Color>` (cycling Green → Orange → Blue → Red). `cross-build` omits `canRotateFront` so its interactive cross solver & hint stay untouched without modifying solver code *(architectural call)*.
- `Try it yourself` mode resets to the canonical `tryInitial` state (or applies the same `rotateCubeY` consistently if needed — default: reset to canonical `tryInitial` on entering Try-it so `checkTryIt` requires zero changes).

### 3. Structured Interactive Lesson Guide (`src/ui/lesson/lessonGuide.ts`)
Each of the 11 lessons gets a structured `LessonGuide` entry (structural data in `lessonGuide.ts`, localized strings in `src/i18n/vi.ts` and `src/i18n/en.ts`):

- **`steps`**: 2–3 short numbered steps. Each step is an array of inline segments: plain text or `{ spotlight: string; labelKey: MessageKey }` clickable chips.
  - Clicking a chip toggles that spotlight on the 3D cube (clicking the active chip clears it; a small "Clear highlight" button also clears it).
- **`spotlights`**: `Record<string, { labelKey: MessageKey; stickers: readonly number[] }>` defining exact facelet indices (`0..53`) for each chip.
- **`cases?`**: Preset cases for multi-case lessons, shown as a compact pill row under the 3D cube with a 1-line live note:
  - `first-layer-right-hook`: White facing Right (1×), White facing Up (3×), White facing Front (5×), Stuck in bottom layer (pop out 1×).
  - `second-layer-right`: Matches Front → goes right, Stuck in middle layer.
  - `second-layer-left`: Matches Right → goes left, Stuck in middle layer.
  - `yellow-cross-cases`: Dot (0 edges), L shape (9 & 12 o'clock), Line (horizontal).
  - `orient-corners-sune`: 1 yellow corner ("fish" at front-left, 1× solve), 0 or 2 yellow corners.
  - `orient-corners-mirror`: 1 yellow corner (mirrored at front-right, 1× solve).
  - `permute-corners-cycle`: 1 matching corner locked at front-left, 0 matching corners.
  - `permute-corners-edges`: 1 solved side at back (B), No solved side yet.
  - `permute-corners-edges` *(architectural call)*: Even though `beginnerCurriculum` has `algorithmRefs: []` for this lesson (kept unchanged to preserve `beginner.test.ts`), `LessonPlayground` renders a live 3D `CubeScene` + `PlayerBar` driven by `lessonGuide`'s combo sequence (`Sune + U + Mirror sune + U'`) with 4 annotated beats (`Sune` → `U` → `Mirror sune` → `U'`) and its 2 cases (`1 solved side at Back (B)`, `No solved side yet`).
  - **Multi-repeat & intermediate case playback *(architectural call)*:**
    - For Right hook `3×` and `5×` cases, Play runs all repeats (12 or 20 moves) while the 4 beat cards (`R`, `U`, `R'`, `U'`) stay as a single looping cycle with a live repeat indicator (e.g. `Repeat 2 / 3`).
    - For all other non-canonical cases (Yellow cross `Dot` → `L`, `L` → `Line`; Second layer `Stuck` → pops edge out; Sune `0/2` → reaches fish; Corner cycle `0 matching` → creates 1 matching; Top edges `No solved side` → creates 1 solved side), Play runs **one application** of the algorithm so the learner sees the exact intermediate result described in the case note.
    - Clicking an individual beat card while on a non-default or stuck case switches back to the canonical `1×` setup for that algorithm and plays that beat cleanly.
- **`beats?`**: Per-algorithm breakdown into 2–4 meaningful phases (`{ moves: readonly Move[], titleKey, descKey, highlight: readonly number[] }`):
  - `right-hook`: `R` (Up), `U` (Away), `R'` (Down), `U'` (Back).
  - `second-layer-right`: `U` (Push away), `R U' R'` (Lift & pair white corner), `U' F' U F` (Insert pair).
  - `second-layer-left`: `U'` (Push away), `F' U F` (Lift & pair white corner), `U R U' R'` (Insert pair).
  - `yellow-cross`: `F` (Open front door), `R U R' U'` (One Right hook), `F'` (Close front door).
  - `sune`: `R U R'` (Lift front-right pair), `U` (Push it further), `R U2 R'` (Catch & drop pair back).
  - `sune-mirror`: `L' U' L` (Lift front-left pair), `U'` (Push it further), `L' U2 L` (Catch & drop pair back).
  - `corner-cycle`: `R' F R' B2` (Beat 1), `R F' R' B2` (Beat 2 — mirrored), `R2` (Close).
  - `createPlayback` already accepts `steps: readonly (readonly Move[])[]` and exposes `locateMove(steps, index)` and `step()`! Passing the beat move arrays directly to `createPlayback` enables both live beat highlighting during full playback and single-beat playback when clicking a beat card.
- **2D Visual Guide (`LessonVisualGuide`)**: Keep the compact `goal` ("Expected result") card (and Daisy cards on `cross-build`), while removing redundant static `setup` flat nets on lessons that now have the interactive 3D Case Switcher + Spotlight.
- **Concise `beginner.vi.ts` / `beginner.en.ts` bodies**: Shorten `lessons[id].body` back to a crisp 1–2 sentence intro (preserving every algorithm notation string required by `beginner.test.ts`), since the interactive steps, spotlight chips, case switcher, and annotated beats now carry the teaching.

### 4. Interaction & State Rules
- **Spotlight precedence:**
  - In `watch` mode while an algorithm is actively playing, the active beat's `highlight` drives the 3D spotlight.
  - When paused/idle, clicking a spotlight chip, case pill, or beat card sets the active spotlight.
  - Entering `Try it yourself` clears the spotlight, resets `frontRot` to `0`, and loads `tryInitial`.
- **Single-beat click:** Clicking beat `k` on an algorithm jumps the playback to the cube state right before beat `k`, sets the spotlight to beat `k`'s `highlight`, and plays just beat `k` (via `playback.step()`).

## What's Left to the Builder
- Exact Three.js emissive color/pulse amplitude and dimming factor tuning across both Toy Box and Night Session themes.
- Exact CSS layout and responsive grid styling for the spotlight chips, case switcher pills, and beat cards.
- Helper design for jumping a `Playback` to a specific beat index (either extending `createPlayback` with a `jumpToStep(stepIndex)` method or creating a fresh playback seeded at the beat's starting state).
- Exact unit tests covering `rotateCubeY`, `CubeMesh` highlight materials, `lessonGuide` integrity across all 11 lessons and both locales, and `Lesson` screen interactions (clicking chips, switching cases, clicking beats, rotating Front face).
