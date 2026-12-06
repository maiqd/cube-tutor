# Vietnamese support (i18n) — design

Date: 2026-12-06. Status: draft for owner approval.

## Intent and why

Cube Tutor is English-only. The owner wants a Vietnamese version for **total beginners**. The Vietnamese must be easy to understand and natural, not a literal translation. Learners should still be able to search the web for further help, so **cubing terms keep their English name**, either left in English or shown in parentheses beside the Vietnamese.

On first visit the app asks which language the learner wants.

## Goals

- Every learner-visible string exists in English and Vietnamese: UI chrome, screens, curriculum, solver step text, validation and parse errors, aria-labels, and the document title.
- First visit shows a language chooser. The choice is persisted and can be changed later from the header.
- Adding a third language later means adding files, not touching components.
- A missing Vietnamese key is a **compile error**.

## Non-goals

- More than two languages in v1. No locale-aware number or date formatting; the app has almost none.
- Translating the notation itself. `R U R'` and the letters U D L R F B are universal and stay as they are.
- Changing cube logic, the solver algorithms, or the plugin model.
- Auto-translation at runtime. Vietnamese copy is written by hand (see Vietnamese style).

## Anti-goals

- A literal, stiff translation that a beginner finds harder than the English.
- Translation that hides the standard English terms, so the learner cannot search for them.
- Any acceptance invariant from `CLAUDE.md` regressing. In particular, errors for impossible cubes and typo'd scrambles stay friendly, in both languages.
- The chooser blocking or confusing a returning learner. It appears only once.

## Constraints

- `src/core/**` stays pure: no React, DOM, or zustand imports. So the core must not hold translated sentences or import the i18n runtime. It returns **message ids with parameters**, and the UI translates them.
- localStorage key `cube-tutor/locale/v1`, with the same in-memory fallback rule as progress and theme: the app must work when storage is unavailable.
- Vite `base` and hash routing are unchanged. The chooser must not break deep links (invariant 4): a deep link renders the chooser first on a first visit, then lands on the requested route.
- `prefers-reduced-motion` applies to the chooser too (invariant 5).
- Existing unit tests and Playwright e2e specs assert English text. They must keep passing by pinning the locale to `en` in test setup and e2e storage state.

## Approaches considered

- **A. Small custom setup (chosen).** A zustand locale store, typed per-language dictionaries, and a `useT()` hook. No new dependency. The compiler checks key parity. It matches the theme store pattern. The cost is a little lookup code of our own, which is acceptable because we only need `{name}`-style substitution.
- **B. `react-i18next`.** Standard, with plural rules and lazy-loading. It adds weight and machinery for two languages, and its keys are not type-checked without extra setup. It would pay off only with many languages.
- **C. Duplicate Vietnamese screens.** Rejected: the copies would drift, and it contradicts the plugin model.

The owner picked A.

## Design

### Runtime

- `src/i18n/locale.ts`, a zustand store mirroring `themeStore`. It holds `locale: 'en' | 'vi' | null` (`null` means not yet chosen), `setLocale()`, and persistence under `cube-tutor/locale/v1`. It reads storage defensively. It also mirrors the locale to `<html lang>`.
- `src/i18n/en.ts` is the source dictionary, a typed object. `src/i18n/vi.ts` is declared `satisfies` the same key type, so a missing or extra key fails `tsc`.
- `useT()` returns `t(key, params?)`. Substitution uses `{name}`. English-only plural cases are handled with separate keys rather than a plural engine.
- Dictionary values are plain strings. Where a sentence needs a link or bold, split it into several keys. Do not embed markup in strings.

### Core messages

- The core's English sentences become `{ id, params }` message objects: the validation reasons in `validate.ts`, the `goal` and `note` of each solver step, and the `NotationError` text.
- UI code resolves `{ id, params }` through `t`. Core tests assert ids, not prose.
- `SolutionStep.goal` and `.note` and `Solution.error` change type from `string` to a message ref. Callers in `solveFlow.ts`, `Practice.tsx` and the playback code are updated.

### Curriculum

- Structure stays in `src/core/curriculum/beginner.ts`: ids, ordering, notation, algorithm refs, challenge ids. Its text fields (titles, goals, lesson bodies, algorithm names and descriptions) move to per-language curriculum text files, `src/core/curriculum/text/<method>.<locale>.ts` (registered in `src/core/registry.ts`), keyed by stage, lesson and algorithm id.
- Completeness of the curriculum text against the structure is enforced by the unit test in `beginner.test.ts`, which CI runs (`npm test`) before the build, so a lesson with no Vietnamese text fails the deploy.
- Vietnamese bodies are rewritten, not translated word for word.

### First-visit chooser

- Shown when `locale === null`: a full-screen card titled "Choose your language / Chọn ngôn ngữ" with two large buttons, English and Tiếng Việt.
- The button matching `navigator.language` is pre-highlighted and focused. Anything starting with `vi` highlights Tiếng Việt, and everything else highlights English.
- Choosing a language persists it and shows the app at the current route. The chooser is a labelled dialog and keyboard-operable, and it is shown without animation under reduced motion.
- If storage is unavailable, the chooser shows once per page load and the choice lives in memory.
- A language switch in the header (next to Theme and Sound) shows the other language's name. It switches immediately.

### Vietnamese style (the owner's requirement)

- Second person is "bạn". The tone is friendly and encouraging, with short sentences and everyday words. Avoid Sino-Vietnamese or formal words where a plain word exists.
- **Terms rule:** keep the standard English term. Either leave it in English (Sune, Y-cross as named in the app, notation letters, algorithm names), or write Vietnamese first and the English in parentheses on first use in each lesson, e.g. "chữ thập trắng (white cross)", "thuật toán (algorithm)", "tầng đầu tiên (first layer, F2L-style)". The English terms the learner can search for are always visible somewhere on the screen they matter.
- Face names read "mặt trên (U – Up)", "mặt phải (R – Right)", and so on, wherever a move is explained.
- The two themes keep their English brand names ("Toy Box", "Night Session") with a Vietnamese gloss only in the aria-label.
- The owner (or a native speaker they nominate) gets to review `vi.ts` and the curriculum text before release. Drafting is my job.

### Testing

- Unit: the locale store (initial value, persistence, storage-unavailable fallback). `t()` substitution. A test that walks the curriculum structure and asserts every id has text in every locale. Core tests move to message ids.
- Component: the chooser (focus, `navigator.language` highlight, persist), and one screen rendered in Vietnamese.
- E2E: a first-visit spec (chooser appears, choose Vietnamese, the home page is Vietnamese, reload skips the chooser, the header switch flips back). Existing specs pre-set `en` in storage.
- Acceptance invariants 1–3 get a Vietnamese variant each: impossible cube, typo'd scramble, partial solve.

## Left to the builder

- File layout under `src/i18n/` beyond what is named here, and how the curriculum-text completeness check is expressed.
- The exact wording of Vietnamese strings, within the style rules above.
- Visual styling of the chooser, in keeping with both themes.
- Order of work, and splitting the change into plan tasks.

## Calls made after the builder check

These were settled by the builder check. They are my calls, not the owner's, and the owner can overrule any of them.

1. **Plugin contract.** `CurriculumModule` keeps only structure: ids, order, notation, algorithm refs, challenge ids. Titles, goals, bodies and algorithm names/descriptions are removed from it. Each method ships a `CurriculumText` per locale, keyed by stage, lesson and algorithm id, and registers it next to the module in `src/core/registry.ts`. A future method (CFOP, 2x2) supplies structure plus text files and never special-cases anything. The completeness check is typed against the module's ids.
2. **Message params.** Params are strings and numbers only. There is no nesting and no recursive resolver. A message that needs a face or stage name uses its own id, for example `solver.goal.cross`, and the translator writes the name in the sentence. Where a solver note needs a count or a move list, it passes them as params.
3. **Placeholder parity.** `satisfies` guarantees key parity. A unit test checks that every key has the same `{placeholder}` set in `en` and `vi`. `NotationError` keeps an English `.message` for logs and also carries `id` and `params`. The UI catch sites read the id, and e2e assertions are written against the displayed text of the pinned locale.
4. **Chooser vs routing.** When `locale === null`, the chooser **replaces** the router's output. The app has not mounted, so no effects run underneath. The hash stays in the URL, so choosing lands on the deep link. Before a choice, `<title>` is "Cube Tutor" and `<html lang>` is `en`. After a choice both follow the locale.
5. **Glossary.** The first plan task drafts `docs/superpowers/specs/vi-glossary.md`: the Vietnamese for layer, edge, corner, center, face, algorithm, notation, stage names and so on, with the English term alongside. All Vietnamese copy follows it. The owner can read it early, before the bulk of the copy is written.
6. **Header space.** The language switch must stay reachable at narrow widths. If the header is too tight, it wraps or collapses to a short label (EN / VI). The builder decides how.
