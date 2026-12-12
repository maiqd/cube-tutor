# PWA Support — Design

Date: 2026-12-06
Status: drafted, pending owner approval

Silent auto-update and the "no update-available toast" non-goal are superseded by `docs/superpowers/specs/2026-12-12-update-prompt-design.md`.

## Intent and why

Make Cube Tutor an installable Progressive Web App so learners can add it to their phone or desktop home screen, launch it as a standalone app, and keep learning and practicing offline.

## Goals

- Installable PWA with a valid Web App Manifest (`manifest.webmanifest`) scoped to `/cube-tutor/` for GitHub Pages.
- Full offline support after first load via a Workbox service worker (`sw.js`) that precaches the app shell and bundles and caches font subsets on demand.
- Complete icon set generated from `public/favicon.svg`: `192×192`, `512×512`, and `512×512` maskable PNGs alongside existing `favicon.svg` and `apple-touch-icon.png` (`180×180`).
- `<meta name="theme-color">` synced to the active theme (`#fff4de` for Toy Box, `#0f1014` for Night Session) both before first paint and on live theme toggles, plus iOS home-screen meta tags.
- Silent auto-updates on deploy (`registerType: 'autoUpdate'`).

## Non-goals

- No custom in-app install button/banner (`beforeinstallprompt`) or update-available toast.
- No push notifications, background sync, or backend.
- No changes to `src/core/**`, `src/i18n/**`, or the header/navigation UI.

## Anti-goals

- Must not break existing acceptance invariants (deep links on hash routes, `prefers-reduced-motion`, storage-unavailable fallback).
- Must not interfere with `npm run dev` HMR or existing Playwright e2e specs (header tab order, dev server caching).
- Must not bloat initial precache with unused `@fontsource` subsets (e.g. devanagari or legacy `.woff` files).

## Constraints (from the codebase)

- Vite 8 (`vite: ^8.4.0`) with `base: '/cube-tutor/'` and hash routing (`HashRouter`), deployed statically to GitHub Pages.
- Main JS bundle (`dist/assets/index-*.js`) is ~1.5 MB (Three.js / R3F); Workbox's `maximumFileSizeToCacheInBytes` needs headroom (e.g. `3 * 1024 * 1024`) so future small bundle growth doesn't break the build.
- Two themes (`toybox`: `#fff4de`, `night`: `#0f1014`) applied in `index.html` before first paint and via `bindThemeToDocument()` in `src/ui/state/themeStore.ts`.
- Service worker registration must be guarded so environments without `navigator.serviceWorker` (or restricted storage) never throw.

## Approaches considered

1. **`vite-plugin-pwa` (Workbox `generateSW`), quiet / auto-update — chosen.** Generates `manifest.webmanifest` and precaching `sw.js` at build time scoped to `/cube-tutor/`, caches fonts at runtime, and updates silently without UI clutter. Trades off adding one dev dependency (`vite-plugin-pwa`).
2. **Hand-rolled manifest + custom service worker.** Zero new dependencies, but hashed Vite asset lists and cache invalidation have to be maintained manually, making offline behavior more fragile across deploys.
3. **`vite-plugin-pwa` + in-app install & update prompts.** Same Workbox base plus themed EN/VI install button and reload toast, but adds UI/i18n maintenance and touches header/layout while `beforeinstallprompt` isn't supported on iOS Safari anyway.

Chosen by the owner: **#1**.

## Design

- **Build & plugin (`vite.config.ts`):** Add `VitePWA` from `vite-plugin-pwa` with:
  - `registerType: 'autoUpdate'`
  - `devOptions: { enabled: false }` (dev server and standard e2e stay unaffected)
  - `includeAssets: ['favicon.svg', 'apple-touch-icon.png']`
  - `manifest`: `name: 'Cube Tutor'`, `short_name: 'Cube Tutor'`, `description: 'Learn to solve a 3x3 Rubik\'s cube step by step with an interactive 3D cube.'`, `id: '/cube-tutor/'`, `start_url: '/cube-tutor/'`, `scope: '/cube-tutor/'`, `display: 'standalone'`, `background_color: '#fff4de'`, `theme_color: '#fff4de'`, `icons` (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png` with `purpose: 'maskable'`).
  - `workbox`: `globPatterns: ['**/*.{js,css,html,svg,png}']` (excludes `.woff`/`.woff2` from upfront precache), `maximumFileSizeToCacheInBytes: 3 * 1024 * 1024`, `cleanupOutdatedCaches: true`, and a `CacheFirst` `runtimeCaching` rule for `\.woff2?$` so only the fonts the browser actually requests (e.g. Vietnamese subsets when `lang="vi"`) are cached for offline use.
- **Icons (`public/`):** Generate `pwa-192x192.png`, `pwa-512x512.png`, and `pwa-maskable-512x512.png` (cube centered inside the 80% safe zone on `#fff4de`) from `public/favicon.svg`.
- **HTML & theme-color sync (`index.html`, `src/ui/state/themeStore.ts`):**
  - Add `<meta name="theme-color" content="#fff4de" />`, `<meta name="apple-mobile-web-app-capable" content="yes" />`, `<meta name="apple-mobile-web-app-title" content="Cube Tutor" />`, and `<meta name="apple-mobile-web-app-status-bar-style" content="default" />` to `index.html`.
  - Update the inline pre-paint script in `index.html` and `bindThemeToDocument()` in `src/ui/state/themeStore.ts` to keep `<meta name="theme-color">` in sync (`#fff4de` for `toybox`, `#0f1014` for `night`).
- **Verification:**
  - Unit test in `src/ui/state/themeStore.test.ts` verifying `<meta name="theme-color">` updates on bind and toggle.
  - Production build verification confirming `dist/manifest.webmanifest`, `dist/sw.js`, and all icon files are emitted with `/cube-tutor/` paths.
  - Automated Playwright PWA test (against `vite preview`) verifying manifest link & validity, icon responses, service worker registration, and offline reload on a hash route (`#/practice`).

## Left to the builder

- Exact rasterization tool/script used to generate the PNG icons from `public/favicon.svg`.
- Whether to use `vite-plugin-pwa`'s automatic `registerSW.js` injection (`injectRegister: 'auto'`) or explicit `virtual:pwa-register` in `src/main.tsx`.
- Exact structure of the Playwright preview test (separate config or test file) so `npm run test:e2e` stays fast and reliable.

## Calls made by me (not the owner)

- Cache `.woff`/`.woff2` fonts at runtime (`CacheFirst`) rather than precaching all ~5.6 MB of `@fontsource` subsets upfront.
- Set `maximumFileSizeToCacheInBytes` to 3 MB to accommodate the ~1.5 MB Three.js bundle with headroom.
- Maskable icon background uses Toy Box cream (`#fff4de`) to match the default manifest `background_color` and existing `apple-touch-icon.png`.
