# First-run walkthrough — design

## Intent and why

A brand-new learner lands on Cube Tutor and sees four screens (Home, Path, Practice, Library) and a 3D cube whose controls are easy to miss: drag the background to orbit, drag a face to twist, type `u d l r f b` (+ `'` / `2`). The owner wants a walkthrough that introduces each page, says what it is for and how to use it, and — especially on Practice — teaches how to rotate/turn the cube by mouse and keyboard.

## Goals

- Home tour: 3–4 steps introducing the nav destinations (Path, Practice, Library) and the hero cube.
- Practice tour: shown the first time the learner opens Practice. Steps: (1) drag the background to orbit the view, (2) drag a face to twist it, (3) type moves on the keyboard (`R`, `U'`, `F2`), (4) enter a scramble / set colors and press Solve.
- Steps 1–3 of the Practice tour carry a small illustration (mouse / keyboard) rather than text alone.
- Seen-state persists; a "Take the tour again" control brings the relevant tour back.
- English and Vietnamese, following `vi-glossary.md`.

## Non-goals

- No tours for Lesson or Path-stage screens in v1 (Path/Library get one line each in the Home tour).
- No analytics, no tour authoring tool, no third-party tour library.

## Anti-goals

- Must never block the app: Skip/Esc always works; a tour never traps a user who can't see or reach its target.
- Must not violate the acceptance invariants: `prefers-reduced-motion` → no animation, fully usable; deep links on hash routes still load the right screen (the tour overlays it, never redirects); storage unavailable → no crash.
- Polish must not obscure learning clarity: a card that covers the thing it explains is a failure.

## Constraints (from the codebase)

- `src/core/**` untouched (tour is UI only). Learner-facing text goes in `src/i18n/{en,vi}.ts`; every new key in both.
- Storage key `cube-tutor/tour/v1`, same in-memory fallback pattern as `themeStore` / `progressStore` (`defaultStorage()`, try/catch around get/set).
- The tour must not start while the language chooser is showing (`locale === null`).
- Keyboard cube input is a window-level listener in `CubeScene`; the tour must not leak keystrokes into the cube as moves while open, and its own keys (Tab, Esc, arrows/Enter) must not be treated as moves.
- Existing e2e specs must keep passing: pre-dismiss the tour via `storageState` in `playwright.config.ts` (same trick as the locale); add a dedicated spec that starts without it.

## Approaches considered

- **A. Spotlight library (react-joyride / driver.js).** Fast, but adds a dependency, fights the toybox/night themes, uneven a11y and reduced-motion support, and i18n has to be bridged by hand.
- **B. Custom lightweight coach in our own UI. — chosen.** A `TourCard`, a `tourStore` and a data file of steps. No dependency, themed, testable.
- **C. Static "How to use" page.** Cheapest, but not a walkthrough; skipped by users and not in context.

Chosen by the owner: **B**.

## Design

**Files (suggested)**
- `src/ui/tour/tourSteps.ts` — language-neutral step data: `{ id, tour: 'home' | 'practice', targetSelector?, placement, illustration? }`; text keys derived from `id`.
- `src/ui/state/tourStore.ts` — zustand vanilla store (`createTourStore(storage)`): `seen: Record<TourId, boolean>`, `active: TourId | null`, `stepIndex`, actions `start(id)`, `next`, `back`, `skip`, `finish` (marks seen, persists), `replay(id)`.
- `src/ui/tour/TourCard.tsx` — the card: title, body, optional illustration, step counter ("2 of 4"), Back / Next / Skip, final step "Got it". Anchors to the target element's bounding rect when one exists and is visible; otherwise centers on screen. Dim backdrop with a cut-out highlight around the target.
- `src/ui/tour/TourIllustrations.tsx` — small SVG/CSS illustrations (mouse dragging background, mouse dragging a face, keyboard keys R U' F2). Looping motion only when not reduced-motion; static otherwise.
- `Layout` mounts `<TourHost />`, which starts the Home tour on `/` when unseen and the Practice tour on `/practice` when unseen (and locale is set). Tour state ignores other routes.
- A "Take the tour again" button: on Home (replays Home tour) and in Practice header (replays Practice tour).

**Behavior**
- Starting: after route render, small delay so targets exist; if a step's target is missing, the card falls back to centered rather than skipping the step.
- Dialog semantics: `role="dialog"`, `aria-labelledby`/`describedby`, focus moves to the card on open and returns to the previously focused element on close; Tab is trapped in the card; Esc = Skip. Marking seen happens on both Skip and Finish.
- While active, the cube's keyboard handler ignores keys (the card owns the keyboard); pointer events on the backdrop don't reach the canvas.
- Reduced motion: no fade/slide on the card, no looping illustrations (`useReducedMotion` from `src/ui/scene/reducedMotion.ts`).
- Mobile/narrow screens: card docks to the bottom instead of anchoring.

**Text** (en first; vi follows the glossary: "công thức", "bước xoay", "khối Rubik"; notation letters never translated). Draft Practice step 3: "Type a face letter — R, L, U, D, F, B — to turn it clockwise. Follow it with ' for counter-clockwise or 2 for a half turn: R, U', F2."

**Testing**
- Unit: `tourStore` (start/next/back/skip persist, storage failure fallback), step data has en+vi keys for every step.
- Component: `TourCard` renders step, Esc skips, focus trap, reduced-motion.
- e2e: new `e2e/tour.spec.ts` (fresh storage): Home tour appears, can be completed, not shown again after reload; Practice tour appears on first visit, covers the three control steps, replay works; typing keys during the tour does not move the cube; Vietnamese variant renders. Existing specs pre-dismiss via `storageState`.

## Left to the builder

- Exact copy wording (en/vi) beyond the drafts, illustration art, card styling per theme, spotlight/cut-out technique, delay timing, whether Replay lives in header or page body.
- Whether Esc/arrow-key handling should be `keydown` on the card or a window listener, provided it satisfies the keyboard constraint above.

## Calls made by me (not the owner)

- Tour starts automatically on first visit to each of Home and Practice (not only from Home).
- Skip counts as seen (no nagging); replay is the way back.
- Replay lives on Home and Practice only.
- Practice has three modes (`scramble` default, `typed`, `twisted`). The tour never switches modes. Step 4 targets the mode selector (`practice-mode` radio group) and its text explains the three modes in one line each; steps 2–3 target the cube, which is visible in every mode.
- Missing target (e.g. nav collapsed on narrow screens) → text-only docked card, no cut-out. The cut-out is desktop-only.
- Deep link to `/practice` on first visit shows only the Practice tour; the Home tour stays unseen and starts whenever Home is first opened.
- Replay restarts the tour without touching the seen flag semantics: finishing or skipping always sets seen = true; replay just calls `start(id)`.
- Illustrations are simple looping SVG/CSS, built within the existing visual language (no new visual direction, so no Task 17-style pause).
