<div align="center">
  <img src="public/favicon.svg" width="80" height="80" alt="Cube Tutor isometric 3x3 icon" />
  <h1>Cube Tutor</h1>
  <p><strong>An interactive 3D Rubik's Cube tutor with a pedagogy-aware solver, dual visual themes, bilingual EN/VI curriculum, and offline-first PWA support.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/Three.js-R3F_v9-000000?logo=threedotjs&logoColor=white" alt="Three.js & React Three Fiber" />
    <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/PWA-Offline_Ready-0b6e68" alt="Offline PWA" />
    <img src="https://img.shields.io/badge/i18n-EN_%7C_VI-ffd500" alt="English & Vietnamese" />
  </p>
</div>

---

<table>
  <tr>
    <th width="50%">A · Toy Box (Light)</th>
    <th width="50%">B · Night Session (Dark)</th>
  </tr>
  <tr>
    <td><img src="docs/mockups/direction-a-toybox-desktop.png" alt="Toy Box theme showing Home and Lesson screens" /></td>
    <td><img src="docs/mockups/direction-b-night-session-desktop.png" alt="Night Session theme showing Home and Lesson screens" /></td>
  </tr>
  <tr>
    <td><em>Chunky ink borders, tactile keycap move tokens, spring easing, board-game stage track.</em></td>
    <td><em>Spotlit speedcubing stage, condensed display type, tabular numerals, LED active-move glow.</em></td>
  </tr>
</table>

## Core Ideas & Philosophy

Most cube apps fall into one of two traps: static text/video sheets where you lose track of cube orientation, or optimal Kociemba calculators that spit out an alien ~20-move solution no beginner can learn from. **Cube Tutor** is built as a hybrid — a structured course wrapped around a live 3D cube and a solver that thinks like a teacher:

- **Method-Aware, Progress-Gated Solver (`allowedStages`):** Instead of computing a black-box God's-number solution, the solver runs the exact layer-by-layer pipeline taught in the course, restricted to the stages you have actually completed. If you've only learned up to Second-Layer Edges, clicking **Solve it** solves the first two layers on your scramble, annotates each sub-goal with links back to its lesson, and celebrates your progress without spoiling later stages.
- **Zero-Flip Orientation Convention:** White stays on `D` (bottom) and yellow stays on `U` (top) across every stage, lesson, diagram, and solver step. Beginners never have to mentally re-map `R` and `U` after flipping the cube upside down.
- **Learn by Doing (`Try it` State Verification):** Lessons animate each move on the 3D cube with synchronized keycap highlighting, then hand the cube to the learner and verify the resulting 54-facelet state rather than policing rigid keystroke sequences.
- **Physical Cube Validation:** Before attempting a solve, group-theory parity, corner-twist (`sum ≡ 0 (mod 3)`), and edge-flip (`sum ≡ 0 (mod 2)`) invariants reject physically impossible states (like a twisted corner on a real cube) with a friendly explanation instead of crashing or looping.
- **100% Client-Side & Installable Offline:** Zero backend, zero accounts, zero telemetry. Installable as a standalone PWA on iOS, Android, and desktop with full offline routing and defensive in-memory fallbacks if `localStorage` or cookies are blocked.

---

## Architecture

The load-bearing architectural rule is a **strict `core/` vs. `ui/` split**: `src/core/**` is pure TypeScript with zero imports from React, Three.js, Zustand, or the DOM. Even learner-facing solver notes and validation errors leave `src/core/**` as typed `{ id, params }` message descriptors (`Msg`), translated only at the UI boundary.

```mermaid
flowchart LR
  subgraph Core["src/core (Pure TypeScript · Zero UI/DOM deps)"]
    State["CubeState (54-char facelet string)"]
    Engine["CubeEngine (3x3 move algebra & parity validator)"]
    Pipeline["SolveStrategy Pipeline (search + case tables · allowedStages)"]
    Curriculum["CurriculumModule (stages · lessons · algorithms)"]
    Registry["Plugin Registry (cubeTypes & methods)"]
  end

  subgraph UI["src/ui + src/i18n (React 19 · R3F · Zustand)"]
    Scene["CubeScene & TwistController (useFrame slerp · raycast drag · key buffer)"]
    Stores["Vanilla Zustand Stores (progress · theme · locale · tour)"]
    I18n["Compile-checked i18n (en.ts / vi.ts + curriculum text)"]
    Screens["Screens (Home · Path · Lesson · Practice · Library)"]
  end

  Registry --> Engine
  Registry --> Pipeline
  Registry --> Curriculum
  State <--> Engine
  State <--> Pipeline
  State <--> Scene
  State <--> Stores
  Curriculum -->|Msg ids + params| I18n
  Pipeline -->|Msg ids + params| I18n
  I18n --> Screens
  Stores --> Screens
  Stores --> Scene
```

### Key Technical Designs

1. **`CubeState` as Universal Currency:** A 54-character string (`U R F D L B` face order, 9 facelets per face, row-major) is the sole state representation shared across move algebra, solver stages, 3D mesh coloring, `Try it` verification, and tests.
2. **Plugin Registry (`src/core/registry.ts`):** Everything beyond `3x3` / `beginner` sits behind three interfaces — `CubeEngine`, `SolveStrategy`, and `CurriculumModule` (+ per-locale `CurriculumText`). Adding `2x2` or `CFOP` means implementing an interface and registering it, never branching inside UI components.
3. **Imperative 60fps Twist Clock Inside Declarative R3F:** React renders the scene graph, while `TwistController` runs on a single `useFrame` clock — queuing moves, grouping active layer cubies, interpolating rotation angles (or snapping on the next frame when `prefers-reduced-motion` is enabled), and triggering synthesized Web Audio clicks.
4. **Multi-Modal Cube Input:**
   - **Pointer face-drag:** Raycasts sticker hits and projects pointer delta onto the two tangent axes of that face to infer the intended layer and turn direction (`MiddleLayerHint` gently nudges learners if they drag an `M/E/S` slice).
   - **Buffered keyboard HTM input (`MoveKeyBuffer`):** Accepts `u d l r f b` followed by `'` or `2`, flushing pending single-letter moves cleanly on timeout, blur, or pointer press so typing `R` then immediately clicking **Check** never drops the move.

---

## Why This Tech Stack

| Layer | Choice | Why We Chose It |
|---|---|---|
| **Build & Bundler** | **Vite 8** + TypeScript ~7.0 | Sub-second production builds via Rolldown/LightningCSS, strict project-reference typechecking (`app`, `node`, `e2e`), and clean base-path handling (`/cube-tutor/`) for GitHub Pages. |
| **UI & 3D Engine** | **React 19** + **Three.js** + **`@react-three/fiber` v9** + **`@react-three/drei`** | Gives declarative lifecycle management around WebGL meshes/lights/`OrbitControls` while letting `useFrame` drive zero-allocation per-frame twist animations. |
| **Motion** | **Framer Motion 15** | Coordinated route transitions wired to the same live OS `prefers-reduced-motion` listener (`MotionConfig`) as the 3D `TwistController`, guaranteeing animations agree everywhere. |
| **State** | **Zustand 5 (Vanilla stores)** | Tiny footprint and instantiate-per-test ergonomics (`createProgressStore(memoryStorage())`) without React context boilerplate; every store wraps storage I/O in `try/catch` so blocked storage never crashes the app. |
| **Styling** | **CSS Custom Properties (`theme.ts`)** | Instead of pulling Tailwind or a heavy component kit, ~30 semantic `--ct-*` tokens drive two radically different visual personalities (**Toy Box** and **Night Session**) from a single stylesheet, with pre-paint theme injection in `index.html` to prevent FOUC and sync mobile status bars (`<meta name="theme-color">`). |
| **i18n & Fonts** | **Typed TS Dictionaries** + **`@fontsource/*`** | `vi.ts satisfies Record<Key, string>` catches missing translations at compile time; unit tests enforce `{placeholder}` and curriculum-ID parity. Self-hosted `Be Vietnam Pro`, `Baloo 2`, and `Barlow Condensed` prevent mid-word font swaps on stacked Vietnamese diacritics (`ặ`, `ủ`). |
| **Audio** | **Web Audio API (`sound.ts`)** | Synthesizes a subtle short-noise mechanical click per completed twist — zero `.mp3` network requests, instant offline playback, and automatic iOS audio-context unlock. |
| **PWA & Offline** | **`vite-plugin-pwa` (Workbox)** | Generates `/cube-tutor/`-scoped `manifest.webmanifest` and precaching `sw.js`. App shell + Three.js bundle (~1.5 MB) precache upfront for offline hash-route navigation, while `.woff`/`.woff2` font files use `CacheFirst` runtime caching so users never download ~5.6 MB of unused glyph subsets on first load. |
| **Testing** | **Vitest 5** + **Playwright** | 411 fast Vitest unit/property/component tests (including 100-scramble property checks across solver stages) + 60 Playwright e2e specs on `vite dev` + 4 Playwright PWA/offline specs against `vite preview`. |

---

## Beginner Curriculum & Solver Pipeline

| Stage | ID | Goal | Curriculum Algorithms (HTM) | Solver Strategy |
|---|---|---|---|---|
| **0** | `notation` | Hold orientation & HTM notation (`U D L R F B`, `'`, `2`) | — | — |
| **1** | `cross` | White cross on `D` aligned with side centers | Intuitive | Bounded BFS/IDDFS per white edge |
| **2** | `first-layer` | Solve all 4 white corners | Right Hook: `R U R' U'` | Setup `U` turns + Right Hook cycles |
| **3** | `second-layer` | Insert middle-layer edges | Right/Left edge insert (`U R U' R' U' F' U F` & mirror) | Case table + eject-and-reinsert for trapped edges |
| **4** | `yellow-cross` | Form yellow cross on `U` (dot → L → line → cross) | `F R U R' U' F'` | Orientation state recognition + `U` alignment |
| **5** | `orient-corners` | Orient all 4 yellow corners upward | Sune (`R U R' U R U2 R'`) & Anti-Sune (`L' U' L U' L' U2 L`) | Yellow-sticker pattern matching |
| **6** | `permute-corners` | Permute last-layer corners & edges to finish | A-perm (`R' F R' B2 R F' R' B2 R2`) + Sune cycle | Headlights corner cycle + top-edge 3-cycle |

---

## Project Structure

```text
cube-tutor/
├── index.html                  # Pre-paint theme & theme-color sync, iOS/PWA head tags
├── vite.config.ts              # Base '/cube-tutor/', VitePWA + Workbox caching, Vitest config
├── playwright.config.ts        # Main e2e suite against vite dev (60 specs)
├── playwright.pwa.config.ts    # Production PWA & offline suite against vite preview
├── public/                     # favicon.svg, apple-touch-icon.png, 192/512/maskable PWA PNGs
├── src/
│   ├── core/                   # Pure TypeScript — ZERO React/DOM/Three/Zustand imports
│   │   ├── cube/               # 54-facelet CubeState, HTM parser, move tables, parity validator
│   │   ├── solver/             # StageSolver pipeline + 6 beginner stage solvers + property tests
│   │   ├── curriculum/         # Language-neutral stage/lesson/alg graph + text/beginner.{en,vi}.ts
│   │   ├── messages.ts         # Typed Msg descriptors emitted by core
│   │   └── registry.ts         # Plugin maps: cubeTypes ('3x3') & methods ('beginner')
│   ├── i18n/                   # Locale store ('en' | 'vi'), compile-checked dictionaries, useT()
│   ├── ui/
│   │   ├── scene/              # R3F Canvas, rounded cubie geometry, TwistController, inputMap
│   │   ├── screens/            # Home, Path, Lesson, Practice, Library, NotFound
│   │   ├── lesson/             # LessonPlayground, Try-it state verifier, live move captions
│   │   ├── practice/           # Scramble/Typed/Twisted solve flows & step-by-step playback
│   │   ├── tour/               # Custom accessible spotlight walkthrough coach + SVG illustrations
│   │   ├── state/              # Vanilla Zustand stores (progressStore, themeStore, tourStore)
│   │   ├── theme.ts            # Toy Box & Night Session design tokens + responsive CSS
│   │   ├── sound.ts            # Web Audio API twist click synthesizer
│   │   └── pwa.ts              # Guarded production service worker registration
│   └── main.tsx                # App bootstrap, document bindings, sound unlock, SW registration
├── e2e/                        # Playwright specs (journey, practice, VI i18n, tour, scene, pwa)
└── docs/
    ├── mockups/                # Self-contained HTML/CSS 3D visual-direction prototypes & PNGs
    └── superpowers/            # Design specs, Vietnamese cubing glossary, implementation plans
```

---

## Getting Started

Requires **Node 22+** and **npm 11+**.

```bash
npm install

# Start local dev server at http://localhost:5173/cube-tutor/
npm run dev

# Run core + UI unit & property tests (Vitest)
npm test

# Run single test file or test name
npx vitest run src/core/solver/beginner.test.ts -t "100 random scrambles"

# Run full browser e2e suite (Playwright Chromium)
npm run test:e2e

# Build production bundle & verify PWA manifest, service worker, and offline routing
npm run test:pwa

# Production static build to dist/
npm run build
```

### Pinned Acceptance Invariants

Every change is guarded by five non-negotiable end-to-end invariants:
1. **Impossible physical cube** → friendly *"can't be solved by turning"* explanation, never a crash or broken walkthrough.
2. **Typo'd or empty scramble** → inline notation error and disabled **Solve it** button, never an unhandled exception.
3. **Partially completed curriculum** → partial solution using *only* learned stages + progress celebration, never spoilers.
4. **Refresh or deep link on any `#/...` route** → loads the exact screen (both online on GitHub Pages and offline via Service Worker).
5. **`prefers-reduced-motion: reduce`** → 0 continuous animations, instant move application, full keyboard and pointer usability.

---

## Roadmap & Future Ideas

Because `CubeEngine`, `SolveStrategy`, and `CurriculumModule` are decoupled through [registry.ts](src/core/registry.ts), several extensions are ready to plug in cleanly:

- **More Puzzles (`CubeEngine` plugins):** `2x2` Pocket Cube, `4x4` Revenge (center building + edge pairing + OLL/PLL parity), and `Pyraminx` — already previewed in the Home puzzle picker.
- **Intermediate & Speedcubing Methods (`SolveStrategy` + `CurriculumModule`):**
  - **Intuitive F2L** (pairing first-layer corners and middle edges simultaneously)
  - **2-Look OLL & 2-Look PLL** (the bridge from 7 beginner algorithms to 16 last-layer algorithms)
  - **Full CFOP** case library with recognition trainers
- **"Teacher vs. Optimal" Comparison Mode:** Add a Kociemba two-phase solver behind `SolveStrategy` in Practice so learners can compare their ~85-move human layer-by-layer solve side-by-side against a ~20-move computer solve.
- **Camera Input (next):** The **Paint it** Practice mode already lets you paint a real cube onto an unfolded net and solve it with the stages you've learned, validated by the parity/twist/flip checker. Scanning faces with `getUserMedia` to fill the same net is shown as "Coming soon".
- **Spaced-Repetition Drill & Inspection Timer:** Track per-algorithm recall speed (`Try it` accuracy + move fluency) and surface quick 60-second daily refreshers offline.

---

## Engineering Docs & Specs

- [Core Product & Architecture Design](docs/superpowers/specs/2026-12-05-cube-tutor-design.md)
- [Visual Direction Mockups & WCAG Contrast Audit](docs/mockups/README.md)
- [Vietnamese Localization Design](docs/superpowers/specs/2026-12-06-vietnamese-i18n-design.md) & [Cubing Glossary (`vi-glossary.md`)](docs/superpowers/specs/vi-glossary.md)
- [First-Run Interactive Walkthrough Design](docs/superpowers/specs/2026-12-06-walkthrough-design.md)
- [Progressive Web App (PWA) & Offline Design](docs/superpowers/specs/2026-12-06-pwa-design.md)
