# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

The v1 app is **implemented and runnable** (Vite + React + three.js, plan Tasks 1-17 done; Task 18 is the owner's publish gate). Key documents:

- `docs/superpowers/specs/2026-12-05-cube-tutor-design.md` — the design: intent, goals / non-goals / anti-goals, product design, and the architecture decisions already made *with their reasoning*. Read this before changing anything structural; it records why each option was rejected.
- `docs/superpowers/plans/2026-12-05-cube-tutor.md` — the v1 implementation plan: 18 tasks, each listing files, the interfaces produced/consumed, and TDD steps. Tasks track progress with `- [ ]` checkboxes; commit at the end of every task using the commit message the task specifies. New specs/plans go in those same `docs/superpowers/` subdirectories.
- `docs/mockups/` — the visual-direction mockups the owner reacted to.

Remaining work is driven by the plan (use `superpowers:subagent-driven-development` or `superpowers:executing-plans`).

## Commands

The app is scaffolded; these all work:

| Command | Purpose |
|---|---|
| `npm run dev` | dev server at `http://localhost:5173/cube-tutor/` (note the base path) |
| `npm test` | vitest — core unit + property tests |
| `npx vitest run <path> -t "<name>"` | a single test file / single test |
| `npm run test:e2e` | Playwright (chromium) specs in `e2e/` |
| `npm run test:pwa` | production build + Playwright PWA/offline checks against `vite preview` |
| `npm run build` | production build to `dist/` |

Node 22 / npm 11. The plan defines no lint step; create-vite 9 ships an **oxlint** config (`.oxlintrc.json`, `lint` script) that is not wired into any test or build step.

## Architecture

**The core/UI split is the load-bearing constraint.** `src/core/**` is pure TypeScript and imports nothing from React, the DOM, or zustand. `src/ui/**` is React and consumes the core. The core owns all cube and solving logic; the renderer consumes `CubeState` and never owns logic. This boundary is held by discipline, not by a linter rule.

**Plugin model.** Everything beyond 3x3/beginner is a plugin behind a stable interface, registered in `src/core/registry.ts` (`cubeTypes` and `methods` maps). Three interfaces: `CubeEngine` (one per cube type), `SolveStrategy` (one per solving method), `CurriculumModule` (one per method — data-driven stages/lessons/algorithms; its learner-facing text lives apart, in `src/core/curriculum/text/<method>.<locale>.ts`). v1 registers exactly one cube type (`3x3`) and one method (`beginner`). Adding 2x2 or CFOP means implementing an interface and registering it — never special-casing inside existing code.

**`CubeState` is the currency.** A 54-character facelet string: 9 per face in the order U R F D L B, row-major as seen from that face. It is the only thing passed between the engine, the solver, the 3D scene, and the progress store.

**Solver pipeline.** `runPipeline` validates the state first (invalid → `{ solved: false, error }`, no steps), then runs allowed stages in order, applying each stage's moves to a working state and accumulating `SolutionStep`s. A `StageSolver.solve()` returning `null` means "cannot/should not solve from here" and stops the pipeline, keeping prior steps. `allowedStages` restricts solving to what the learner has actually learned.

## Conventions that are easy to get wrong

- **White on the bottom.** The solved cube has D white and U yellow. Solver stages and lessons both assume this; the cube is never flipped.
- **HTM notation, uppercase faces only.** `parseNotation` accepts `U D L R F B` with optional `'` or `2`. Input layers normalize case *before* calling it. Invalid tokens throw `NotationError`.
- **Solved colors:** U yellow, D white, F green, B blue, R orange, L red.
- **Languages: English and Vietnamese.** The choice is stored under localStorage key `cube-tutor/locale/v1` (`en` | `vi`; same in-memory fallback rule). First visit with no stored value shows a language chooser; existing e2e specs pin English via `storageState` in `playwright.config.ts`.
- **The core emits `Msg`, never prose.** Anything learner-facing produced in `src/core/**` is a `Msg` (a key plus params, see `src/core/messages.ts`); `src/ui/**` and `src/i18n/{en,vi}.ts` turn it into text. A new key must be added to both dictionaries.
- **Curriculum text** (titles, goals, lesson bodies, algorithm names/descriptions) lives in `src/core/curriculum/text/<method>.<locale>.ts` and is registered with the method in `src/core/registry.ts`. Structure/algorithms stay in the language-neutral curriculum file. Algorithm notation strings must stay byte-identical in every locale.
- **Vietnamese terms rule.** Follow `docs/superpowers/specs/vi-glossary.md`: use natural Vietnamese Rubik's terms ("công thức" for algorithm, "bước xoay" for move, "khối Rubik" or "Rubik" rather than bare "khối"), keep English in parentheses only when introducing real cubing search terms (`white cross`, `first layer`, `scramble`, etc.), and never translate notation letters or algorithm names. Design: `docs/superpowers/specs/2026-12-06-vietnamese-i18n-design.md`.
- **Theme:** two themes (`toybox`, `night`) applied via a `data-theme` attribute; the choice is stored under localStorage key `cube-tutor/theme/v1` (same in-memory fallback rule as progress). `<meta name="theme-color">` stays synced with `THEME_COLORS` (`#fff4de` / `#0f1014`) in both `index.html`'s pre-paint script and `bindThemeToDocument()`.
- **PWA & offline caching:** `vite-plugin-pwa` (Workbox `generateSW`, `prompt`, `injectRegister: false`, `devOptions: { enabled: false }`) emits `manifest.webmanifest` and `sw.js` scoped to `/cube-tutor/`. Production-only registration lives in `src/ui/pwa.ts` (guarded against missing APIs and `SecurityError` under restricted storage). A waiting update shows a Reload / Later bar from `updatePromptStore`; Later hides it until the next document load. Fonts (`.woff`/`.woff2`) use runtime `CacheFirst` caching instead of upfront precaching; `maximumFileSizeToCacheInBytes` is 3 MB for the Three.js bundle. Icons live in `public/` (`favicon.svg`, `apple-touch-icon.png`, `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`). Design: `docs/superpowers/specs/2026-12-06-pwa-design.md` (update prompt: `docs/superpowers/specs/2026-12-12-update-prompt-design.md`).
- **Lesson completion:** a lesson with a Try-it challenge completes only on Try-it success; one without (`challengeAlgorithmId` unset) completes when the learner clicks its "Got it" next/finish action.
- **localStorage key `cube-tutor/progress/v1`.** The app must work when storage is unavailable — in-memory fallback, no crash.
- **Walkthrough tours.** Two first-run tours (`home`, `practice`) auto-start once per route (`src/ui/tour/`, state in `tourStore`, localStorage key `cube-tutor/tour/v1`, same in-memory fallback rule). They are read-only: while one is open the cube ignores the keyboard. Skip/Esc/finish all mark it seen; "Take the tour again" replays it. Steps point at elements via `data-tour="..."` attributes; text lives in `src/i18n/{en,vi}.ts` under `tour.*`. e2e pre-dismisses both tours in `playwright.config.ts` `storageState` (`e2e/tour.spec.ts` overrides this); unit tests do it in `src/test-setup.ts`.
- **Vite `base: '/cube-tutor/'` plus hash routing.** Both are required for deep links to survive on GitHub Pages.
- **Stage status is all-or-nothing.** A stage is `done` only when *every* lesson in it is complete; stage N stays `locked` until N-1 is `done`.

## Acceptance invariants

The plan pins these five behaviors with specific tasks; a change that breaks one is a regression even if tests elsewhere pass:

1. An impossible cube state (e.g. two stickers swapped) in Practice → a friendly "this cube can't be solved by turning" message, never a crash or a garbage walkthrough. (The "Paint it" mode builds on this: `core/cube/paint.ts` models the painted net, Solve stays disabled until it is complete and `validate()` passes, and the camera tab is a locked "Coming soon" placeholder. Design: `docs/superpowers/specs/2026-12-07-sticker-painter-design.md`.)
2. A typo'd or empty scramble → an inline parse error or disabled Solve button, never a crash.
3. A partially-learned user hitting "Solve it" → a partial solution covering exactly the learned stages plus a celebration, never a full spoiler and never an error.
4. A refresh or deep link on a hash route → the right screen loads, never a 404.
5. `prefers-reduced-motion` → animations suppressed and the app fully usable.

Also from the spec's anti-goals: visual polish must never obscure learning clarity (every animation exists to teach), and the app must not become a pure calculator — a raw ~20-move optimal solution is demoralizing for a learner.

## Gates that need the owner

- **Task 17:** produce 2–3 visual-direction mockups in `docs/mockups/`, then **pause and present them** before implementing. The owner reacts to mockups before the look locks in.
- **Task 18:** flipping `maiqd/cube-tutor` from private to public is the owner's decision. Get an explicit go-ahead before running `gh repo edit`.