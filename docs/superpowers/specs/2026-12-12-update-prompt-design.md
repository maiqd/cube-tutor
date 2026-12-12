# Update prompt — Design

Date: 2026-12-12
Status: approved
Size: small change

Supersedes two lines of `docs/superpowers/specs/2026-12-06-pwa-design.md`: silent auto-update (`registerType: 'autoUpdate'`) and the non-goal "no update-available toast". Offline caching, the manifest, and the guarded registration stay as they are.

## Intent and why

After a deploy, an open Cube Tutor tab keeps running the old version until something reloads it. Automatic upgrade reloads every open tab as soon as the new version is found, and that handoff is a long wait. Show a bar when a new version is ready and let the learner reload now or later.

## Goals

- When a new version has installed and is waiting, show a bar on every screen: "A new version is ready." with Reload and Later.
- Reload activates that version and refreshes the page.
- Later hides the bar for this visit. The next time they open the app, if that update is still waiting, the bar comes back.
- The lesson or solve keeps going while the bar is up.

## Non-goals

- No offline-ready toast, install banner, changelog, or "what's new" text.
- No warning that the Practice cube will start over. Progress, language, theme, and the tour already live in localStorage; the in-memory cube resetting is why Later exists.
- No periodic poll and no timer calling `registration.update()`. A tab left open is not asked again until the next time the app is opened.
- No special case for the walkthrough tour.
- No changes to `src/core/**`.

## Anti-goals

- Must not reload, or switch the running version, unless the learner clicks Reload.
- Must not cover the cube, steal focus, or block the keyboard.
- Must not appear in `npm run dev` or in the regular Playwright suite (service worker stays off in dev).
- Must not break the existing PWA checks: first install still activates, scope stays `/cube-tutor/`, and a hash route still loads offline.
- Must respect `prefers-reduced-motion`: the bar does not animate.

## Constraints

- Production only, same as today (`import.meta.env.PROD` in `src/main.tsx`). `devOptions.enabled` stays false. `injectRegister` stays false.
- `vite-plugin-pwa` ^2. Prompt mode requires `virtual:pwa-register`. `tsconfig.app.json` lists `compilerOptions.types` explicitly, so `vite-plugin-pwa/client` has to be added there or the virtual module has no types.
- Registration must still swallow a missing `serviceWorker` and a `SecurityError`.
- English and Vietnamese, via `src/i18n/{en,vi}.ts`. Copy addresses the learner without "mình" (`docs/superpowers/specs/vi-glossary.md`).
- Hash routing does not reload the page. Dismiss state lives in memory for the lifetime of the document, so moving between Home and Practice does not bring the bar back.

## Approaches

1. **Ask, then switch — chosen.** `registerType: 'prompt'`. The new service worker installs and waits. The bar's Reload calls the updater from `virtual:pwa-register`, which activates the waiting worker and reloads. The cube and the code stay on the current version until that click.
2. **Take the update, then ask them to refresh.** Keep `autoUpdate` and use `onNeedReload` to show the bar instead of reloading immediately. Smaller change. The open tab is old code on top of the new worker until they refresh, which can glitch a solve, and it is the automatic handoff this feature exists to avoid. The plugin guide recommends prompt when someone might be mid-task.

A version-file poll was dropped. It can ask for a reload before the new files are cached, and it would show up in dev.

Chosen by the owner: **#1**.

## Design

- **Build (`vite.config.ts`):** change `registerType` from `'autoUpdate'` to `'prompt'`. Leave the manifest, Workbox precache, font runtime cache, `cleanupOutdatedCaches`, `injectRegister: false`, and `devOptions.enabled: false` alone. Prompt mode does not force `skipWaiting`, so a new worker waits.
- **Registration (`src/ui/pwa.ts`, `src/main.tsx`):** keep the guard. In production, `main.tsx` dynamically imports `virtual:pwa-register` and passes `registerSW` into `registerServiceWorker`, so unit tests never load the virtual module. `onNeedRefresh` shows the bar and keeps the returned updater. `onOfflineReady` does nothing. `onRegisterError` is swallowed. Do not pass `onNeedReload` (when set, the plugin skips the reload). Call the updater with no argument; the `reloadPage` argument is unused in this plugin version.
- **State (`src/ui/state/updatePromptStore.ts`):** a vanilla zustand store, same pattern as `themeStore`. `show(apply)` records the updater and sets `visible`. `later()` hides the bar and remembers the dismiss for this document. A later `show` in that same document does nothing. `reload()` calls the stored updater. Nothing is written to localStorage.
- **UI (`src/ui/Layout.tsx`):** a full-width strip immediately after the header and before `main`, so it is on every route and pushes the page down. Real buttons. A labelled region. Do not move focus into it. No entrance animation. New class in `src/ui/theme.ts` using existing tokens so Toy Box and Night Session both cover it.
- **Copy:**
  - en: "A new version is ready." / "Reload" / "Later"
  - vi: "Đã có phiên bản mới." / "Tải lại" / "Để sau"
- **Tests:** store tests for show, later-sticks, and reload calling the updater. A component test that the strip renders the copy and both buttons do those two things. Existing `registerServiceWorker` tests still cover the missing-API and throwing-navigator cases. `e2e/pwa.spec.ts` stays as it is and must still pass: the first install activates; the bar only appears when a newer worker is waiting, which that suite never produces.
- **Docs when this ships:** update the PWA bullet in `CLAUDE.md` from silent `autoUpdate` to this prompt.

## Left to the builder

- Padding and the exact token mix for the strip, within the rules above.
- How the component test renders the strip (through `Layout` or a small component the layout mounts).

## Calls made by me (not the owner)

- The strip does not animate and does not take focus.
- No cube-reset warning, no tour exception, no update polling.
- Dismiss lives in a zustand store, not `localStorage` and not a window event.
- The virtual module is loaded only from the production branch in `main.tsx`.
- Vietnamese copy above, under the glossary's address rules.
