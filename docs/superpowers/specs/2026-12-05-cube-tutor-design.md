# Cube Tutor — Design

Date: 2026-12-05
Status: drafted, pending builder review
Repo: `maiqd/cube-tutor` (private for now)

## Intent and the why

The owner wants to learn to solve a real 3x3 Rubik's cube in real life, and wants
a beautiful web app that teaches it. The app is a **hybrid**: a guided course
wrapped around a live, interactive 3D cube. Lessons teach each algorithm with
animation on the cube itself; a **method-aware solver** takes any scrambled cube
and solves it the way the course taught — layer by layer, using only the
algorithms from the current method — instead of spitting out an alien optimal
solution. The app must be shareable with friends via a single link (static web,
nothing to install), and the codebase must be **easy to extend**: more cube
types (2x2, 4x4, …) and harder methods (F2L, CFOP) should plug in later without
rework.

## Goals

- Teach a true beginner to solve any scrambled 3x3 in real life, using only the app.
- Grade content easy → hard: a staged curriculum with clear progression.
- Method-aware solver: solves "the way you were taught", with annotated, step-by-step output.
- UI/UX is the heart of the app: beautiful, joyful, fluid, works on desktop and phone.
- Shareable: one link, no install, no login.
- Extensible architecture: cube types and methods are plugins behind stable interfaces.

## Non-goals (v1)

- No backend, no accounts, no cloud sync (progress lives in the browser).
- No camera/photo cube recognition.
- No 2x2 / 4x4 / Pyraminx content (architecture support only).
- No full CFOP content (beginner method only; CFOP plugs in later).
- No native apps. No i18n (English UI).

## Anti-goals

- Don't let visual polish obscure learning clarity — every animation exists to teach.
- Don't build a pure calculator: an optimal ~20-move solution is demoralizing to a learner.
- Don't front-load all algorithms at once; the journey reveals them gradually.
- Don't require installs, logins, or payments.

## Constraints

- Static web app, 100% client-side; free hosting (GitHub Pages).
- Progress persists in `localStorage` only.
- Modern evergreen browsers + mobile browsers; touch and mouse both fully supported.
- GitHub Pages on a free account requires a **public** repo. Keep the repo private
  during development; flip to public + enable Pages when ready to share (owner
  decision at that time, one command).

## Approaches considered

1. **App shape** — *pure tool* (simulator + solver + reference) vs *pure course*
   (linear lessons + quizzes) vs **hybrid** (guided course wrapped around a live
   cube). Chosen: **hybrid** — the only shape that both teaches and shows off;
   a tool doesn't teach, a course wastes the cube. *(Owner picked this.)*
2. **Solver engine** — *optimal solver* (Kociemba two-phase, ~20 moves for any
   scramble) vs **method-aware solver** (layer-by-layer, only the method's
   algorithms) vs both. Chosen: **method-aware first**; an optimal solver may be
   added later as a "wow" mode behind the same interface. *(Owner picked this.)*
3. **Cube engine generalization** — a general NxNxN cubie engine vs a 3x3 engine
   behind clean interfaces. Chosen: **3x3 engine behind interfaces now**. A
   general NxNxN engine is a research-grade task; the interfaces + registries
   keep the door open so adding 2x2/4x4 later is "implement the interface", not
   "rewrite the app". *(My call, with reason.)*
4. **Stack** — React + Vite + TypeScript + react-three-fiber vs Svelte/SvelteKit
   vs vanilla JS. Chosen: **React + Vite + TS + R3F (+ drei, zustand,
   framer-motion)** — richest 3D ecosystem, best fit for the polish requested.
   Svelte is lighter but the 3D ecosystem is thinner; vanilla costs the polish.
   *(My call.)*
5. **Hosting** — GitHub Pages vs Netlify/Vercel vs local-only. Chosen: **GitHub
   Pages** — free, same repo, one link, CI on push. *(My call.)*

## Product design

### Screens and flows

1. **Home** — hero: the 3D cube slowly turning. Primary CTA "Learn the 3x3" (or
   "Continue" if progress exists). Cube-type picker: 3x3 enabled; 2x2 / 4x4 /
   Pyraminx visible but disabled with a "soon" badge — honest roadmap signaling,
   and the picker is the extension point made visible.
2. **Learning path** — the stage map, easy → hard: each stage is a node showing
   title, one-line goal, algorithm count, and state (locked / in-progress /
   done). Visual progression is the motivation engine.
3. **Lesson** — the 3D cube center-stage. Algorithm notation shown move-by-move
   with the current move highlighted; **Play** animates the algorithm on the
   cube; **Try it** challenges the learner to perform the algorithm themselves on
   the virtual cube (validated against the expected resulting state — pass =
   lesson complete). Progress saved per lesson.
4. **Practice** — enter a scramble three ways: **Scramble** button (random
   ~20-move HTM scramble), typing moves on the keyboard, or twisting the cube
   directly. Then **Solve it**: the method-aware solver produces an annotated
   walkthrough — each step grouped by sub-goal ("First, the white cross…") with
   the algorithm it uses referenced back to its lesson. Playback controls:
   play/pause, step, speed. If only part of the method is learned, the solver
   solves as far as the learned stages allow and the UI celebrates concrete
   progress ("You can solve the first two layers — keep going!").
5. **Library** — algorithm reference cards, sorted by stage. Learned algorithms
   full-color and animated; not-yet-learned ones greyed with "unlock at stage X"
   — the journey gives the library meaning.

### Curriculum (v1: the beginner method)

Cube convention: **white face on the bottom, no flipping the cube** — bottom
layer → middle layer → top (yellow) layer. Simplest mental model for beginners;
lessons and solver both assume it.

| Stage | Title | What it teaches | Algorithms |
|---|---|---|---|
| 0 | Meet the cube | Holding the cube, notation (U D L R F B, `'`, `2`) | none |
| 1 | The white cross | Building the bottom cross by intuition | none (solver uses search) |
| 2 | First-layer corners | The "right hook" | `R U R' U'` |
| 3 | Second-layer edges | Inserting middle edges | `U R U' R' U' F' U F`, `U' F' U F U R U' R'` |
| 4 | The yellow cross | Edge orientation cases (dot / L / line) | `F R U R' U' F'` |
| 5 | Orient last corners | Yellow stickers up (sune family) | `R U R' U R U2 R'` (+ mirror) |
| 6 | Permute last corners | Placing the last corners | `R' F R' B2 R F' R' B2 R2` *(corrected, see note)* |

≈ 7 distinct algorithms — genuinely enough to solve any scrambled 3x3 in real
life. Stage completion = all lessons read + Try-it challenges passed. Later
methods (F2L intuition, 2-look OLL/PLL, full CFOP) register as new methods; the
stage system needs no rework.

### Solver contract

- `solve(state, { allowedStages })` → `Solution { solved, steps, solvedStages }`.
- Stages 1–2 may use bounded search (cross placement, corner placement);
  stages 3–6 are finite case tables (eject-and-reinsert, case recognition).
- Every `SolutionStep` carries: moves, a plain-language goal, an optional
  teaching note, and a reference to the curriculum algorithm it exercises.
- Input validation first: parity / twist / flip checks; an unsolvable state gets
  a friendly "this cube can't be solved by turning" message, never a crash.
- Correctness is enforced by tests: applying the solution to the input state
  must yield a solved cube, property-tested over random scrambles × learned-stage
  combinations.

## Architecture

### Extensibility model (the owner's explicit requirement)

Everything beyond 3x3/beginner is a **plugin behind a stable interface**:

```ts
interface CubeEngine {          // one per cube type; v1 registers "3x3"
  readonly typeId: string;
  solved(): CubeState;
  applyMoves(state: CubeState, moves: Move[]): CubeState;
  scramble(length?: number): CubeState;
  isSolved(state: CubeState): boolean;
  validate(state: CubeState): ValidationResult;
}

interface SolveStrategy {       // one per method; v1 registers "beginner"
  readonly methodId: string;
  solve(state: CubeState, opts: SolveOptions): Solution;
}

interface CurriculumModule {    // one per method; data-driven
  readonly methodId: string;
  stages: Stage[];              // Stage { id, title, goal, lessons, algorithms }
}
```

Registries (`cubeTypes`, `methods`) map ids → modules. Adding 2x2 = implement
`CubeEngine` + `SolveStrategy` + `CurriculumModule` and register; adding CFOP =
a new method module. The core never imports React; the renderer consumes
`CubeState` and never owns logic.

### Modules

- `core/` — pure TypeScript, zero framework deps, unit-tested (vitest):
  - `core/cube/` — 3x3 facelet engine, move algebra + parser (HTM), scramble
    generation, state validation.
  - `core/solver/` — `SolveStrategy` interface, `BeginnerMethodSolver`
    (stage pipeline: search stages + case-table stages), solution annotation.
  - `core/curriculum/` — data model + v1 beginner-method data (stages, lessons,
    algorithms, case tables).
- `ui/` — React: R3F scene (cube mesh, twist animation, orbit), zustand store
  (progress, current stage, playback), framer-motion for UI transitions,
  screens per the flow above.
- `deploy/` — GitHub Actions workflow → GitHub Pages; Vite `base` set for the
  project-pages path.

### Testing

- Core unit tests: move algebra, parser, scramble, validation, solver per stage.
- Property tests: random scramble → solver output actually solves (per learned-
  stage combination); invalid states rejected cleanly.
- Curriculum data integrity: every algorithm's moves parse; every lesson's
  algorithm refs resolve.
- E2E smoke (playwright, stretch): home → lesson → Try-it → practice → solve.

### Visual direction

Requirements, not prescriptions — the look is the builder's call (frontend-design
skill): the 3D cube is the hero everywhere; fluid 60fps motion; satisfying twist
animation (subtle easing; optional soft sound, mutable); standard notation with
clear move highlighting; works fully with touch-only and mouse-only; keyboard
navigable; `prefers-reduced-motion` respected; playful but not childish; reads
well on a phone. The owner will react to mockups before implementation locks in.

### What's left to the builder

- The visual design language (colors, typography, stage-map look) — propose via
  mockups for the owner to react to.
- Face-twist gesture details (drag-on-face direction detection, touch ergonomics).
- Exact case tables for stages 3–6 (guarded by the property tests above).
- Lesson copy — builder drafts, owner reviews.
- Sound design (optional, subtle, mutable).
- E2E depth.

### Suggested build order

1. Scaffold: Vite + React + TS + R3F + zustand + vitest; Actions/Pages skeleton.
2. Core engine: 3x3 state, moves, parser, scramble, validation (+ tests).
3. Beginner solver: search stages + case-table stages (+ property tests).
4. Curriculum data + progress store (localStorage).
5. 3D cube component: render, animate, keyboard + gesture input.
6. Screens: home → path → lesson (Try-it) → practice → library.
7. Polish: motion, responsive, a11y, sound.
8. Deploy to Pages (flip repo public when the owner is ready to share).

### Builder-check notes (2026-12-05)

The reviewer subagent stalled twice (cancelled mid-run); per the process
fallback the check was done by reading the doc directly as the builder.
Nothing important is left for the owner. Minor calls settled:

- **Stage order verified**: orient corners (5) must come before permute (6) —
  the sune family alters orientation *and* permutation, while
  `U R U' L' U R' U' L` is a pure corner 3-cycle that preserves orientation,
  so this is the only order that works with this algorithm set. *(Verified.)*
- **Correction (Task 7, 2026-12-06)**: engine verification showed `U R U' L' U R' U' L` twists the corners it
  moves (it is not orientation-preserving), and the mirror sune must be `L' U' L U' L' U2 L`. Stage 6 therefore
  teaches the orientation-preserving A-perm `R' F R' B2 R F' R' B2 R2`, and the stage also places the top edges
  (via the sune family already taught). Orient-before-permute order stands.
- **Pages routing**: client-side router with basename `/cube-tutor/`; hash
  routing or a `404.html` fallback so deep links survive on GitHub Pages.
  *(Builder's call.)*
- **Version pins at scaffold**: React 19 + @react-three/fiber v9 + matching
  drei. *(Builder's call.)*
- **Empty-progress Practice**: "Solve it" is always available; with no stages
  learned yet it points the learner to the journey first. *(Builder's call.)*