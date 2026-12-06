# Vietnamese Support (i18n) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cube Tutor works in English and Vietnamese. First-time visitors choose a language, and Vietnamese is natural beginner-level copy that keeps the standard English cubing terms.

**Architecture:** A zustand `locale` store (mirrors `themeStore`) plus typed per-language dictionaries and a `useT()` hook. The core stays pure: it returns `Msg` objects (`{ id, params }`) instead of sentences, and the UI resolves them. Curriculum structure stays in the core; each method ships per-locale text files keyed by stage, lesson and algorithm id.

**Tech Stack:** React 19, zustand 5, TypeScript, vitest + Testing Library, Playwright. **No new dependencies.**

**Spec:** `docs/superpowers/specs/2026-12-06-vietnamese-i18n-design.md` (read its "Calls made after the builder check" section too).

## Global Constraints

- `src/core/**` imports nothing from React, the DOM, zustand, or `src/ui/**` / `src/i18n/**`.
- localStorage key `cube-tutor/locale/v1`, value is the plain string `'en'` or `'vi'`. Storage unavailable or any other stored value means locale `null`, so the chooser shows. The app must not crash (in-memory fallback).
- Locales: exactly `'en' | 'vi'`. A missing Vietnamese key must fail `tsc`.
- Vietnamese style: address the learner as "bạn"; friendly, short sentences, everyday words. **Terms rule:** keep the standard English term, either left in English (Sune, notation letters, algorithm names) or Vietnamese first with the English in parentheses on first use per lesson, e.g. "chữ thập trắng (white cross)". Face names read "mặt trên (U – Up)" wherever a move is explained. All Vietnamese follows `docs/superpowers/specs/vi-glossary.md`.
- Notation (`R U R'`, letters U D L R F B) is never translated.
- Theme names stay "Toy Box" / "Night Session"; the Vietnamese only glosses them inside aria-labels.
- Existing unit tests and Playwright specs keep asserting English: tests and e2e pin the locale to `en`.
- Vite `base: '/cube-tutor/'` and hash routing unchanged; deep links must survive the chooser.
- Every commit message ends with the attribution line the session specifies.
- Verification command used by every task unless stated: `npm test && npx tsc -b` → all pass, no type errors.

## Review Focus

1. **Deep link on first visit** (`#/learn/cross`, no stored locale): the chooser shows, and after choosing, the app lands on that lesson (Task 9).
2. **Storage unavailable** (`localStorage` throws): the chooser shows, a choice works for the rest of the page load, no crash (Tasks 1, 9).
3. **Garbage stored value** (`cube-tutor/locale/v1 = "fr"`): treated as "not chosen", so the chooser shows (Task 1).
4. **Switching language while a Practice solution is on screen:** goals, notes and the celebration banner re-render in the new language, with no stale English (Task 7).
5. **Narrow viewport (375px) in Vietnamese:** the header, with the language switch, causes no horizontal scroll and the switch stays reachable (Task 9).

---

## File Structure

| File | Responsibility |
|---|---|
| `src/core/messages.ts` (new) | `Msg` type, `CORE_MESSAGE_IDS`, `msg()` helper. Pure. |
| `src/i18n/locale.ts` (new) | `Locale` type, `localeStore`, `LOCALE_KEY`, `detectLocale()`, `bindLocaleToDocument()` |
| `src/i18n/index.ts` (new) | `useT()`, `useLocale()`, `format()` and `tm()` helpers |
| `src/i18n/en.ts`, `src/i18n/vi.ts` (new) | UI + core-message dictionaries (`vi` is typed against `en`'s keys) |
| `src/core/curriculum/text/beginner.en.ts`, `beginner.vi.ts` (new) | Curriculum text for the beginner method |
| `src/ui/LanguageChooser.tsx` (new) | First-visit chooser |
| `src/ui/LanguageSwitch.tsx` (new) | Header switch |
| `docs/superpowers/specs/vi-glossary.md` (new) | Glossary all Vietnamese follows |

---

### Task 1: Glossary and i18n runtime

**Files:**
- Create: `docs/superpowers/specs/vi-glossary.md`, `src/i18n/locale.ts`, `src/i18n/index.ts`, `src/i18n/en.ts`, `src/i18n/vi.ts`, `src/i18n/i18n.test.ts`
- Modify: `src/test-setup.ts`
- Commit also: the design spec and this plan (currently untracked)

**Interfaces:**
- Produces:
  - `type Locale = 'en' | 'vi'`; `const LOCALES: readonly Locale[]`; `const LOCALE_KEY = 'cube-tutor/locale/v1'`
  - `createLocaleStore(storage?: ProgressStorage, nav?: () => string): StoreApi<{ locale: Locale | null; setLocale(l: Locale): void }>` and singleton `localeStore` (reuses `defaultStorage`/`ProgressStorage` from `src/ui/state/progressStore.ts`)
  - `detectLocale(language?: string): Locale` returns `'vi'` when the string starts with `vi`, otherwise `'en'` (default argument `navigator.language`)
  - `bindLocaleToDocument(store?, root?): () => void` sets `<html lang>` (`en` while the locale is `null`) and `document.title` to `Cube Tutor`, and returns an unsubscribe
  - `format(template: string, params?: Record<string, string | number>): string`, which replaces `{name}` and leaves unknown placeholders intact
  - `type MessageKey = keyof typeof en`; `useT(): (key: MessageKey, params?) => string`; `useLocale(): Locale` (falls back to `'en'` when the store is `null`)
  - `tm(t, msg: Msg): string` resolves a core message through `t`. Core ids are valid `MessageKey`s.
- Consumes: `ProgressStorage`, `defaultStorage` from `src/ui/state/progressStore.ts`.

- [x] **Step 1: Write the glossary.** `vi-glossary.md` is a table with the columns *English term | Vietnamese | how it appears in copy*, covering: cube, layer, face, edge, corner, center, algorithm, notation, clockwise, counter-clockwise, half turn, scramble, solve, white cross, first layer, second layer, yellow cross, orient / permute last corners, Sune, mirror sune, hold the cube, stage, lesson, practice, library, and the face names with their letters. It also records the term rule with two worked examples. Add a line at the top saying "Draft for owner or native-speaker review".
- [x] **Step 2: Write the failing tests** in `src/i18n/i18n.test.ts`:
  - `detectLocale('vi-VN')` → `'vi'`; `'vi'` → `'vi'`; `'en-US'` → `'en'`; `'fr'` → `'en'`
  - store starts `null` with empty storage; `setLocale('vi')` persists `'vi'` under `LOCALE_KEY`
  - **garbage value:** storage holds `'fr'` → initial `null`
  - **unavailable storage:** a storage whose `getItem` and `setItem` throw → initial `null`, `setLocale('vi')` does not throw and `getState().locale === 'vi'`
  - `format('Hi {name}, {n} left', { name: 'An', n: 3 })` → `'Hi An, 3 left'`; an unknown placeholder is left untouched
  - **placeholder parity:** for every key in `en`, the set of `{placeholder}` names in `en[key]` equals the set in `vi[key]`
  - `bindLocaleToDocument` sets `lang="vi"` after `setLocale('vi')`, and `lang="en"` while `null`
- [x] **Step 3: Run `npx vitest run src/i18n`** → FAIL (modules missing).
- [x] **Step 4: Implement** the files above. `en.ts` starts with a handful of keys (`'app.name': 'Cube Tutor'`), `vi.ts` is `export const vi: Record<MessageKey, string>`. Later tasks add keys to both. In `src/test-setup.ts` add a `beforeEach` that sets `localeStore.setState({ locale: 'en' })`.
- [x] **Step 5: Run the verification command** → PASS.
- [x] **Step 6: Commit** `feat(i18n): locale store, translation runtime, and glossary` (include the spec and plan docs).

---

### Task 2: Core messages instead of English sentences

**Files:**
- Create: `src/core/messages.ts`
- Modify: `src/core/cube/types.ts` (`ValidationResult.reason`), `src/core/cube/validate.ts`, `src/core/cube/moves.ts`, `src/core/solver/types.ts`, `src/core/solver/{cross,firstLayer,secondLayer,yellowCross,orientCorners,permuteCorners,pipeline}.ts`, `src/ui/practice/solveFlow.ts`, `src/ui/screens/Practice.tsx` (call sites only), `src/i18n/en.ts`, `src/i18n/vi.ts`
- Test: update `src/core/cube/validate.test.ts`, `moves.test.ts`, `src/core/solver/*.test.ts`, `src/ui/practice/solveFlow.test.ts`, `src/ui/screens/Practice.test.tsx`

**Interfaces:**
- Produces:
  - `type Msg = { id: CoreMessageId; params?: Record<string, string | number> }`
  - `const CORE_MESSAGE_IDS` (a readonly tuple) and `type CoreMessageId = (typeof CORE_MESSAGE_IDS)[number]`
  - `msg(id: CoreMessageId, params?): Msg`
  - `ValidationResult = { ok: true } | { ok: false; reason: Msg }`
  - `SolutionStep { moves; goal: Msg; note?: Msg; algorithmRef? }`; `Solution.error?: Msg`
  - `NotationError` gains `id: 'notation.invalid'` and `params: { token }`, and keeps its English `.message` for logs
  - `solveFlow`: `SolveResult` / `TypedResult` `error: Msg`; `EMPTY_TYPED_ERROR: Msg`; `celebration(...)`: `Msg | null`
- Consumes: `tm`, `useT` from Task 1 (Practice only).
- Ids to define: the 8 validation reasons (`validate.stickerCount`, `validate.colorCount`, `validate.centers`, `validate.cornerColors`, `validate.edgeColors`, `validate.cornerTwist`, `validate.edgeFlip`, `validate.swap`); `notation.invalid`, `practice.error.badToken` (param `token`), `practice.error.empty`, `practice.error.twistFirst`; per stage `solver.goal.<stageId>`, `solver.note.<stageId>` and `solver.note.<stageId>.done` (the variant used today when `all.length === 0`); `celebration.<stageId>` for cross, first-layer, second-layer, yellow-cross and orient-corners. Params are strings and numbers only, with no nesting.

- [ ] **Step 1: Write the failing tests.** Update existing assertions from prose to ids:
  - validate: the swap case → `reason.id === 'validate.swap'`; twisted → `'validate.cornerTwist'`; flipped → `'validate.edgeFlip'`; and so on for each reason
  - moves: `parseNotation('X')` throws a `NotationError` with `id === 'notation.invalid'` and `params.token === 'X'`
  - each solver test: `step.goal.id === 'solver.goal.<stageId>'`, and `step.note.id` is `solver.note.<stageId>` (or the `.done` variant when no moves are needed)
  - solveFlow: an empty typed string → `error.id === 'practice.error.empty'`; the bad token `"Q"` → `'practice.error.badToken'` with `params.token === 'Q'` (the learner's original casing); an impossible state → `error.id === 'validate.swap'`
  - add `src/i18n/i18n.test.ts` cases: every `CoreMessageId` has a non-empty entry in both `en` and `vi`
- [ ] **Step 2: Run `npm test`** → FAIL.
- [ ] **Step 3: Implement.** Create `messages.ts`; change each emission site to `msg(...)` (the English text moves into `en.ts` verbatim, same wording as today). `solveFlow.ts` keeps its logic and swaps strings for `Msg`. `Practice.tsx` renders `tm(t, msg)` wherever it printed `error`, `goal`, `note` or the celebration. Write the Vietnamese for every new key in `vi.ts`. The "can't be solved by turning" family needs warm, plain wording that keeps the meaning of invariant 1. In `Practice.tsx`, group steps by `goal.id` instead of the string. `noImplicitAny`/`tsc` finds any missed site.
- [ ] **Step 4: Run the verification command** → PASS.
- [ ] **Step 5: Commit** `refactor(core): emit message ids instead of English sentences`.

---

### Task 3: Curriculum text out of the module

**Files:**
- Create: `src/core/curriculum/text/beginner.en.ts`
- Modify: `src/core/curriculum/types.ts`, `src/core/curriculum/beginner.ts`, `src/core/registry.ts`, `src/i18n/index.ts`, all screens that read `.title/.goal/.body/.name/.description` (`Home`, `Path`, `Lesson`, `Library`, `Practice`), and their tests plus `src/ui/practice/solveFlow.test.ts`, `src/core/curriculum/beginner.test.ts`
- Test: `src/core/curriculum/beginner.test.ts`, `src/i18n/i18n.test.ts`

**Interfaces:**
- Produces:
  - `Algorithm { id; notation; moves }` (name and description removed), `Lesson { id; algorithmRefs; challengeAlgorithmId? }`, `Stage { id; order; lessons; algorithms }`
  - `interface CurriculumText { stages: Record<string, { title: string; goal: string }>; lessons: Record<string, { title: string; body: string }>; algorithms: Record<string, { name: string; description: string }> }`
  - registry entry becomes `{ strategy, curriculum, text: Record<string, CurriculumText> }` (keys are locale codes)
  - `useCurriculumText(methodId = 'beginner'): CurriculumText`, which returns the text for the current locale
  - test helper `src/test-utils/enText.ts` exporting `enText: CurriculumText` (from `methods.get('beginner')!.text.en`), so existing UI tests keep asserting English
- Text moved: every title, goal, body, algorithm name and description in `beginner.ts`, character for character.

- [ ] **Step 1: Write the failing tests:**
  - `beginner.test.ts`: for each registered method and each locale in its `text`, every stage id, lesson id and algorithm id in the structure has a non-empty entry, and no entry has an id absent from the structure
  - `beginner.test.ts`: `methods.get('beginner')!.text` has an `en` key
  - existing Path/Lesson/Library/Practice/solveFlow tests: replace `stage.title`, `lesson.title`, `alg.name`, `alg.description` with `enText.stages[id].title` and so on (the structure objects no longer carry text)
- [ ] **Step 2: Run `npm test`** → FAIL.
- [ ] **Step 3: Implement.** Strip text from `beginner.ts`'s helpers (`alg(id, notation)`); write `beginner.en.ts` with the moved text; register in `registry.ts`; screens read text via `useCurriculumText()`. UI behaviour stays identical in English. `Lesson.tsx`'s `paragraphs(lesson.body)` keeps working on the text value.
- [ ] **Step 4: Run the verification command** → PASS (all pre-existing tests still green).
- [ ] **Step 5: Commit** `refactor(curriculum): move lesson text into per-locale text files`.

---

### Task 4: Layout, header, NotFound, and a theme gloss

**Files:**
- Modify: `src/ui/Layout.tsx`, `src/ui/screens/NotFound.tsx`, `src/ui/state/themeStore.ts` (labels), `src/i18n/en.ts`, `src/i18n/vi.ts`, `src/ui/Layout.test.tsx`

**Interfaces:**
- Consumes: `useT` (Task 1).
- Produces: keys for the skip link, brand-adjacent text, the four nav labels (Home, Path, Practice, Library), the theme button label and aria-label (the aria-label glosses the theme in Vietnamese), the Sound on/off label, and the NotFound copy. `THEME_LABELS` stays exported (brand names) and is not translated.

- [ ] **Step 1: Write the failing test** in `Layout.test.tsx`: with locale `vi`, the nav shows the Vietnamese labels (assert `getByRole('link', { name: <Vietnamese Path label> })`), the skip link is Vietnamese, and the theme button's accessible name contains "Night Session" or "Toy Box". With `en` the existing assertions still pass.
- [ ] **Step 2: Run `npx vitest run src/ui/Layout.test.tsx`** → FAIL.
- [ ] **Step 3: Replace the hard-coded strings** with `t(...)`. The nav should still read as short labels, so use Vietnamese words that fit (check the glossary).
- [ ] **Step 4: Run the verification command** → PASS.
- [ ] **Step 5: Commit** `feat(i18n): translate layout and header`.

---

### Task 5: Home, Path, Library

**Files:**
- Modify: `src/ui/screens/Home.tsx`, `Path.tsx`, `Library.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`, their `*.test.tsx`

**Interfaces:**
- Consumes: `useT`, `useCurriculumText` (Tasks 1, 3). Interpolated strings use params, e.g. `home.stageLabel` = `Stage {n} · {title}`, `library.unlockAt` = `Unlock at stage: {title}`.
- Produces: all visible text and aria-labels for these three screens as keys.

- [ ] **Step 1: Write the failing tests:** under locale `vi`, render each screen and assert a few Vietnamese strings (heading, a button, the unlock hint). English assertions stay as they are. Stage and algorithm names come from the curriculum text, so under `vi` they will still be English until Task 8. Assert only the chrome here.
- [ ] **Step 2: Run the three test files** → FAIL.
- [ ] **Step 3: Extract every string** (including `aria-label`, `title` and `alt`) into keys; write the Vietnamese.
- [ ] **Step 4: Run the verification command** → PASS.
- [ ] **Step 5: Commit** `feat(i18n): translate home, path and library`.

---

### Task 6: Lesson screen and move captions

**Files:**
- Modify: `src/ui/screens/Lesson.tsx`, `src/ui/lesson/moveCaption.ts`, `src/ui/scene/MiddleLayerHint.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`, `src/ui/screens/Lesson.test.tsx`, `src/ui/scene/MiddleLayerHint.test.tsx`; add `src/ui/lesson/moveCaption.test.ts`

**Interfaces:**
- Produces: `describeMove(move: Move, t: ReturnType<typeof useT>): { long: string; short: string }` (the face name and direction come from keys `face.U` … `face.B` and `dir.cw`, `dir.ccw`, `dir.half`). Vietnamese `long` includes the face letter, e.g. "Xoay mặt trên (U – Up) theo chiều kim đồng hồ".
- Consumes: `useT`, `useCurriculumText`.

- [ ] **Step 1: Write the failing tests:**
  - `moveCaption.test.ts`: `describeMove({ face: 'R', turn: "'" }, tEn).long` equals today's English text exactly; with `tVi`, `long` contains `R` and `Right`
  - Lesson screen under `vi`: buttons ("Got it", "Try it", next lesson) and the hint are Vietnamese
  - MiddleLayerHint under `vi`: the hint text is Vietnamese and its live region stays mounted (keep the existing assertion)
- [ ] **Step 2: Run the three files** → FAIL.
- [ ] **Step 3: Implement.** Replace the strings (including the "Next lesson: {title}" composition, which becomes a keyed template with a `{title}` param). Update the one `describeMove` call site in `Lesson.tsx`.
- [ ] **Step 4: Run the verification command** → PASS.
- [ ] **Step 5: Commit** `feat(i18n): translate lesson screen and move captions`.

---

### Task 7: Practice screen

**Files:**
- Modify: `src/ui/screens/Practice.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`, `src/ui/screens/Practice.test.tsx`

**Interfaces:**
- Consumes: `tm`, `useT`, `Msg` results (Task 2).
- Produces: every remaining Practice string as a key (mode labels, buttons, the scramble input's label and placeholder, the playback controls, "Next up: {title}", the stage group headings).

- [ ] **Step 1: Write the failing tests** (all under locale `vi`):
  - **invariant 1:** an impossible state → the friendly Vietnamese "can't be solved by turning" message, no steps rendered
  - **invariant 2:** typing `R Q` → inline Vietnamese error naming the token `Q`; an empty input → the Solve button disabled or the Vietnamese empty error, never a crash
  - **invariant 3:** learned only the cross → one step group, the Vietnamese celebration banner, no later stages
  - **Review Focus 4:** render Practice in `en` with a solved partial solution, call `localeStore.getState().setLocale('vi')`, and assert the goal, note and banner now show the Vietnamese text, with the English strings gone from the document
- [ ] **Step 2: Run `npx vitest run src/ui/screens/Practice.test.tsx`** → FAIL.
- [ ] **Step 3: Extract strings and render `Msg`s through `tm`.** Do not store resolved strings in component state, only `Msg`s, so a locale change re-renders them.
- [ ] **Step 4: Run the verification command** → PASS.
- [ ] **Step 5: Commit** `feat(i18n): translate practice screen`.

---

### Task 8: Vietnamese curriculum text

**Files:**
- Create: `src/core/curriculum/text/beginner.vi.ts`
- Modify: `src/core/registry.ts`, `src/core/curriculum/beginner.test.ts`

**Interfaces:**
- Consumes: `CurriculumText` (Task 3). Produces: `text.vi` registered for `beginner`.

- [ ] **Step 1: Write the failing tests** in `beginner.test.ts`:
  - `Object.keys(methods.get('beginner')!.text).sort()` equals `['en', 'vi']`
  - **notation preserved:** for every lesson, every algorithm notation string that occurs in the `en` body also occurs, unchanged, in the `vi` body
  - **terms kept:** for each stage, the `vi` title or goal contains the stage's English key term from the glossary (cross → `white cross`, yellow-cross → `yellow cross`, orient/permute → `Sune` or `corner`, as the glossary records)
  - `vi` bodies are not copies of `en` (no body equals its English counterpart)
- [ ] **Step 2: Run `npx vitest run src/core/curriculum`** → FAIL.
- [ ] **Step 3: Write `beginner.vi.ts`.** Rewrite every title, goal, body, algorithm name and description for beginners, following the glossary and style rules. Keep the encouraging tone of the English ("You have got this!") in natural Vietnamese, not word for word. Algorithm names stay as the English names (Sune, Mirror sune, Right hook…), with a Vietnamese description beside them.
- [ ] **Step 4: Run the verification command** → PASS.
- [ ] **Step 5: Commit** `feat(i18n): Vietnamese curriculum text`.

---

### Task 9: Language chooser, header switch, document binding

**Files:**
- Create: `src/ui/LanguageChooser.tsx`, `src/ui/LanguageSwitch.tsx`, `src/ui/LanguageChooser.test.tsx`, `e2e/language.spec.ts`
- Modify: `src/App.tsx`, `src/main.tsx` (call `bindLocaleToDocument()`), `src/ui/Layout.tsx` (mount the switch), `src/index.css`, `src/App.test.tsx`, `playwright.config.ts` (pin `en`), `src/i18n/en.ts`, `src/i18n/vi.ts`

**Interfaces:**
- Consumes: `localeStore`, `detectLocale`, `LOCALE_KEY`, `useT`.
- Produces: `LanguageChooser` (no props) and `LanguageSwitch` (no props). `App` renders `<LanguageChooser />` instead of `<RouterProvider />` while `locale === null`.
- The chooser is a full-screen `role="dialog"` with `aria-modal`, labelled "Choose your language / Chọn ngôn ngữ", with two buttons ("English", "Tiếng Việt"). The `detectLocale(navigator.language)` match is focused and visually highlighted. The chooser's own text is always bilingual (it can't depend on a locale that isn't chosen yet). No animation under `prefers-reduced-motion`.
- The switch shows the other language's name and calls `setLocale`. At narrow widths it collapses to `EN` / `VI`.
- `playwright.config.ts` gets `use.storageState` with `cube-tutor/locale/v1 = 'en'` for the `localStorage` origin, so existing specs skip the chooser. The new spec overrides it with an empty state.

- [ ] **Step 1: Write the failing tests:**
  - component: with locale `null`, the dialog renders both buttons and the `vi` button has focus when `navigator.language` is `vi-VN` (stub it); clicking it sets locale `vi` and persists; `App` with locale `null` does not render the nav
  - e2e `language.spec.ts` (empty storage state):
    - first visit shows the chooser; choose Tiếng Việt → the home page nav is Vietnamese; reload → no chooser, still Vietnamese; the header switch flips to English
    - **Review Focus 1:** `goto('#/learn/cross')` shows the chooser; choosing English lands on the white-cross lesson
    - **Review Focus 2:** `addInitScript` makes `localStorage.getItem`/`setItem` throw; the chooser shows, a choice works, the app is usable, and there are no console errors
    - **Review Focus 5:** viewport 375×700 in Vietnamese: `document.documentElement.scrollWidth <= innerWidth`, and the switch is visible and clickable
    - `<html lang>` is `vi` after choosing Vietnamese
- [ ] **Step 2: Run `npx vitest run src/ui/LanguageChooser.test.tsx src/App.test.tsx` and `npx playwright test e2e/language.spec.ts`** → FAIL.
- [ ] **Step 3: Implement** the two components and the App gate. `Layout.tsx` mounts `LanguageSwitch` in `.ct-tools`. Style for both themes in `index.css`.
- [ ] **Step 4: Run the verification command, then `npm run test:e2e`** → all pass. The pre-existing specs run in English through the pinned storage state.
- [ ] **Step 5: Commit** `feat(i18n): first-visit language chooser and header switch`.

---

### Task 10: Vietnamese end-to-end, docs and final check

**Files:**
- Modify: `e2e/practice.spec.ts` (or add `e2e/practice.vi.spec.ts`), `CLAUDE.md`, `README.md`

- [ ] **Step 1: Write the failing e2e** (storage state `vi`): a typo'd scramble gives the inline Vietnamese error and the app stays usable (invariant 2); a partial-progress solve shows the Vietnamese celebration and only learned stages (invariant 3); a refresh on `#/practice` keeps Vietnamese and renders the screen (invariant 4); with reduced motion emulated, the chooser and the app are usable (invariant 5).
- [ ] **Step 2: Run `npx playwright test e2e/practice.vi.spec.ts`** → FAIL until the spec exists and passes. Fix any untranslated string it finds by adding keys to both dictionaries.
- [ ] **Step 3: Update docs.** In `CLAUDE.md`, add to "Conventions": the locale key and rule, the `Msg` rule for the core, the curriculum-text location, and the Vietnamese terms rule. Update the Commands and Architecture notes where they mention curriculum text. In `README.md`, add a short note on languages.
- [ ] **Step 4: Run the full suite:** `npm test && npx tsc -b && npm run build && npm run test:e2e` → all pass.
- [ ] **Step 5: Manual pass.** Run `npm run dev` and click through each screen in Vietnamese in both themes. List any untranslated English or overflow in the hand-off, and ask the owner or a native speaker to review `vi.ts`, `beginner.vi.ts` and the glossary before release.
- [ ] **Step 6: Commit** `docs: i18n conventions and Vietnamese e2e coverage`.
