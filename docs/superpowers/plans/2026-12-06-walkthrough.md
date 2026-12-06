# First-run Walkthrough Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a first-run walkthrough: a Home tour introducing each page, and a Practice tour teaching how to orbit, twist and type moves on the cube.

**Architecture:** A zustand vanilla `tourStore` (persisted seen-flags, active tour + step), a data file of steps, a `TourCard` dialog with a spotlight cut-out, and a `TourHost` mounted in `Layout` that auto-starts the tour for the current route. UI-only; `src/core/**` is untouched. The tour is read-only: while open, the cube ignores keyboard input and a full-screen backdrop blocks the canvas.

**Tech Stack:** React, zustand, framer-motion (already used), vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-walkthrough-design.md`

## Global Constraints

- Storage key `cube-tutor/tour/v1`; value is JSON `{"home":boolean,"practice":boolean}`; same fallback as `themeStore` (`defaultStorage()`, every get/set in try/catch, in-memory fallback, never crash).
- All learner text in `src/i18n/en.ts` and `src/i18n/vi.ts`; every new key in both (`vi` is typed `Record<MessageKey,string>`, so a miss fails `tsc`). Vietnamese follows `docs/superpowers/specs/vi-glossary.md`: "công thức", "bước xoay", "khối Rubik"; notation letters (`R`, `U'`, `F2`) never translated.
- Never start while `localeStore` locale is `null` (language chooser showing).
- `prefers-reduced-motion`: no card transition, no looping illustration motion (`useReducedMotion` from `src/ui/scene/reducedMotion.ts`).
- Skip / Esc / Finish all set seen = true. Replay calls `start(id)` and never touches seen semantics.
- The Practice tour never switches Practice's mode.
- Hash routing + `base: '/cube-tutor/'` untouched; the tour overlays the route, never redirects.
- Missing/hidden target (e.g. narrow screen) → text-only card docked at bottom, no cut-out.

## Review Focus

- Storage throws / unavailable → tour still works in memory, no crash (Task 1).
- Deep link `#/practice` on first visit → only the Practice tour starts; Home stays unseen (Task 4).
- Keys typed while the tour is open (`R`, `U`, Esc, Tab) never move the cube (Task 4).
- Tour target not in the DOM (narrow screen / element missing) → card still shown, centered/docked, Next still works (Task 3).
- Reduced motion → card appears with no animation and is fully usable (Task 3).

---

### Task 1: tourStore

**Files:**
- Create: `src/ui/state/tourStore.ts`
- Test: `src/ui/state/tourStore.test.ts`
- Modify: `src/test-setup.ts` (mark all tours seen before each test so existing tests never see a dialog)

**Interfaces:**
- Produces:
  - `export const TOUR_KEY = 'cube-tutor/tour/v1'`
  - `export type TourId = 'home' | 'practice'`; `export const TOUR_IDS: readonly TourId[]`
  - `export interface TourState { seen: Record<TourId, boolean>; active: TourId | null; stepIndex: number; start(id: TourId): void; next(stepCount: number): void; back(): void; close(): void; markAllSeen(): void }`
  - `export function createTourStore(storage?: ProgressStorage)` returning a vanilla zustand store of `TourState`; `export const tourStore = createTourStore()`.
- `next(stepCount)` advances, or closes (marks seen) when already on the last step. `close()` = skip/finish: sets `seen[active]=true`, persists, `active=null`, `stepIndex=0`.

- [ ] **Step 1: Write failing tests** in `tourStore.test.ts` (use `memoryStorage()`): `starts with nothing seen`; `start sets active and resets stepIndex to 0`; `next advances, back does not go below 0`; `next on the last step closes and marks seen`; `close persists seen and a fresh store reads it back`; `garbage stored value is treated as nothing seen`; `storage whose setItem/getItem throw still works in memory`; `start on an already-seen tour still activates it (replay) and does not unset seen`.
- [ ] **Step 2: Run** `npx vitest run src/ui/state/tourStore.test.ts` — expect FAIL (module missing).
- [ ] **Step 3: Implement** `tourStore.ts` per the Interfaces block, hydrating like `themeStore.initialTheme` (validate parsed JSON is an object, coerce each id to boolean).
- [ ] **Step 4: Update `src/test-setup.ts`**: `beforeEach(() => tourStore.getState().markAllSeen())` (import the singleton).
- [ ] **Step 5: Run** `npx vitest run src/ui/state/tourStore.test.ts` — expect PASS; then `npm test` — expect all existing tests still PASS.
- [ ] **Step 6: Commit** `feat(tour): tour store with persisted seen flags`

---

### Task 2: Step data and text (en + vi)

**Files:**
- Create: `src/ui/tour/tourSteps.ts`
- Modify: `src/i18n/en.ts`, `src/i18n/vi.ts`
- Test: `src/ui/tour/tourSteps.test.ts`

**Interfaces:**
- Consumes: `TourId` (Task 1), `MessageKey` from `src/i18n`.
- Produces:
  - `export type TourIllustration = 'orbit' | 'twist' | 'keyboard'`
  - `export interface TourStep { id: string; target?: string /* value of the data-tour attribute */; illustration?: TourIllustration; titleKey: MessageKey; bodyKey: MessageKey }`
  - `export const TOUR_STEPS: Record<TourId, readonly TourStep[]>`
- Steps (ids → `data-tour` target): **home**: `home-welcome` (`hero`), `home-path` (`nav-path`), `home-practice` (`nav-practice`), `home-library` (`nav-library`). **practice**: `practice-orbit` (`cube`, illustration `orbit`), `practice-twist` (`cube`, `twist`), `practice-keys` (`cube`, `keyboard`), `practice-modes` (`practice-modes`).
- i18n keys: `tour.<stepId>.title` / `tour.<stepId>.body` for each step, plus `tour.next`, `tour.back`, `tour.skip`, `tour.done`, `tour.progress` (`'Step {n} of {total}'`), `tour.dialog.label` (`'Walkthrough'`), `tour.replay` (`'Take the tour again'`), and illustration alt text `tour.illustration.orbit|twist|keyboard`.

- [ ] **Step 1: Write failing tests**: `every step has title/body keys present in en and vi`; `home has 4 steps and practice has 4 steps`; `step ids are unique`; `keyboard step body in en and vi contains the literal strings "R", "U'" and "F2"` (notation must stay untranslated); `vi never contains the bare word "khối" without "Rubik" in tour.* values` (glossary rule: regex `/khối(?! Rubik)/`).
- [ ] **Step 2: Run** `npx vitest run src/ui/tour/tourSteps.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `tourSteps.ts` and add all keys to `en.ts` then `vi.ts`. Required content, in your own wording per the glossary: home-welcome explains the app teaches the beginner method step by step; path = learn in order, stages unlock; practice = scramble a cube and get a walkthrough of only what you've learned; library = look up any algorithm. practice-orbit: "Drag the empty space around the cube to look from any side." practice-twist: "Drag across a face to turn it; a layer turns the way you drag." practice-keys: "Type a face letter (R L U D F B) to turn it clockwise; add ' for counter-clockwise or 2 for a half turn — R, U', F2. Middle slices (M, E, S) aren't supported." practice-modes: explain Scramble / Type it / Twist it (use the existing `practice.mode.*` labels' wording) and that Solve gives a walkthrough.
- [ ] **Step 4: Run** the test — expect PASS; `npx tsc -b` — expect no errors.
- [ ] **Step 5: Commit** `feat(tour): step data and en/vi text`

---

### Task 3: TourCard (dialog, spotlight, illustrations)

**Files:**
- Create: `src/ui/tour/TourCard.tsx`, `src/ui/tour/TourIllustration.tsx`
- Modify: `src/index.css` (styles under `.ct-tour-*`, both themes via existing CSS variables)
- Test: `src/ui/tour/TourCard.test.tsx`

**Interfaces:**
- Consumes: `TOUR_STEPS`, `TourStep` (Task 2), `tourStore` (Task 1), `useT`, `useReducedMotion`.
- Produces: `export function TourCard(): JSX.Element | null` — renders nothing when `tourStore.active === null`; otherwise a backdrop + `role="dialog"` card for `TOUR_STEPS[active][stepIndex]`. `export function TourIllustration({ kind }: { kind: TourIllustration }): JSX.Element` (inline SVG with `role="img"` and alt text from `tour.illustration.<kind>`; looping CSS animation class applied only when not reduced motion).

Behavior: target = `document.querySelector('[data-tour="<target>"]')`; if found and visible (non-zero rect) and viewport ≥ 720px wide → cut-out highlight (CSS `box-shadow: 0 0 0 9999px` ring around the rect) and card placed below/beside it, clamped to the viewport; otherwise card docked at bottom (≤720px) or centered, no cut-out. Recompute on window `resize`. Buttons: Back (hidden on step 0), Next (label `tour.done` on last step), Skip; progress text `tour.progress`. Focus moves to the card on open and returns to the previously focused element on close; Tab cycles within the card; Esc calls `close()`. Backdrop covers the viewport (blocks the canvas). Card transition is a framer-motion fade only when not reduced motion.

- [ ] **Step 1: Write failing tests** (render with `tourStore.setState` + `start('practice')`; reset after): `renders nothing when no tour is active`; `shows step title, body and "Step 1 of 4"`; `Next advances; Back returns; Back hidden on the first step`; `last step's primary button reads "Got it" and closes + marks seen`; `Esc closes and marks seen`; `Skip closes and marks seen`; `Tab from the last button wraps to the first (focus trap)`; `focus is on the dialog on open and restored on close`; `missing target: card still renders and Next works` (Review Focus); `reduced motion: illustration has no animated class` (mock `matchMedia` to match reduce) (Review Focus); `keyboard step renders the illustration with its alt text`.
- [ ] **Step 2: Run** `npx vitest run src/ui/tour/TourCard.test.tsx` — expect FAIL.
- [ ] **Step 3: Implement** both components and CSS per the behavior above; dialog gets `aria-labelledby` (title) and `aria-describedby` (body), `aria-label` fallback `tour.dialog.label`.
- [ ] **Step 4: Run** the test — expect PASS.
- [ ] **Step 5: Commit** `feat(tour): tour card with spotlight and illustrations`

---

### Task 4: Wire into the app (host, targets, cube gate, replay)

**Files:**
- Create: `src/ui/tour/TourHost.tsx`, `src/ui/tour/ReplayTourButton.tsx`
- Modify: `src/ui/Layout.tsx` (mount `<TourHost />`; `data-tour="nav-path|nav-practice|nav-library"` on the three `NavLink`s), `src/ui/screens/Home.tsx` (`data-tour="hero"` on `.ct-hero-wrap`; `<ReplayTourButton tour="home" />` in the copy block), `src/ui/screens/Practice.tsx` (`data-tour="practice-modes"` on the `fieldset.ct-picker`; `<ReplayTourButton tour="practice" />` in the `<header>`), `src/ui/scene/CubeScene.tsx` (`data-tour="cube"` on `.cube-scene`; in `onKey`, return early after `send(buffer.flush())` when `tourStore.getState().active !== null`)
- Test: `src/ui/tour/TourHost.test.tsx`, additions to `src/ui/scene/` test for the key gate (new file `src/ui/scene/CubeScene.tourGate.test.tsx` if no existing CubeScene test fits)

**Interfaces:**
- Consumes: `tourStore`, `TourCard`, `localeStore` (`src/i18n/locale`), `useLocation`.
- Produces: `export function TourHost(): JSX.Element` (renders `<TourCard />`; effect on `pathname` + locale: map `'/'`→`'home'`, `'/practice'`→`'practice'`, others none; if locale non-null, tour unseen and `active === null`, `start(id)` after a 400 ms timeout, cleared on cleanup/route change; if the route changes while a tour is active, call `close()`, which marks it seen). `export function ReplayTourButton({ tour }: { tour: TourId }): JSX.Element` — a `ct-toggle` button labelled `tour.replay` that calls `tourStore.getState().start(tour)`.

- [ ] **Step 1: Write failing tests** with fake timers and a `MemoryRouter`: `Home unseen: tour starts after 400ms`; `Home already seen: never starts`; `deep link /practice on first visit starts only the practice tour; home stays unseen` (Review Focus); `no tour while locale is null`; `navigating away mid-tour closes it`; `Replay button starts the tour even when seen`. Gate test: with the tour active, `fireEvent.keyDown(window, { key: 'r' })` then `{key:"'"}` enqueue no moves on the controller (spy `controller.enqueue`); with it inactive, the same keys enqueue `{face:'R',turn:"'"}` (Review Focus).
- [ ] **Step 2: Run** `npx vitest run src/ui/tour src/ui/scene` — expect FAIL.
- [ ] **Step 3: Implement** the host, replay button and the edits listed under Files.
- [ ] **Step 4: Run** `npm test` — expect all PASS (existing `Layout`, `Home`, `Practice`, `App` tests unaffected thanks to Task 1's `markAllSeen`).
- [ ] **Step 5: Run** `npm run dev` and check manually in a browser (clear `localStorage`): Home tour appears after choosing a language, each step highlights its target, Practice tour appears on first visit, Replay works, both themes look right. Report what you saw.
- [ ] **Step 6: Commit** `feat(tour): auto-start tours, targets, cube key gate, replay`

---

### Task 5: e2e and docs

**Files:**
- Modify: `playwright.config.ts` (add `{ name: 'cube-tutor/tour/v1', value: '{"home":true,"practice":true}' }` to the pinned `localStorage`), `e2e/language.spec.ts` and any other spec that overrides `storageState` (add the tour-seen entry; leave locale absent where the spec needs the chooser), `CLAUDE.md` (add a localStorage-key bullet and a short "Walkthrough" convention line)
- Create: `e2e/tour.spec.ts`

- [ ] **Step 1: Write `e2e/tour.spec.ts`** with `test.use` storageState pinning only the locale (`en`): `home tour: appears, steps through 4 highlights, Got it dismisses, not shown after reload`; `practice tour: first visit to #/practice shows it; typing r, u, Escape-free keys while open leaves the cube solved (read window.__cubeTutor.cube)`; `Esc skips and the tour is gone after reload`; `Take the tour again on Practice reopens it`; `deep link #/practice shows the practice tour but Home tour still runs on first visit to #/`; `narrow viewport (390x800): card is visible, docked within the viewport, Next works`; `reduced motion (page.emulateMedia({reducedMotion:'reduce'})): tour fully usable`; `Vietnamese (locale vi): practice tour shows Vietnamese text and still contains "R", "U'", "F2"`; `storage that throws: tour still appears and dismisses with no console errors` (mirror the pattern in `language.spec.ts`).
- [ ] **Step 2: Run** `npx playwright test e2e/tour.spec.ts` — expect FAIL before Tasks 1–4 are wired, PASS after.
- [ ] **Step 3: Update config and the overriding specs**; run `npm run test:e2e` — expect all specs PASS (existing ones never see a dialog).
- [ ] **Step 4: Run** `npm test && npm run build` — expect PASS / successful build.
- [ ] **Step 5: Update `CLAUDE.md`** (key `cube-tutor/tour/v1`; tours auto-start once per route, read-only, e2e pre-dismisses via `storageState`).
- [ ] **Step 6: Commit** `test(tour): e2e coverage and docs`

---

## Self-review

- **Spec coverage:** Home tour (T2/T4), Practice tour incl. orbit/twist/keys/modes (T2/T3), illustrations (T3), persistence + fallback + replay (T1/T4), en/vi (T2), reduced motion (T3), read-only/keyboard gate (T4), narrow-screen docking and missing target (T3), deep-link behavior (T4), e2e pre-dismiss (T5). Step 4 of the Practice tour targets the mode selector rather than a Solve button, per the spec's "calls made".
- **Types:** `TourId`, `TourStep`, `tourStore` names are used identically across tasks.
- **Proportion:** each task is signatures, test names and pinned values; implementers write bodies and styling.
