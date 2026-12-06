# Cube Tutor

A beautiful web app that teaches you to solve Rubik-style cubes — from first steps to advanced methods.
v1 teaches the 3x3 with the beginner (layer-by-layer) method: a learning path of short lessons with a live 3D cube, Try-it challenges, an algorithm library, and a Practice screen whose "Solve it" walks you through only the stages you have learned.

## Run it

Node 22 / npm 11.

```
npm install
npm run dev        # http://localhost:5173/cube-tutor/
npm test           # vitest (core + UI unit tests)
npm run test:e2e   # Playwright (chromium)
npm run test:pwa   # build + Playwright PWA / offline checks
npm run build      # production build to dist/
```

## Basics

- **Themes:** Toy Box and Night Session; toggle in the header. The choice is remembered in localStorage.
- **Installable PWA:** add Cube Tutor to your phone or desktop home screen and keep practicing offline after the first load; updates apply silently in the background.
- **Notation:** moves are faces `U D L R F B` (Up, Down, Left, Right, Front, Back). `'` is counter-clockwise (`R'`), `2` is a half turn (`R2`). You can type them, or drag the cube's faces. White is always on the bottom.
- Progress is saved in localStorage; the app still works if storage is unavailable.

## Languages

The app is available in English and Vietnamese. On first visit you pick a language; the header switch changes it later, and the choice is remembered in localStorage (`cube-tutor/locale/v1`). Vietnamese wording follows [the glossary](docs/superpowers/specs/vi-glossary.md).

## Docs

- Design: [docs/superpowers/specs/2026-12-05-cube-tutor-design.md](docs/superpowers/specs/2026-12-05-cube-tutor-design.md)
- Plan: [docs/superpowers/plans/2026-12-05-cube-tutor.md](docs/superpowers/plans/2026-12-05-cube-tutor.md)
- PWA design: [docs/superpowers/specs/2026-12-06-pwa-design.md](docs/superpowers/specs/2026-12-06-pwa-design.md)
