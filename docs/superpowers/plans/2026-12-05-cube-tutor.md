# Cube Tutor v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static web app that teaches a true beginner to solve a real 3x3 cube — staged curriculum with animated algorithms on an interactive 3D cube, plus a method-aware solver that solves any scramble the way the course taught.

**Architecture:** Pure-TypeScript core (`src/core`) with a facelet 3x3 engine, a staged method-aware solver, and data-driven curriculum; a React UI (`src/ui`) with an R3F 3D cube, hash-routed screens, and a zustand progress store persisted to localStorage. Cube types and methods are plugins behind `CubeEngine` / `SolveStrategy` / `CurriculumModule` interfaces registered in `src/core/registry.ts`.

**Tech Stack:** React 19, Vite, TypeScript, three + @react-three/fiber v9 + @react-three/drei, zustand, framer-motion, vitest, @testing-library/react, Playwright (smoke/E2E), GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-05-cube-tutor-design.md`

## Global Constraints

- All commands run from the repo root `/Users/datmai/Code/cube-tutor`.
- 100% client-side static app: no backend, no accounts, no network calls except static assets.
- Progress persists in localStorage only, key `cube-tutor/progress/v1`; app must work when storage is unavailable (in-memory fallback, no crash).
- English-only UI.
- `src/core/**` imports nothing from React, the DOM, or zustand — pure TypeScript.
- v1 registers exactly one cube type (`3x3`) and one method (`beginner`); extension happens through the interfaces, never special cases.
- Convention: white on the bottom — solved cube has D face white, U face yellow; solver stages and lessons assume this (no cube flipping).
- Touch, mouse, and keyboard all fully supported; screens keyboard-navigable; `prefers-reduced-motion` respected.
- GitHub Pages: Vite `base: '/cube-tutor/'`, hash routing; repo stays private until the owner is ready to share.
- Node 22 / npm 11. TDD: vitest for every core module; the solver is guarded by property tests. Commit at the end of every task.

## Review Focus

1. **Impossible cube state** entered in Practice (e.g. two stickers swapped) → expect a friendly "this cube can't be solved by turning" message, never a crash or a garbage walkthrough. Pinned by Tasks 3, 7, 15.
2. **Typo or empty scramble** typed into Practice → expect an inline parse error / disabled Solve button, never a crash. Pinned by Tasks 2, 15.
3. **Partially-learned** user hits "Solve it" → expect a partial solution solving exactly the learned stages plus a progress celebration, never a full spoiler or an error. Pinned by Tasks 7, 15.
4. **Refresh or deep link** on a hash route (GitHub Pages) → expect the right screen to load, never a 404. Pinned by Task 12.
5. **prefers-reduced-motion** user → expect animations suppressed and the app fully usable. Pinned by Tasks 10, 17.

---

### Task 1: Scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/App.test.tsx`, `src/test-setup.ts` (via scaffold + edits)

**Interfaces:**
- Consumes: nothing (first task).
- Produces: a running Vite + React + TS app with vitest configured (`npm test`), dependencies installed, `base: '/cube-tutor/'` set. Later tasks build on `npm run dev`, `npm test`, `npm run build`.

- [x] **Step 1: Scaffold Vite react-ts into the repo** (non-interactive; scaffold into a temp dir because the repo root already has files):

```bash
tmp=$(mktemp -d) && npm create vite@latest "$tmp/scaffold" -- --template react-ts && cp README.md "$tmp/README.keep" && cp -R "$tmp/scaffold/." /Users/datmai/Code/cube-tutor/ && cp "$tmp/README.keep" README.md && rm -rf "$tmp"
```

Expected: `package.json`, `vite.config.ts`, `index.html`, `src/` present; `.git` and the existing `README.md` untouched (the scaffold ships its own README — the `cp` back is what stops it clobbering ours).

> **Deviation (as implemented, Task 1):** with create-vite@9.4.0 the command above mis-resolves the target path relative to cwd; the implementer scaffolded to a verified temp path, copied, and restored `README.md` — final state identical. Also merge the scaffold's `.gitignore` with the repo's existing `.superpowers/` entry rather than letting it clobber.

- [x] **Step 2: Install dependencies**

```bash
npm install
npm install three @react-three/fiber @react-three/drei zustand framer-motion
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom @types/three
```

- [x] **Step 3: Configure tooling** — in `vite.config.ts`: use `defineConfig` from `vitest/config` (the older `/// <reference types="vitest" />` style no longer types the `test` block under vitest 5 — it fails `tsc -b` with TS2769), set `base: '/cube-tutor/'`, and add a `test` block: `{ environment: 'jsdom', globals: true, setupFiles: ['./src/test-setup.ts'] }`. Create `src/test-setup.ts` containing `import '@testing-library/jest-dom/vitest';`. Add `"vitest/globals"` to the app tsconfig compilerOptions `types` array (keep `vite/client`). Add npm scripts: `"test": "vitest run"`, `"test:e2e": "playwright test"`.

- [x] **Step 4: Write the failing smoke test** — `src/App.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import App from './App';

test('app renders the title', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /cube tutor/i })).toBeInTheDocument();
});
```

- [x] **Step 5: Run `npm test`** — Expected: FAIL (placeholder App has no heading).

- [x] **Step 6: Implement minimal `src/App.tsx`** — render `<main><h1>Cube Tutor</h1></main>` (placeholder; real screens come in Tasks 12–16). Delete the scaffold's `src/App.css` usage.

- [x] **Step 7: Run `npm test` and `npm run build`** — Expected: PASS; build succeeds.

- [x] **Step 8: Commit**

```bash
git add -A && git commit -m "chore: scaffold Vite + React + TS + R3F + vitest"
```

---

### Task 2: Move notation

**Files:**
- Create: `src/core/cube/types.ts`, `src/core/cube/moves.ts`
- Test: `src/core/cube/moves.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces (used by Tasks 3–8, 10, 14–16):
  - `type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B'`
  - `type Turn = '' | "'" | '2'`
  - `interface Move { face: Face; turn: Turn }`
  - `class NotationError extends Error`
  - `parseNotation(input: string): Move[]` — HTM subset, uppercase faces only (input layers normalize case before calling); `''` → `[]`; any invalid token throws `NotationError`
  - `formatMoves(moves: Move[]): string` — space-separated HTM, e.g. `"R U' F2"`
  - `invertMove(m: Move): Move` — `'' ↔ "'"`, `'2'` unchanged
  - `invertMoves(moves: Move[]): Move[]` — reverse order, invert each

- [x] **Step 1: Write the failing tests** — `src/core/cube/moves.test.ts`:

```ts
parseNotation("R U R' F2") → [{face:'R',turn:''},{face:'U',turn:''},{face:'R',turn:"'"},{face:'F',turn:'2'}]
parseNotation("") → []
parseNotation("X") throws NotationError
parseNotation("R''") throws NotationError
parseNotation("U2") → [{face:'U',turn:'2'}]
formatMoves(parseNotation("R U' F2")) === "R U' F2"
invertMoves(parseNotation("R U")) deep-equals parseNotation("U' R'")
invertMove({face:'R',turn:'2'}) → {face:'R',turn:'2'}
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL (modules not defined).

- [x] **Step 3: Implement** in `src/core/cube/types.ts` + `moves.ts`: tokenizer splits on whitespace; each token must match `^([UDLRFB])(['2]?)$` or throw `NotationError` naming the bad token.

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/core && git commit -m "feat: move notation parser and formatter"`

---

### Task 3: 3x3 engine + validation

**Files:**
- Create: `src/core/cube/cube3.ts`, `src/core/cube/validate.ts`
- Test: `src/core/cube/cube3.test.ts`, `src/core/cube/validate.test.ts`

**Interfaces:**
- Consumes: `Move`, `parseNotation`, `invertMoves` (Task 2).
- Produces (used by Tasks 4–9, 11, 15):
  - `type Sticker = 'W' | 'Y' | 'G' | 'B' | 'O' | 'R'`
  - `type CubeState = string` — 54 facelets in order U R F D L B, 9 per face, row-major as seen from that face
  - `SOLVED_3x3: CubeState` — U=yellow, R=orange, F=green, D=white, L=red, B=blue (white-on-bottom convention)
  - `interface CubeEngine { readonly typeId: string; readonly solved: CubeState; applyMoves(state: CubeState, moves: Move[]): CubeState; isSolved(state: CubeState): boolean; scramble(length?: number): CubeState; validate(state: CubeState): ValidationResult }`
  - `engine3x3: CubeEngine` — `scramble()` defaults to 20 moves, never returns a solved state; its `validate` delegates to the function below
  - `type ValidationResult = { ok: true } | { ok: false; reason: string }`
  - `validate(state: CubeState): ValidationResult` — checks length, corner-permutation parity vs edge-permutation parity, corner twist ≡ 0 (mod 3), edge flip ≡ 0 (mod 2); friendly `reason` strings
  - Two deliberate departures from the spec's interface sketch, both to keep the plugin seam honest: `solved` is a property rather than a `solved()` method (the solved state is a constant, not a computation), and `validate` sits on the engine so a future cube type brings its own rules instead of the solver pipeline special-casing 3x3.

- [x] **Step 1: Write the failing tests**:

```ts
SOLVED_3x3.length === 54
applyMoves(SOLVED_3x3, []) === SOLVED_3x3
// for each of the 18 moves m:
//   applyMoves(applyMoves(SOLVED_3x3, [m]), invertMoves([m])) === SOLVED_3x3
// for each face f: applyMoves(SOLVED_3x3, [f,f,f,f]) === SOLVED_3x3
// applying parseNotation("R U R' U'") six times to SOLVED_3x3 === SOLVED_3x3  (sexy move has order 6)
isSolved(SOLVED_3x3) === true
scramble(20).length === 54 && !isSolved(scramble(20)); scramble() uses 20; 50 draws never solved
validate(SOLVED_3x3).ok === true
validate(scramble()).ok === true
// swap any two stickers of SOLVED_3x3 → ok:false
// cyclically twist one corner's three stickers → ok:false
validate("abc").ok === false
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement `cube3.ts`** — standard facelet model (U1..U9, R1..R9, F1..F9, D1..D9, L1..L9, B1..B9); each of the 6 faces has a precomputed facelet-index permutation; `applyMoves` permutes indices (`'2'` applies twice); `scramble` draws random moves from the 18, avoiding an immediate same-face repeat, redrawing if the result is solved.

- [x] **Step 4: Implement `validate.ts`** — reconstruct corner/edge permutations and orientations from the facelets; edge orientation: an edge is oriented iff a W/Y sticker sits on a U or D facelet; corner orientation: index of the W/Y sticker among the corner's three facelets. Parity mismatch / nonzero twist sum / nonzero flip sum → `{ ok: false, reason }` with a human-readable reason (e.g. "two pieces are swapped — this cube can't be solved by turning").

- [x] **Step 5: Run `npm test`** — Expected: PASS.

- [x] **Step 6: Commit** — `git add src/core && git commit -m "feat: 3x3 facelet engine with scramble and validation"`

---

### Task 4: Solver contracts + pipeline

**Files:**
- Create: `src/core/solver/types.ts`, `src/core/solver/pipeline.ts`
- Test: `src/core/solver/pipeline.test.ts`

**Interfaces:**
- Consumes: `CubeState`, `Move`, `engine3x3` (Tasks 2–3). Validation comes from `engine.validate`, never a standalone import — that is what keeps the pipeline cube-agnostic.
- Produces (used by Tasks 5–8, 15):
  - `interface SolutionStep { moves: Move[]; goal: string; note?: string; algorithmRef?: string }`
  - `interface Solution { solved: boolean; steps: SolutionStep[]; solvedStages: number; error?: string }`
  - `interface StageSolver { readonly id: string; solve(state: CubeState): SolutionStep | null }` — `null` means "cannot/should not solve from this state"
  - `interface SolveOptions { allowedStages?: string[] }` — `undefined` = all stages; ids not matching a solver are skipped (e.g. `'notation'`)
  - `interface SolveStrategy { readonly methodId: string; solve(state: CubeState, opts?: SolveOptions): Solution }`
  - `runPipeline(state: CubeState, stages: StageSolver[], allowedStages: string[] | undefined, engine: CubeEngine): Solution` — validates first through `engine.validate(state)` (fail → `{ solved: false, steps: [], solvedStages: 0, error: reason }`); then runs stages in order that are allowed, applying each stage's moves to the working state via the engine and accumulating steps; `solvedStages` = stages run; `solved` = `engine.isSolved(final)`; a stage returning `null` stops the pipeline, keeping prior steps.

- [x] **Step 1: Write the failing tests** — with two fake stage solvers `a` and `b` (fixed move lists):

```ts
runPipeline(scrambled, [a, b], undefined, engine) → steps.length === 2 && solvedStages === 2
  && final state === applyMoves(scrambled, [...a.moves, ...b.moves])
runPipeline(scrambled, [a, b], ['a'], engine) → steps.length === 1 && solvedStages === 1
// stage returning null → pipeline stops: only prior steps kept
runPipeline(invalidState, [a], undefined, engine) → error set && steps === [] && solvedStages === 0
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement `pipeline.ts`** per the contract above.

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/core && git commit -m "feat: solver contracts and stage pipeline"`

---

### Task 5: Cross + first-layer stages (search)

**Files:**
- Create: `src/core/solver/cross.ts`, `src/core/solver/firstLayer.ts`
- Test: `src/core/solver/cross.test.ts`, `src/core/solver/firstLayer.test.ts`

**Interfaces:**
- Consumes: `CubeState`, `Move`, `engine3x3` (Tasks 2–3); `SolutionStep` shape (Task 4).
- Produces (used by Task 7):
  - `crossSolver: StageSolver` (id `'cross'`) — places the four white edges on D (W sticker on the D facelet + side color matching the adjacent center). Edge-by-edge bounded BFS: each edge is placed with a move set that never disturbs already-placed edges. `goal`/`note` set; no `algorithmRef` (stage 1 is intuitive).
  - `firstLayerSolver: StageSolver` (id `'first-layer'`) — places the four white corners between their side centers, preserving the cross; corner-by-corner bounded search with a move set that preserves placed corners + cross. `algorithmRef: 'right-hook'` (curriculum id, defined in Task 8).
  - Helpers `isCrossSolved(state: CubeState): boolean`, `isFirstLayerSolved(state: CubeState): boolean` (exported for tests and UI).

- [x] **Step 1: Write the failing tests**:

```ts
// over 100 random scrambles:
crossSolver.solve(state) !== null
isCrossSolved(applyMoves(state, crossSolver.solve(state)!.moves)) === true
// first layer:
after applying crossSolver then firstLayerSolver moves: isFirstLayerSolved === true
  && isCrossSolved still true (first-layer preserves the cross)
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement** both stage solvers with bounded search (depth-capped BFS; guaranteed to terminate; property tests above are the guard).

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/core && git commit -m "feat: cross and first-layer solver stages"`

---

### Task 6: Second-layer stage (case table)

**Files:**
- Create: `src/core/solver/secondLayer.ts`
- Test: `src/core/solver/secondLayer.test.ts`

**Interfaces:**
- Consumes: Task 5 helpers + Task 4 shapes.
- Produces (used by Task 7):
  - `secondLayerSolver: StageSolver` (id `'second-layer'`) — for each U-layer edge: insert right (algorithmRef `'second-layer-right'`) or left (`'second-layer-left'`); if the edge sits in its target slot flipped, or above the wrong slot, eject it first with the appropriate insert, then re-insert. `goal`/`note` set.
  - Helper `isSecondLayerSolved(state: CubeState): boolean`.

- [x] **Step 1: Write the failing test** — over 100 random scrambles: after applying cross + first-layer + second-layer moves, `isSecondLayerSolved === true` (bottom two layers solved, cross intact).

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement** the case table (finite cases: right insert, left insert, eject-and-reinsert variants). The property test is the guard; exact case enumeration is the builder's.

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/core && git commit -m "feat: second-layer solver stage"`

---

### Task 7: Last-layer stages + assembly + end-to-end

**Files:**
- Create: `src/core/solver/yellowCross.ts`, `src/core/solver/orientCorners.ts`, `src/core/solver/permuteCorners.ts`, `src/core/solver/beginner.ts`
- Test: `src/core/solver/lastLayer.test.ts`, `src/core/solver/beginner.test.ts`

**Interfaces:**
- Consumes: Tasks 4–6.
- Produces (used by Tasks 8, 15):
  - `yellowCrossSolver: StageSolver` (id `'yellow-cross'`) — cases dot / L / line / cross → moves built from algorithmRef `'yellow-cross'` (`F R U R' U' F'`) plus setup turns; must not disturb the first two layers.
  - `orientCornersSolver: StageSolver` (id `'orient-corners'`) — cases all-up / line / L / dot using the sune family, algorithmRef `'sune'` or `'sune-mirror'`.
  - `permuteCornersSolver: StageSolver` (id `'permute-corners'`) — pure corner 3-cycle, algorithmRef `'corner-cycle'` (as built: A-perm `R' F R' B2 R F' R' B2 R2`, not `U R U' L' U R' U' L` which twists corners; the stage also places top edges); test asserts it preserves corner orientation.
  - `beginnerSolver: SolveStrategy` — `methodId: 'beginner'`; assembles `[crossSolver, firstLayerSolver, secondLayerSolver, yellowCrossSolver, orientCornersSolver, permuteCornersSolver]` through `runPipeline`.

- [x] **Step 1: De-risk the yellow-cross algorithm** — write a test FIRST: build an F2L-solved state (apply cross + first-layer + second-layer solvers to a scramble), then apply `parseNotation("F R U R' U' F'")` and assert the first two layers are unchanged. If it fails, choose an F2L-preserving variant for the yellow-cross stage before building case tables — the end-to-end property test below is the final guard.

- [x] **Step 2: Write the failing end-to-end tests** — `src/core/solver/beginner.test.ts`:

```ts
// over 100 random scrambles:
//   const sol = beginnerSolver.solve(scramble)
//   sol.solved === true && sol.solvedStages === 6 && sol.error === undefined
//   applying every step's moves to the scramble === SOLVED_3x3
// partial: beginnerSolver.solve(scramble, { allowedStages: ['cross', 'first-layer'] })
//   → solved === false && solvedStages === 2 && steps only from those stages
//   && the resulting state satisfies isCrossSolved && isFirstLayerSolved
// invalid: beginnerSolver.solve(stateWithTwoStickersSwapped) → error set && steps === []
```

- [x] **Step 3: Run `npm test`** — Expected: de-risk test may FAIL (see Step 1); end-to-end tests FAIL.

- [x] **Step 4: Implement** the three last-layer stage solvers + `beginner.ts` assembly. If Step 1 failed, the yellow-cross stage uses the preserving variant chosen there.

- [x] **Step 5: Run `npm test`** — Expected: PASS (all, including property tests).

- [x] **Step 6: Commit** — `git add src/core && git commit -m "feat: last-layer solver stages and beginner method assembly"`

---

### Task 8: Curriculum + registry

**Files:**
- Create: `src/core/curriculum/types.ts`, `src/core/curriculum/beginner.ts`, `src/core/registry.ts`
- Test: `src/core/curriculum/beginner.test.ts`

**Interfaces:**
- Consumes: `Move`, `parseNotation` (Task 2); stage-solver ids (Tasks 5–7); `engine3x3`, `beginnerSolver`.
- Produces (used by Tasks 9, 13–17):
  - `interface Algorithm { id: string; name: string; notation: string; moves: Move[]; description: string }`
  - `interface Lesson { id: string; title: string; body: string; algorithmRefs: string[]; challengeAlgorithmId?: string }`
  - `interface Stage { id: string; title: string; goal: string; order: number; lessons: Lesson[]; algorithms: Algorithm[] }`
  - `interface CurriculumModule { methodId: string; stages: Stage[] }`
  - `beginnerCurriculum: CurriculumModule` — stage ids in order: `'notation'`, `'cross'`, `'first-layer'`, `'second-layer'`, `'yellow-cross'`, `'orient-corners'`, `'permute-corners'`. Algorithm ids + notation: `'right-hook'` = `R U R' U'`; `'second-layer-right'` = `U R U' R' U' F' U F`; `'second-layer-left'` = `U' F' U F U R U' R'`; `'yellow-cross'` = `F R U R' U' F'`; `'sune'` = `R U R' U R U2 R'`; `'sune-mirror'` = `L' U' L U' L' U2 L`; `'corner-cycle'` = `R' F R' B2 R F' R' B2 R2` (orientation-preserving A-perm; the originally planned `U R U' L' U R' U' L` twists corners — verified in Task 7). The permute-corners lesson copy must also explain that the last stage places the top edges, using the already-taught sune family (Task 7 solver does this inside the same stage). Lessons with `challengeAlgorithmId` for every algorithm-teaching lesson (stages 2–6); `'notation'` stage has `algorithms: []`. Lesson `body` copy is drafted here (short, encouraging, beginner-friendly) — owner reviews later.
  - `src/core/registry.ts`: `cubeTypes: Map<string, CubeEngine>` (`'3x3'` → `engine3x3`); `methods: Map<string, { strategy: SolveStrategy; curriculum: CurriculumModule }>` (`'beginner'` → `{ beginnerSolver, beginnerCurriculum }`).

- [x] **Step 1: Write the failing tests**:

```ts
beginnerCurriculum.stages.length === 7
stage ids deep-equal ['notation','cross','first-layer','second-layer','yellow-cross','orient-corners','permute-corners']
// every algorithm: parseNotation(algorithm.notation) deep-equals algorithm.moves
// every lesson.algorithmRefs id exists among its own stage's algorithms
// every stage has >= 1 lesson; 'notation' stage algorithms === []
// registry: cubeTypes.get('3x3') === engine3x3
//   && methods.get('beginner') has strategy.methodId === 'beginner' and the curriculum
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement** types + data + registry.

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/core && git commit -m "feat: beginner curriculum data and plugin registry"`

---

### Task 9: Progress store

**Files:**
- Create: `src/ui/state/progressStore.ts`
- Test: `src/ui/state/progressStore.test.ts`

**Interfaces:**
- Consumes: `CurriculumModule` (Task 8).
- Produces (used by Tasks 13–17):
  - `interface ProgressStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }`
  - `PROGRESS_KEY = 'cube-tutor/progress/v1'`
  - `interface ProgressData { completedLessons: string[]; soundOn: boolean }`
  - `createProgressStore(storage?: ProgressStorage)` — zustand **vanilla** store (`zustand/vanilla`, no React import): state `ProgressData` + actions `completeLesson(id: string)`, `toggleSound()`, `reset()`; hydrates from storage at creation; persists on every change; `storage` defaults to `globalThis.localStorage` when available, else an in-memory fallback.
  - `progressStore` — the app singleton, `createProgressStore()` with default storage. The factory stays React-free; screens bind to the singleton with `useStore(progressStore, selector)` from `zustand`.
  - `selectLearnedStageIds(data: ProgressData, curriculum: CurriculumModule): string[]` — a stage is learned when ALL its lessons are in `completedLessons`.
  - `selectStageStatus(data: ProgressData, curriculum: CurriculumModule, stageId: string): 'locked' | 'in-progress' | 'done'` — checked in order: all of the stage's lessons complete → `'done'`; any earlier stage not `'done'` → `'locked'`; else → `'in-progress'`. Stage 0 has no earlier stage, so it is never locked.

- [x] **Step 1: Write the failing tests** — with a `MemoryStorage` fake:

```ts
// completeLesson('l1') → state.completedLessons includes 'l1' && storage[PROGRESS_KEY] written
// a fresh store over the same storage restores completedLessons
// reset() → empty state && storage cleared
// selectLearnedStageIds: only stages whose lessons are ALL complete
// selectStageStatus: stage 0 never locked; stage N locked until N-1 done; done when all lessons complete
// storage unavailable (pass undefined, no globalThis.localStorage) → in-memory fallback, no crash
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement** with `create` from `zustand/vanilla`.

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/ui && git commit -m "feat: progress store with localStorage persistence"`

---

### Task 10: Twist controller + keyboard input buffer

**Files:**
- Create: `src/ui/scene/twistController.ts`, `src/ui/scene/inputMap.ts`
- Test: `src/ui/scene/twistController.test.ts`, `src/ui/scene/inputMap.test.ts`

**Interfaces:**
- Consumes: `Move`, `engine3x3`, `CubeState`, `SOLVED_3x3` (Tasks 2–3).
- Produces (used by Tasks 11, 14–16):
  - `interface TwistControllerOptions { durationMs?: number; reducedMotion?: boolean }`
  - `interface TwistController { enqueue(moves: Move[]): void; tick(dtMs: number): void; subscribe(listener: () => void): () => void; readonly cube: CubeState; readonly queue: Move[]; readonly phase: 'idle' | 'animating' }` — `createTwistController(opts?): TwistController`; pure state machine; each move animates for `durationMs` (default 180) then is applied to `cube` via `engine3x3.applyMoves`; when `reducedMotion` is true, moves apply instantly. `subscribe` returns an unsubscribe and fires after any `tick` that changed `cube` or `phase`, so React re-renders without polling.
  - `class MoveKeyBuffer` — `push(key: string): Move[]` (returns the moves committed by this keypress), `flush(): Move[]`. Rules: a letter `u d l r f b` (case-insensitive) starts a pending move (CW); a following `'` commits it as CCW; a following `2` commits it as a double turn; any other key commits the pending move as-is and is ignored; `flush()` commits any pending move.

- [x] **Step 1: Write the failing tests**:

```ts
// controller: enqueue([R]) → phase 'animating'; tick past duration → cube updated, queue empty, phase 'idle'
// controller: reducedMotion → enqueue([R]); tick(0) → cube updated immediately
// controller: subscribe(listener) → listener fires when a queued move lands; after unsubscribe it stops firing
// buffer: push('r'),push('u'),push('r'),push("'"),push('u'),push("'") → committed moves [R, U, R', U']
// buffer: push('f'),push('2') → [F2]
// buffer: push('r'),push('j') → ['r' commits R, 'j' ignored]
// buffer: flush() with pending 'r' → [R]
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement** both modules (pure; no DOM).

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/ui && git commit -m "feat: twist controller and keyboard input buffer"`

---

### Task 11: R3F scene

**Files:**
- Create: `src/ui/scene/CubeScene.tsx`, `src/ui/scene/CubeMesh.tsx`, `playwright.config.ts`, `e2e/scene.spec.ts`

**Interfaces:**
- Consumes: `TwistController` (Task 10), `engine3x3`, `SOLVED_3x3` (Task 3), `MoveKeyBuffer` (Task 10).
- Produces (used by Tasks 12–16):
  - `<CubeScene controller={twistController} autoRotate?: boolean />` — a `<Canvas>` rendering the cube from `controller.cube`; drei `OrbitControls` for view rotation (drag the background); pointer drag on a face twists that face (face + drag direction → move, enqueued on the controller); a global `keydown` listener feeds `MoveKeyBuffer` → `controller.enqueue`.
  - Test/debug hook: `window.__cubeTutor = { cube: CubeState; enqueue(moves: Move[]): void }` (set in a `useEffect`).

- [x] **Step 1: Set up Playwright** — `npm i -D @playwright/test && npx playwright install chromium`; `playwright.config.ts` with `webServer: { command: 'npm run dev', url: 'http://localhost:5173/cube-tutor/' }` and `testDir: './e2e'`.

- [x] **Step 2: Write the failing E2E test** — `e2e/scene.spec.ts`:

```ts
// page loads at /cube-tutor/ → canvas element exists
// page.evaluate(() => window.__cubeTutor.enqueue(parseNotation-free literal: [{face:'R',turn:''}]))
//   → wait → window.__cubeTutor.cube !== initial (R applied)
// keyboard: page.keyboard.press('r') then page.keyboard.press('j')
//   → window.__cubeTutor.cube changed (buffer flushed R)
```

- [x] **Step 3: Run `npm run test:e2e`** — Expected: FAIL.

- [x] **Step 4: Implement `CubeScene.tsx` + `CubeMesh.tsx`** — render 27 cubie boxes (centers hidden) colored from the facelet state; twist animation rotates the affected layer group around the move's axis during `phase === 'animating'` (axis/layer per face: R/L → x, U/D → y, F/B → z); face-drag gesture detection + OrbitControls disabled while dragging a face; `prefers-reduced-motion` media query → controller `reducedMotion: true`; install the `window.__cubeTutor` hook. A `<Ticker>` component rendered inside the `<Canvas>` is the only thing that drives the clock: it calls `controller.tick(delta * 1000)` from `useFrame`, and `CubeScene` re-renders off `useSyncExternalStore(controller.subscribe, ...)` so the new `cube` reaches the mesh.

- [x] **Step 5: Run `npm run test:e2e` and `npm run build`** — Expected: PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat: interactive 3D cube scene with twist animation and input"`

---

### Task 12: App shell + hash routing + Home

**Files:**
- Create: `src/ui/screens/Home.tsx`, `e2e/app.spec.ts`
- Modify: `src/App.tsx`, `package.json` (add `react-router-dom`)

**Interfaces:**
- Consumes: `CubeScene` (Task 11), registry (Task 8).
- Produces (used by Tasks 13–16):
  - Routes (hash router, `createHashRouter`): `/` → Home, `/path` → Path (Task 13), `/learn/:stageId` → Lesson (Task 14), `/practice` → Practice (Task 15), `/library` → Library (Task 16). Routes for not-yet-built screens may render a placeholder until their task.
  - `src/ui/theme.ts` — CSS custom properties (colors, typography, spacing) exported as a class/string; screens consume it so Task 17 can restyle without touching screen logic.
  - Home: hero `<CubeScene autoRotate />`, primary CTA "Learn the 3x3" → `/path` (or "Continue" when progress exists), cube-type picker: 3x3 enabled; 2x2 / 4x4 / Pyraminx disabled with a "soon" badge.

- [x] **Step 1: `npm i react-router-dom`**, then write the failing E2E test `e2e/app.spec.ts`:

```ts
// / → heading "Cube Tutor" + CTA visible; clicking CTA → URL ends with #/path
// deep link: goto /cube-tutor/#/library → app mounts (no 404/blank)
// picker: 3x3 option enabled; 2x2/4x4 options have [disabled] and text /soon/i
// with PROGRESS_KEY holding completed lessons, the CTA label matches /continue/i
```

- [x] **Step 2: Run `npm run test:e2e`** — Expected: FAIL.

- [x] **Step 3: Implement** the hash router + `theme.ts` + `Home.tsx`; update `App.tsx`.

- [x] **Step 4: Run `npm run test:e2e`** — Expected: PASS (existing scene spec still passes).

- [x] **Step 5: Commit** — `git add -A && git commit -m "feat: app shell, hash routing, and home screen"`

---

### Task 13: Learning path screen

**Files:**
- Create: `src/ui/screens/Path.tsx`
- Test: `src/ui/screens/Path.test.tsx`

**Interfaces:**
- Consumes: `beginnerCurriculum` (Task 8), progress store (Task 9), router (Task 12).
- Produces: `/path` route — seven stage nodes in `order`, each showing title, goal, algorithm count, and status (`selectStageStatus`); `locked` nodes render with `aria-disabled="true"` and do not navigate; `done`/`in-progress` nodes link to `/learn/:stageId`.

- [x] **Step 1: Write the failing component tests** (mock the scene; drive the store with a `MemoryStorage` fake):

```tsx
// renders 7 stage titles in order
// with stage 0's lessons all complete: stage 1 is 'in-progress' (not locked), stage 2 'locked'
// locked node: aria-disabled=true; clicking it does not change location
// algorithm count shown per node
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement `Path.tsx`**.

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/ui && git commit -m "feat: learning path screen"`

---

### Task 14: Lesson screen + Try-it

**Files:**
- Create: `src/ui/screens/Lesson.tsx`, `src/ui/lesson/tryIt.ts`
- Test: `src/ui/lesson/tryIt.test.ts`, `src/ui/screens/Lesson.test.tsx`

**Interfaces:**
- Consumes: curriculum (Task 8), progress store (Task 9), `CubeScene`/`TwistController`/`MoveKeyBuffer` (Tasks 10–11), `engine3x3` and `SOLVED_3x3` (Task 3).
- Produces:
  - `src/ui/lesson/tryIt.ts`: `expectedStateAfter(algorithm: Algorithm, from: CubeState): CubeState` (= `engine3x3.applyMoves(from, algorithm.moves)`); `checkTryIt(from: CubeState, algorithm: Algorithm): boolean` — compares the learner's resulting state to `expectedStateAfter` (state equality, so any equivalent sequence passes).
  - `/learn/:stageId` screen: the stage's lessons with prev/next; algorithm notation shown move-by-move with the current move highlighted during playback (driven by the controller); **Play** animates the algorithm on the `CubeScene`; **Try it** panel: resets the cube to `SOLVED_3x3`, collects the learner's moves through the scene input, and when the queue drains checks `checkTryIt` — success calls `completeLesson(lessonId)` + shows an encouraging message; failure shows a retry hint. Unit tests mock `CubeScene` with a stub component.

- [x] **Step 1: Write the failing tests**:

```ts
// tryIt: expectedStateAfter(SOLVED, rightHook) === applyMoves(SOLVED, parseNotation("R U R' U'"))
// tryIt: checkTryIt(applyMoves(SOLVED, algo.moves), algo) === true
// tryIt: checkTryIt(SOLVED, algo) === false (when algo is not identity)
// Lesson component: notation renders; Play enqueues the algorithm; Try-it success → completeLesson called; failure → retry hint visible
```

- [x] **Step 2: Run `npm test`** — Expected: FAIL.

- [x] **Step 3: Implement** `tryIt.ts` + `Lesson.tsx`.

- [x] **Step 4: Run `npm test`** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/ui && git commit -m "feat: lesson screen with Try-it challenges"`

---

### Task 15: Practice screen

**Files:**
- Create: `src/ui/screens/Practice.tsx`, `src/ui/practice/solveFlow.ts`
- Test: `src/ui/practice/solveFlow.test.ts`, `e2e/practice.spec.ts`

**Interfaces:**
- Consumes: `beginnerSolver` (Task 7), curriculum (Task 8), progress store (Task 9), scene (Task 11), `engine3x3.scramble` and `parseNotation` (Tasks 2–3), `formatMoves` (Task 2, for rendering each step's moves).
- Produces:
  - `src/ui/practice/solveFlow.ts`: `runSolve(input: PracticeInput, learnedStageIds: string[]): { ok: true; solution: Solution } | { ok: false; error: string }` where `PracticeInput = { mode: 'scramble' } | { mode: 'typed'; text: string } | { mode: 'twisted' }`. `scramble` → `engine3x3.scramble()`; `typed` → `parseNotation` (empty/whitespace-only text → `{ ok: false, error: 'type a scramble first' }`; `NotationError` → friendly message, never thrown); `twisted` → the current cube state; then `beginnerSolver.solve(state, { allowedStages: learnedStageIds })` — if the returned solution carries `error` (impossible state), `runSolve` returns `{ ok: false, error: solution.error }`.
  - `/practice` screen: the three input modes; **Solve it** → walkthrough: steps grouped by `goal`, each with moves + note + algorithmRef link back to its lesson; playback controls play/pause/step/speed (a small state machine driving the controller); when `solution.solvedStages < 6` show the celebration banner ("You can solve the first two layers — keep going!"); invalid state → the friendly error; when no stages are learned → point the learner to the journey first (per spec builder note).

- [x] **Step 1: Write the failing tests**:

```ts
// solveFlow: { mode: 'scramble' } with all stages learned → ok:true, solution.solved === true
// solveFlow: { mode: 'typed', text: 'R U R' } ... valid text → ok:true; text 'zzz' → ok:false with friendly error (not a throw)
// solveFlow: { mode: 'typed', text: '   ' } → ok:false with error 'type a scramble first'
// solveFlow: { mode: 'twisted' } uses the current state
// solveFlow: learnedStageIds ['cross'] → ok:true, solution.solvedStages === 1
// playback state machine: play/pause/step/speed advance the controller correctly (fake controller)
// Practice UI: bad typed text shows the inline parse error and Solve it is disabled
// Practice UI: solution.solvedStages < 6 → the celebration banner is visible
// Practice UI: no learned stages → the journey pointer renders instead of a walkthrough
// E2E: /practice renders; Solve it produces steps; invalid state shows the friendly message; typed 'zzz' shows the inline error
```

- [x] **Step 2: Run `npm test` and `npm run test:e2e`** — Expected: FAIL.

- [x] **Step 3: Implement** `solveFlow.ts` + `Practice.tsx`.

- [x] **Step 4: Run tests** — Expected: PASS.

- [x] **Step 5: Commit** — `git add src/ui e2e && git commit -m "feat: practice screen with method-aware solve walkthrough"`

---

### Task 16: Library screen

**Files:**
- Create: `src/ui/screens/Library.tsx`
- Test: `src/ui/screens/Library.test.tsx`

**Interfaces:**
- Consumes: curriculum (Task 8), progress store (Task 9).
- Produces: `/library` route — algorithm cards sorted by stage `order`; an algorithm is **learned** when its stage is `'done'` (all lessons complete): learned cards full-color with notation, a "See it in a lesson" link to `/learn/:stageId`, and a **Play** button that animates the algorithm on the screen's `CubeScene` (the spec asks for learned algorithms "full-color *and animated*"); not-yet-learned cards greyed with "Unlock at stage: <stage title>".

- [ ] **Step 1: Write the failing component tests**:

```tsx
// cards render in stage order; count === 7
// with stage 2 done: 'right-hook' card is learned (no /unlock/i text); stage 3 algorithms show /unlock at stage/i
// a learned card renders a Play button; a not-yet-learned card does not
```

- [ ] **Step 2: Run `npm test`** — Expected: FAIL.

- [ ] **Step 3: Implement `Library.tsx`**.

- [ ] **Step 4: Run `npm test`** — Expected: PASS.

- [ ] **Step 5: Commit** — `git add src/ui && git commit -m "feat: algorithm library screen"`

---

### Task 17: Polish — visual design, motion, responsive, a11y, sound

**Files:**
- Create: `docs/mockups/` (visual direction mockups), `src/ui/sound.ts`, `e2e/journey.spec.ts`
- Modify: `src/ui/theme.ts`, `src/ui/**` (motion/responsive/a11y), `src/ui/scene/twistController.ts` (global reduced-motion wiring)

**Interfaces:**
- Consumes: everything from Tasks 1–16.
- Produces: the polished app — the owner-chosen visual direction applied through `theme.ts`; framer-motion screen transitions; phone-first responsive layout; full keyboard navigation with focus management; `prefers-reduced-motion` honored globally (controller + framer-motion); a subtle synthesized twist sound (Web Audio, no assets) gated by the store's `soundOn` and mutable in the UI.

- [ ] **Step 1: Mockups for the owner** — produce 2–3 visual directions as standalone HTML mockups (home + lesson screens) in `docs/mockups/`, then **pause and present them to the owner**; implement the direction they pick. (Spec: "the owner will react to mockups before implementation locks in.")

- [ ] **Step 2: Apply the chosen direction** through `theme.ts` + framer-motion transitions; screens keep their logic untouched.

- [ ] **Step 3: Responsive + a11y tests** — add Playwright checks: home renders at 375×667 with no horizontal overflow; keyboard tab order walks home → path → lesson; focus-visible styles present.

- [ ] **Step 4: Journey smoke test** — `e2e/journey.spec.ts`, the spec's end-to-end chain in one spec: home → open the learning path → open the first algorithm-teaching lesson → **Play** the algorithm → perform it via keyboard so Try-it passes and the lesson completes → go to `/practice` → **Solve it** → a walkthrough renders and the cube ends solved. This is the one test that would catch a screen that renders but is unusable; the per-screen specs above cannot.

- [ ] **Step 5: Reduced motion** — wire a global `prefers-reduced-motion` listener into the controller (`reducedMotion: true`) and framer-motion; test: emulating reduced motion → a queued twist applies instantly.

- [ ] **Step 6: Sound** — `src/ui/sound.ts`: short synthesized click on each twist, gated by `soundOn`; toggle in the UI.

- [ ] **Step 7: Run the full suite** — `npm test && npm run test:e2e && npm run build` — Expected: all PASS.

- [ ] **Step 8: Commit** — `git add -A && git commit -m "feat: visual polish, motion, a11y, and sound"`

---

### Task 18: Deploy to GitHub Pages

**Files:**
- Create: `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: the built app (Tasks 1–17).
- Produces: production URL `https://maiqd.github.io/cube-tutor/`.

- [ ] **Step 1: Confirm with the owner** — flipping the repo to public is the owner's decision (spec constraint); get an explicit go-ahead before Step 2.

- [ ] **Step 2: Flip the repo public**

```bash
gh repo edit maiqd/cube-tutor --visibility public
```

- [ ] **Step 3: Create the deploy workflow** — `.github/workflows/deploy.yml`: on push to `main` → `npm ci` → `npm run build` → upload the `dist` Pages artifact → `actions/deploy-pages` (which also enables Pages). Vite `base: '/cube-tutor/'` is already set (Task 1); hash routing means deep links work on Pages (Task 12).

- [ ] **Step 4: Commit, push, and watch** — `git add -A && git commit -m "ci: deploy to GitHub Pages" && git push`, then `gh run watch` — Expected: success.

- [ ] **Step 5: Verify** — `curl -sI https://maiqd.github.io/cube-tutor/` → HTTP 200; open the URL: app loads, cube renders, a keyboard twist works.