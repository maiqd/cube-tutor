/**
 * Design tokens as CSS custom properties, plus shared base styles.
 * Two owner-approved themes (docs/mockups): Toy Box (A) and Night Session (B), selected by
 * `data-theme` on <html>. Screens only reference the variables (var(--ct-*)), so restyling
 * means editing this file.
 */
import type { ThemeName } from './state/themeStore'
import { STICKER_COLORS } from './scene/cubeGeometry'

import { tourCss } from './tour/tourCss'

export interface ThemeTokens {
  bg: string
  surface: string
  text: string
  muted: string
  border: string
  borderWidth: string
  accent: string
  accentText: string
  focus: string
  /** Highlight for the current move ("sun" in Toy Box, the lit LED in Night Session). */
  sun: string
  onSun: string
  font: string
  display: string
  mono: string
  radius: string
  shadow: string
  /** Soft panel tint: the "you are here" row, the lesson scene floor. */
  tint: string
  /** Lesson scene panel and its floor. */
  scene: string
  floor: string
  /** 3D cube look (geometry/material only; sticker colours never change). */
  cube: { plastic: string; sticker: number; stickerRadius: number; bodyRadius: number }
}

const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

export const themes: Record<ThemeName, ThemeTokens> = {
  toybox: {
    bg: '#fff4de',
    surface: '#ffffff',
    text: '#1d1a2e',
    muted: '#5a5470',
    border: '#1d1a2e',
    borderWidth: '2.5px',
    accent: '#0b6e68',
    accentText: '#ffffff',
    focus: '#c2410c',
    sun: '#ffd84d',
    onSun: '#1d1a2e',
    font: "'Avenir Next', Avenir, 'Nunito Sans', 'Segoe UI', 'Helvetica Neue', sans-serif",
    display: "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Varela Round', 'Trebuchet MS', sans-serif",
    mono: MONO,
    radius: '1rem',
    shadow: '4px 4px 0 #1d1a2e',
    tint: '#e3f4f2',
    scene: '#fde9b8',
    floor: '#f6d98c',
    cube: { plastic: '#17151f', sticker: 0.78, stickerRadius: 0.17, bodyRadius: 0.11 },
  },
  night: {
    bg: '#0f1014',
    surface: '#1a1c23',
    text: '#f4f2ea',
    muted: '#a7aab8',
    border: '#353946',
    borderWidth: '1px',
    accent: '#c6f23a',
    accentText: '#0f1014',
    focus: '#6fe3f0',
    sun: '#c6f23a',
    onSun: '#0f1014',
    font: "'Avenir Next', Avenir, 'Segoe UI', 'Helvetica Neue', sans-serif",
    display: "'Avenir Next Condensed', 'DIN Condensed', 'Roboto Condensed', 'Arial Narrow', sans-serif",
    mono: "'SF Mono', ui-monospace, Menlo, Consolas, monospace",
    radius: '0.375rem',
    shadow: 'none',
    tint: '#23271a',
    scene: '#14161c',
    floor: '#14161c',
    cube: { plastic: '#0a0a0d', sticker: 0.84, stickerRadius: 0.08, bodyRadius: 0.06 },
  },
}

export const theme = {
  space: { xs: '0.25rem', sm: '0.5rem', md: '1rem', lg: '1.5rem', xl: '2.5rem' },
} as const

const vars = (t: ThemeTokens) => `
  color-scheme: ${t === themes.night ? 'dark' : 'light'};
  --ct-bg: ${t.bg};
  --ct-surface: ${t.surface};
  --ct-text: ${t.text};
  --ct-muted: ${t.muted};
  --ct-border: ${t.border};
  --ct-bw: ${t.borderWidth};
  --ct-accent: ${t.accent};
  --ct-accent-text: ${t.accentText};
  --ct-focus: ${t.focus};
  --ct-sun: ${t.sun};
  --ct-on-sun: ${t.onSun};
  --ct-font: ${t.font};
  --ct-font-display: ${t.display};
  --ct-mono: ${t.mono};
  --ct-radius: ${t.radius};
  --ct-shadow: ${t.shadow};
  --ct-tint: ${t.tint};
  --ct-scene: ${t.scene};
  --ct-floor: ${t.floor};
  --ct-st-y: ${STICKER_COLORS.Y};
  --ct-st-g: ${STICKER_COLORS.G};
  --ct-st-o: ${STICKER_COLORS.O};
  --ct-st-b: ${STICKER_COLORS.B};`

export const themeCss = `
:root, [data-theme='toybox'] {${vars(themes.toybox)}
}
[data-theme='night'] {${vars(themes.night)}
}
/* Vietnamese: the system display fonts above (e.g. Avenir Next Condensed) lack stacked diacritics such as ặ and ủ,
   so the browser swaps fonts mid-word. These bundled families cover Vietnamese; English keeps the stacks above. */
html[lang='vi'] {
  --ct-font: 'Be Vietnam Pro', ${themes.toybox.font};
  --ct-font-display: 'Baloo 2', ${themes.toybox.display};
}
html[lang='vi'][data-theme='night'] {
  --ct-font: 'Be Vietnam Pro', ${themes.night.font};
  --ct-font-display: 'Barlow Condensed', ${themes.night.display};
}
:root {
  --ct-space-xs: ${theme.space.xs};
  --ct-space-sm: ${theme.space.sm};
  --ct-space-md: ${theme.space.md};
  --ct-space-lg: ${theme.space.lg};
  --ct-space-xl: ${theme.space.xl};
}
html { background: var(--ct-bg); }
.ct-app { min-height: 100svh; display: flex; flex-direction: column; background: var(--ct-bg); color: var(--ct-text); font-family: var(--ct-font); }
.ct-app a:focus-visible, .ct-app button:focus-visible, .ct-app input:focus-visible + label, .ct-app :focus-visible { outline: 3px solid var(--ct-focus); outline-offset: 2px; }
.ct-main { flex: 1; width: 100%; max-width: 64rem; margin: 0 auto; padding: var(--ct-space-md); box-sizing: border-box; }
.ct-hero { height: min(50vh, 26rem); min-height: 14rem; }
.ct-home { display: flex; flex-direction: column; align-items: center; text-align: center; gap: var(--ct-space-md); }
.ct-cta { display: inline-block; padding: var(--ct-space-md) var(--ct-space-xl); border-radius: var(--ct-radius); background: var(--ct-accent); color: var(--ct-accent-text); font-weight: 600; text-decoration: none; }
.ct-picker { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); justify-content: center; }
.ct-picker legend { color: var(--ct-muted); margin-bottom: var(--ct-space-sm); padding: 0; }
.ct-picker label { display: inline-flex; align-items: center; gap: var(--ct-space-sm); padding: var(--ct-space-sm) var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-picker input:disabled + span { color: var(--ct-muted); }
.ct-badge { font-size: 0.75rem; padding: 0 var(--ct-space-sm); border-radius: 999px; border: var(--ct-bw) solid var(--ct-border); color: var(--ct-muted); }
.ct-path { list-style: none; margin: var(--ct-space-md) 0 0; padding: 0; display: grid; gap: var(--ct-space-md); }
.ct-node { display: flex; flex-direction: row; align-items: center; gap: var(--ct-space-md); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); color: var(--ct-text); text-decoration: none; }
a.ct-node:hover { border-color: var(--ct-accent); }
.ct-node-in-progress { border-color: var(--ct-accent); border-width: calc(var(--ct-bw) + 1px); }
.ct-node-locked { color: var(--ct-muted); background: var(--ct-bg); border-style: dashed; cursor: not-allowed; }
.ct-node-text { display: flex; flex-direction: column; gap: var(--ct-space-xs); flex: 1; min-width: 0; }
.ct-node-diagram { flex: none; width: 9.5rem; height: auto; }
.ct-diagram .ct-sticker { stroke: var(--ct-border); stroke-width: 0.5; }
.ct-diagram .ct-sticker-ghost { fill: var(--ct-border); opacity: 0.35; stroke: none; }
.ct-diagram .ct-sticker-highlight { stroke: var(--ct-text); stroke-width: 1.6; paint-order: stroke; }
.ct-diagram-letter { font: 700 8px var(--ct-font-display); fill: #111; paint-order: stroke; stroke: rgba(255, 255, 255, 0.75); stroke-width: 1.4px; }
.ct-node-locked .ct-node-diagram { opacity: 0.8; filter: grayscale(0.35); }
@media (max-width: 30rem) { .ct-node { flex-direction: column; align-items: flex-start; } .ct-node-diagram { width: 100%; max-width: 12rem; } }
.ct-node-title { font-weight: 600; font-size: 1.1rem; }
.ct-node-meta { display: flex; flex-wrap: wrap; gap: var(--ct-space-sm) var(--ct-space-md); justify-content: space-between; color: var(--ct-muted); font-size: 0.9rem; }
.ct-status { font-weight: 600; padding: 0 var(--ct-space-sm); border-radius: 999px; border: 1px solid currentColor; }
.ct-status-in-progress { color: var(--ct-accent); }
.ct-status-done { color: var(--ct-text); }
.ct-lesson { display: flex; flex-direction: column; gap: var(--ct-space-md); }
.ct-lesson h1, .ct-lesson h2, .ct-lesson h3 { margin: 0; }
.ct-lesson-goal, .ct-lesson-count { color: var(--ct-muted); margin: var(--ct-space-xs) 0 0; display: flex; gap: var(--ct-space-sm); align-items: center; }
.ct-lesson-body { display: flex; flex-direction: column; gap: var(--ct-space-sm); line-height: 1.55; }
.ct-notice { margin: 0; padding: var(--ct-space-sm) var(--ct-space-md); border: 1px dashed var(--ct-border); border-left: 4px solid var(--ct-focus); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-demo { display: flex; flex-direction: column; gap: var(--ct-space-md); }
.ct-lesson-stage { display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-lesson-scene { width: 100%; height: min(50vh, 24rem); min-height: 16rem; border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); overflow: hidden; }
.ct-front-toggle { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--ct-space-xs) var(--ct-space-sm); padding: var(--ct-space-xs) var(--ct-space-sm); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); font-size: 0.9rem; }
.ct-front-toggle-label { font-weight: 600; color: var(--ct-text); }
.ct-btn-sm { padding: 0.3rem 0.7rem; font-size: 0.85rem; }
.ct-case-bar { display: flex; flex-direction: column; gap: var(--ct-space-xs); padding: var(--ct-space-sm); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-case-heading, .ct-beats-heading { font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--ct-muted); }
.ct-case-pills { display: flex; flex-wrap: wrap; gap: var(--ct-space-xs); }
.ct-case-pill { font: inherit; font-size: 0.88rem; font-weight: 600; padding: 0.32rem 0.7rem; border: var(--ct-bw) solid var(--ct-border); border-radius: 999px; background: var(--ct-bg); color: var(--ct-text); cursor: pointer; }
.ct-case-pill-on { background: var(--ct-accent); color: var(--ct-accent-text); border-color: var(--ct-accent); }
.ct-case-note { margin: 0; font-size: 0.9rem; color: var(--ct-text); line-height: 1.45; }
.ct-guide-steps { display: flex; flex-direction: column; gap: var(--ct-space-xs); }
.ct-guide-step-list { margin: 0; padding-left: 1.25rem; display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-guide-step { line-height: 1.6; }
.ct-spotlight-chip { display: inline-flex; align-items: center; font: inherit; font-size: 0.92em; font-weight: 600; padding: 0.05rem 0.45rem; margin: 0 0.1rem; border: 1px solid var(--ct-accent); border-radius: 0.45rem; background: color-mix(in srgb, var(--ct-accent) 12%, var(--ct-surface)); color: var(--ct-accent); cursor: pointer; vertical-align: baseline; }
.ct-spotlight-chip-on { background: var(--ct-accent); color: var(--ct-accent-text); }
.ct-spotlight-status { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--ct-space-sm); font-size: 0.85rem; color: var(--ct-muted); padding: var(--ct-space-xs) var(--ct-space-sm); border-radius: var(--ct-radius); background: var(--ct-surface); border: 1px dashed var(--ct-border); }
.ct-link-btn { font: inherit; font-weight: 600; background: none; border: 0; padding: 0; color: var(--ct-accent); cursor: pointer; text-decoration: underline; }
.ct-beats { display: flex; flex-direction: column; gap: var(--ct-space-xs); }
.ct-beats-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--ct-space-xs); }
.ct-beats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: var(--ct-space-xs); }
.ct-beat-card { display: flex; flex-direction: column; gap: 0.15rem; text-align: left; font: inherit; padding: var(--ct-space-sm); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-bg); color: var(--ct-text); cursor: pointer; }
.ct-beat-card-on { border-color: var(--ct-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ct-accent) 30%, transparent); }
.ct-beat-moves { font-family: var(--ct-mono); font-weight: 700; font-size: 0.95rem; color: var(--ct-accent); }
.ct-beat-title { font-weight: 700; font-size: 0.9rem; }
.ct-beat-desc { font-size: 0.82rem; color: var(--ct-muted); line-height: 1.35; }
.ct-algorithm, .ct-tryit { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-algorithm p, .ct-tryit p { margin: 0; }
.ct-moves { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: var(--ct-space-xs); }
.ct-move { min-width: 2.5rem; text-align: center; padding: var(--ct-space-xs) var(--ct-space-sm); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); font-family: var(--ct-mono); font-size: 1.15rem; }
.ct-actions, .ct-lesson-nav { display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); }
.ct-lesson-nav { justify-content: space-between; }
.ct-btn { display: inline-block; font: inherit; font-weight: 600; padding: var(--ct-space-sm) var(--ct-space-lg); border-radius: var(--ct-radius); border: 1px solid var(--ct-accent); background: var(--ct-accent); color: var(--ct-accent-text); text-decoration: none; cursor: pointer; }
.ct-btn-secondary { background: var(--ct-surface); color: var(--ct-accent); }
.ct-btn:disabled { background: var(--ct-bg); border-color: var(--ct-border); color: var(--ct-muted); cursor: not-allowed; }
.ct-feedback { min-height: 1.5em; font-weight: 600; }
.ct-feedback-success { color: var(--ct-accent); }
.ct-practice, .ct-walkthrough { display: flex; flex-direction: column; gap: var(--ct-space-md); }
.ct-practice h1, .ct-practice h2, .ct-practice h3 { margin: 0; }
.ct-practice p { margin: 0; }
.ct-panel { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-field { display: flex; flex-direction: column; gap: var(--ct-space-xs); }
.ct-field label, .ct-speed { font-weight: 600; display: inline-flex; align-items: center; gap: var(--ct-space-sm); }
.ct-input, .ct-select { font: inherit; padding: var(--ct-space-sm); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); color: var(--ct-text); }
.ct-input { font-family: var(--ct-mono); font-size: 1.15rem; }
.ct-input[aria-invalid='true'] { border-color: var(--ct-focus); border-width: 2px; }
.ct-field-hint { color: var(--ct-muted); }
.ct-field-error { font-weight: 600; border-left: 4px solid var(--ct-focus); padding-left: var(--ct-space-sm); }
.ct-painter { display: flex; flex-direction: column; gap: var(--ct-space-md); }
.ct-painter-tabs { display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); align-items: center; }
.ct-painter-tab { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
.ct-painter-tab-active { font-weight: 700; padding: var(--ct-space-sm) var(--ct-space-md); border-bottom: 3px solid var(--ct-accent); }
.ct-painter-tabs button:disabled { opacity: 0.55; cursor: not-allowed; }
.ct-painter-palette { display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); }
.ct-swatch { display: inline-flex; align-items: center; gap: var(--ct-space-sm); font: inherit; min-height: 2.75rem; padding: var(--ct-space-xs) var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); color: var(--ct-text); cursor: pointer; }
.ct-swatch-on { border-color: var(--ct-accent); border-width: calc(var(--ct-bw) + 2px); font-weight: 700; }
.ct-swatch-chip { width: 1.25rem; height: 1.25rem; border-radius: 4px; border: 1px solid var(--ct-border); }
.ct-net { display: grid; grid-template-columns: repeat(12, 1fr); grid-template-rows: repeat(9, 1fr); gap: 2px; width: 100%; max-width: 30rem; aspect-ratio: 12 / 9; margin: 0 auto; }
.ct-net-face { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); gap: 2px; }
.ct-net-cell { padding: 0; border: 1px solid var(--ct-border); border-radius: 3px; cursor: pointer; min-width: 0; min-height: 0; }
.ct-net-cell:disabled { cursor: default; box-shadow: inset 0 0 0 2px var(--ct-text); }
.ct-net-cell-empty { background: repeating-linear-gradient(135deg, transparent 0 4px, color-mix(in srgb, var(--ct-text) 15%, transparent) 4px 8px); }
.ct-painter-counts { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: var(--ct-space-xs) var(--ct-space-md); color: var(--ct-muted); font-size: 0.9rem; }
.ct-scan { display: flex; flex-direction: column; gap: var(--ct-space-md); }
.ct-scan-stage { position: relative; width: 100%; max-width: 24rem; aspect-ratio: 1; margin: 0 auto; background: #111; overflow: hidden; }
.ct-scan-stage video { width: 100%; height: 100%; object-fit: cover; }
.ct-scan-guide { position: absolute; inset: 10%; border: 2px solid #fff; pointer-events: none; }
.ct-scan-grid { display: grid; grid-template-columns: repeat(3, 2.5rem); gap: 4px; }
.ct-scan-cell { width: 2.5rem; height: 2.5rem; border: 1px solid var(--ct-border); border-radius: 3px; }
.ct-scan-dots { display: flex; gap: var(--ct-space-xs); }
.ct-scan-dot { width: 0.6rem; height: 0.6rem; border-radius: 50%; background: var(--ct-border); }
.ct-scan-dot-on { background: var(--ct-accent); }
.ct-error, .ct-notice { display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-error { padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-left: 4px solid var(--ct-focus); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-celebrate { padding: var(--ct-space-md); border: 2px solid var(--ct-accent); border-radius: var(--ct-radius); background: var(--ct-surface); font-weight: 600; font-size: 1.1rem; }
.ct-celebrate a { color: var(--ct-accent); }
.ct-playback { display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-playback-status { color: var(--ct-muted); }
.ct-steps { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--ct-space-md); }
.ct-step { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-step-active { border-color: var(--ct-accent); border-width: calc(var(--ct-bw) + 1px); }
.ct-step-body { display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-note { line-height: 1.55; }
.ct-already { color: var(--ct-muted); font-style: italic; }
.ct-library { display: flex; flex-direction: column; gap: var(--ct-space-md); }
.ct-library h1, .ct-card h2 { margin: 0; }
.ct-cards { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); gap: var(--ct-space-md); }
.ct-card { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-card p { margin: 0; }
.ct-card-state { display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); align-items: center; }
.ct-card-learned { border-color: var(--ct-accent); }
.ct-card-locked { color: var(--ct-muted); background: var(--ct-bg); border-style: dashed; }
.ct-card-locked .ct-move { opacity: 0.6; }

.ct-header { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ct-space-sm) var(--ct-space-md); padding: var(--ct-space-sm) var(--ct-space-md); background: var(--ct-surface); border-bottom: var(--ct-bw) solid var(--ct-border); }
.ct-update { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ct-space-sm) var(--ct-space-md); padding: var(--ct-space-sm) var(--ct-space-md); background: var(--ct-surface); border-bottom: var(--ct-bw) solid var(--ct-border); }
.ct-update p { margin: 0; flex: 1 1 auto; }
.ct-nav { display: flex; flex-wrap: wrap; gap: var(--ct-space-xs); }
.ct-nav a { padding: var(--ct-space-sm) var(--ct-space-md); border-radius: var(--ct-radius); color: var(--ct-text); text-decoration: none; font-weight: 600; }
.ct-nav a:hover { text-decoration: underline; }
.ct-nav a[aria-current='page'] { background: var(--ct-accent); color: var(--ct-accent-text); text-decoration: underline; text-underline-offset: 4px; }
.ct-tools { display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); margin-left: auto; }
.ct-toggle { font: inherit; font-size: 0.9rem; font-weight: 600; padding: var(--ct-space-xs) var(--ct-space-md); min-height: 2.5rem; border-radius: 999px; border: var(--ct-bw) solid var(--ct-border); background: var(--ct-surface); color: var(--ct-text); cursor: pointer; }
.ct-toggle[aria-pressed='true'] { background: var(--ct-accent); border-color: var(--ct-accent); color: var(--ct-accent-text); }
.ct-skip { position: absolute; left: var(--ct-space-sm); top: -4rem; padding: var(--ct-space-sm) var(--ct-space-md); background: var(--ct-accent); color: var(--ct-accent-text); border-radius: var(--ct-radius); z-index: 10; }
.ct-skip:focus { top: var(--ct-space-sm); }
.ct-main:focus { outline: none; }
.ct-page { display: block; }
h1, h2, h3, .ct-node-title { font-family: var(--ct-font-display); }
.ct-app p, .ct-app li, .ct-app h1, .ct-app h2, .ct-app h3, .ct-app label, .ct-app legend { overflow-wrap: anywhere; }
.ct-cta, .ct-btn, .ct-node, .ct-card, .ct-panel, .ct-step, .ct-algorithm, .ct-tryit, .ct-lesson-scene, .ct-celebrate, .ct-error, .ct-notice { box-shadow: var(--ct-shadow); }
.ct-btn:disabled { box-shadow: none; }
.ct-btn, .ct-cta, .ct-node, .ct-toggle, .ct-picker label { min-height: 2.75rem; }
.ct-btn, .ct-cta { display: inline-flex; align-items: center; justify-content: center; text-align: center; }
.ct-input, .ct-select { max-width: 100%; min-height: 2.75rem; }
.ct-move { background: var(--ct-surface); color: var(--ct-text); }
.ct-move[aria-current='step'] { background: var(--ct-sun); color: var(--ct-on-sun); border-color: var(--ct-sun); font-weight: 700; text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 4px; }
.ct-hero-wrap { width: 100%; }
.ct-home h1 { font-size: clamp(2rem, 8vw, 3.25rem); }

/* Toy Box: chunky outlines, keycap moves, rounded display type. */
[data-theme='toybox'] h1, [data-theme='toybox'] h2, [data-theme='toybox'] h3, [data-theme='toybox'] .ct-node-title { font-weight: 800; }
[data-theme='toybox'] .ct-move { box-shadow: 0 3px 0 var(--ct-border); border-bottom-width: var(--ct-bw); }
[data-theme='toybox'] .ct-move[aria-current='step'] { transform: translateY(-3px); box-shadow: 0 6px 0 var(--ct-border); border-color: var(--ct-border); }
[data-theme='toybox'] .ct-nav a[aria-current='page'] { border: var(--ct-bw) solid var(--ct-border); }

/* Night Session: thin hairlines, uppercase condensed display type, LED current move. */
[data-theme='night'] h1, [data-theme='night'] h2, [data-theme='night'] h3, [data-theme='night'] .ct-node-title { text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; }
[data-theme='night'] .ct-move { font-variant-numeric: tabular-nums; }
[data-theme='night'] .ct-move[aria-current='step'] { box-shadow: 0 0 0 1px var(--ct-sun), 0 0 14px var(--ct-sun); }
[data-theme='night'] .ct-status, [data-theme='night'] .ct-badge, [data-theme='night'] .ct-input { font-family: var(--ct-mono); }
[data-theme='night'] .ct-btn:disabled { border-color: var(--ct-border); }

/* Toy Box is a touch lighter on a phone: thinner outlines, smaller shadow. */
@media (max-width: 40rem) {
  [data-theme='toybox'] { --ct-bw: 2px; --ct-shadow: 3px 3px 0 var(--ct-border); }
  .ct-main { padding: var(--ct-space-sm); }
  .ct-header { padding: var(--ct-space-xs) var(--ct-space-sm); }
  .ct-update { padding: var(--ct-space-xs) var(--ct-space-sm); }
  .ct-nav a { padding: var(--ct-space-sm); }
  .ct-actions .ct-btn, .ct-lesson-nav .ct-btn { flex: 1 1 auto; }
}

/* Motion: only when the user has not asked for less. */
@media (prefers-reduced-motion: no-preference) {
  .ct-btn, .ct-cta, .ct-toggle, .ct-node, .ct-move, .ct-nav a { transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease; }
  [data-theme='toybox'] .ct-btn:active, [data-theme='toybox'] .ct-cta:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ct-border); }
  [data-theme='toybox'] .ct-move[aria-current='step'] { transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
  [data-theme='night'] .ct-move { transition-duration: 0.08s; }
}
/* ===== Task 17b: layouts matched to the chosen mockups ===== */
.ct-icon { width: 1em; height: 1em; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.ct-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.cube-scene { position: relative; z-index: 1; width: 100%; height: 100%; min-height: 320px; touch-action: none; }
[data-theme='toybox'] .ct-app { background-image: radial-gradient(color-mix(in srgb, var(--ct-text) 9%, transparent) 1.2px, transparent 1.3px); background-size: 18px 18px; }
.ct-eyebrow { font-family: var(--ct-font-display); font-weight: 800; font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ct-muted); margin: 0; }
[data-theme='night'] .ct-eyebrow { font-family: var(--ct-mono); font-weight: 400; font-size: 0.72rem; letter-spacing: 0.12em; }
.ct-eyebrow-night, .ct-title-night { display: none; }
[data-theme='night'] .ct-eyebrow-night, [data-theme='night'] .ct-title-night { display: inline; }
[data-theme='night'] .ct-eyebrow-night { display: block; }
[data-theme='night'] .ct-title-toybox { display: none; }

/* Header */
.ct-brand { display: inline-flex; align-items: center; gap: var(--ct-space-sm); font-family: var(--ct-font-display); font-weight: 800; font-size: 1.1rem; color: inherit; text-decoration: none; border-radius: 6px; }
.ct-brand:hover { opacity: 0.85; }
.ct-brand:focus-visible { outline: 2px solid var(--ct-accent); outline-offset: 3px; }
.ct-brand-mark { display: grid; grid-template-columns: repeat(2, 0.5rem); gap: 2px; padding: 2px; background: var(--ct-border); border-radius: 4px; }
.ct-brand-mark i { width: 0.5rem; height: 0.5rem; border-radius: 1.5px; }
.ct-brand-mark i:nth-child(1) { background: var(--ct-st-y); }
.ct-brand-mark i:nth-child(2) { background: var(--ct-st-g); }
.ct-brand-mark i:nth-child(3) { background: var(--ct-st-o); }
.ct-brand-mark i:nth-child(4) { background: var(--ct-st-b); }
[data-theme='night'] .ct-brand { font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; font-size: 1rem; }
[data-theme='night'] .ct-brand-mark { display: block; width: 0.9rem; height: 0.9rem; padding: 0; background: var(--ct-accent); border-radius: 0; clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%); }
[data-theme='night'] .ct-brand-mark i { display: none; }
.ct-nav { margin-left: auto; }
.ct-tools { margin-left: 0; }
.ct-nav a { border-radius: 999px; }
.ct-nav a[aria-current='page'] { background: var(--ct-text); color: var(--ct-bg); text-decoration: none; }
[data-theme='night'] .ct-nav a { border-radius: 0; color: var(--ct-muted); padding: var(--ct-space-xs) var(--ct-space-sm); border-bottom: 2px solid transparent; font-size: 0.9rem; }
[data-theme='night'] .ct-nav a:hover { text-decoration: none; color: var(--ct-text); }
[data-theme='night'] .ct-nav a[aria-current='page'] { background: transparent; color: var(--ct-text); border-bottom-color: var(--ct-accent); }
.ct-toggle { display: inline-flex; align-items: center; gap: var(--ct-space-xs); }
[data-theme='night'] .ct-toggle { font-family: var(--ct-mono); font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; border-radius: var(--ct-radius); }
@media (max-width: 40rem) {
  .ct-tools { order: 2; margin-left: auto; }
  .ct-nav { order: 3; flex-basis: 100%; margin-left: 0; }
  .ct-nav a { flex: 1 1 auto; text-align: center; }
}

/* Buttons */
.ct-btn, .ct-cta { gap: var(--ct-space-sm); font-family: var(--ct-font-display); font-weight: 800; font-size: 1.05rem; border: var(--ct-bw) solid var(--ct-border); }
.ct-cta { background: var(--ct-accent); color: var(--ct-accent-text); padding: 0.75rem 1.4rem; text-decoration: none; flex-direction: column; gap: 0; line-height: 1.2; }
.ct-cta-sub { font-family: var(--ct-font); font-weight: 600; font-size: 0.8rem; }
.ct-btn { border-color: var(--ct-border); background: var(--ct-accent); color: var(--ct-accent-text); }
.ct-btn-secondary { background: var(--ct-surface); color: var(--ct-text); }
.ct-btn:disabled { border-color: var(--ct-border); }
[data-theme='night'] .ct-btn, [data-theme='night'] .ct-cta { border-color: var(--ct-accent); text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700; font-size: 0.95rem; }
[data-theme='night'] .ct-btn-secondary { background: transparent; border-color: var(--ct-border); }
[data-theme='night'] .ct-btn:disabled { border-color: var(--ct-border); }
[data-theme='night'] .ct-cta-sub { font-family: var(--ct-mono); font-size: 0.7rem; letter-spacing: 0.04em; text-transform: none; font-weight: 600; }
[data-theme='night'] .ct-btn:hover, [data-theme='night'] .ct-cta:hover { box-shadow: 0 0 0 4px color-mix(in srgb, var(--ct-accent) 18%, transparent), 0 0 24px color-mix(in srgb, var(--ct-accent) 25%, transparent); }
[data-theme='night'] .ct-btn-secondary:hover { box-shadow: none; border-color: var(--ct-text); }
.ct-badge { font-family: var(--ct-font-display); font-weight: 800; font-size: 0.7rem; letter-spacing: 0.05em; text-transform: uppercase; border: 2px solid currentColor; line-height: 1.4; }
[data-theme='night'] .ct-badge { font-family: var(--ct-mono); font-weight: 400; font-size: 0.62rem; letter-spacing: 0.1em; border: 1px solid var(--ct-border); border-radius: 3px; }

/* Chips (cube type, practice setup) */
.ct-picker label { position: relative; border-radius: 999px; font-weight: 700; cursor: pointer; padding: var(--ct-space-xs) var(--ct-space-md); gap: var(--ct-space-xs); }
.ct-picker input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: inherit; }
.ct-picker label:has(input:checked) { background: var(--ct-text); color: var(--ct-bg); }
.ct-picker label:has(input:focus-visible) { outline: 3px solid var(--ct-focus); outline-offset: 3px; }
.ct-picker label:has(input:disabled) { border-style: dashed; color: var(--ct-muted); background: transparent; cursor: not-allowed; box-shadow: none; }
.ct-picker .ct-icon { display: none; }
.ct-picker label:has(input:checked) .ct-icon { display: inline-block; }
.ct-picker legend { width: 100%; }
[data-theme='night'] .ct-picker label { border-radius: 0; font-family: var(--ct-font-display); letter-spacing: 0.04em; }

/* Home */
.ct-home { display: grid; align-items: stretch; grid-template-columns: minmax(0, 1fr); gap: var(--ct-space-lg); text-align: center; }
.ct-hero-wrap { position: relative; }
.ct-hero { position: relative; height: min(46vh, 26rem); min-height: 20rem; width: 100%; }
.ct-home-copy { display: grid; justify-items: center; gap: var(--ct-space-md); }
.ct-home-copy > * { margin: 0; }
.ct-home h1 { font-size: clamp(2.4rem, 10vw, 3.6rem); font-weight: 900; line-height: 1; letter-spacing: -0.02em; }
.ct-mark { display: inline-block; background: var(--ct-text); color: var(--ct-sun); padding: 0 0.3rem; border-radius: 0.5rem; transform: rotate(-3deg); }
.ct-tagline { font-size: 1.1rem; max-width: 26rem; }
.ct-cta-row { display: flex; flex-wrap: wrap; gap: var(--ct-space-md); justify-content: center; }
.ct-home .ct-picker { justify-content: center; }
.ct-home .ct-picker legend { text-align: center; }
[data-theme='toybox'] .ct-hero::before { content: ''; position: absolute; left: 50%; top: 50%; height: 80%; aspect-ratio: 1; transform: translate(-50%, -50%); background: var(--ct-sun); border: var(--ct-bw) solid var(--ct-border); border-radius: 50%; }
[data-theme='toybox'] .ct-hero::after { content: ''; position: absolute; left: 24%; right: 24%; bottom: 3%; height: 7%; background: color-mix(in srgb, var(--ct-text) 18%, transparent); border-radius: 50%; filter: blur(2px); }
.ct-card { box-shadow: var(--ct-shadow); }
.ct-path-card { text-align: left; gap: var(--ct-space-md); }
.ct-path-head { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: var(--ct-space-xs) var(--ct-space-md); }
.ct-path-head h2 { margin: 0; font-weight: 900; font-size: 1.35rem; }
.ct-path-head p { margin: 0; color: var(--ct-muted); font-weight: 600; }
.ct-meter { appearance: none; -webkit-appearance: none; width: 100%; height: 0.85rem; border: var(--ct-bw) solid var(--ct-border); border-radius: 999px; background: var(--ct-bg); overflow: hidden; }
.ct-meter::-webkit-progress-bar { background: transparent; }
.ct-meter::-webkit-progress-value { background: repeating-linear-gradient(-45deg, var(--ct-accent) 0 8px, color-mix(in srgb, var(--ct-accent) 85%, white) 8px 16px); }
.ct-meter::-moz-progress-bar { background: repeating-linear-gradient(-45deg, var(--ct-accent) 0 8px, color-mix(in srgb, var(--ct-accent) 85%, white) 8px 16px); }
.ct-board { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6rem; }
.ct-tile { display: flex; align-items: center; gap: var(--ct-space-md); padding: 0.55rem 0.75rem; min-height: 2.75rem; border: var(--ct-bw) solid var(--ct-border); border-radius: 0.85rem; background: var(--ct-surface); color: var(--ct-text); text-decoration: none; position: relative; }
.ct-tile-num { flex: none; display: grid; place-items: center; width: 2.2rem; height: 2.2rem; border-radius: 0.6rem; border: var(--ct-bw) solid var(--ct-border); font-family: var(--ct-font-display); font-weight: 900; }
.ct-tile-name { font-weight: 700; flex: 1; min-width: 0; }
.ct-tile-state { display: inline-flex; align-items: center; gap: var(--ct-space-xs); font-size: 0.8rem; font-weight: 700; color: var(--ct-muted); white-space: nowrap; }
.ct-tile-done .ct-tile-num { background: var(--ct-text); color: var(--ct-sun); }
.ct-tile-done .ct-tile-state { color: var(--ct-text); }
.ct-tile-in-progress { background: var(--ct-tint); box-shadow: var(--ct-shadow); }
.ct-tile-in-progress .ct-tile-num { background: var(--ct-accent); color: var(--ct-accent-text); }
.ct-tile-in-progress .ct-tile-state { color: var(--ct-accent); }
.ct-tile-locked { border-style: dashed; background: transparent; color: var(--ct-muted); }
.ct-tile-locked .ct-tile-num { border-style: dashed; }
a.ct-tile:hover .ct-tile-name { text-decoration: underline; }

/* Lesson */
.ct-trail { display: flex; align-items: center; gap: var(--ct-space-sm); }
.ct-trail ol { list-style: none; margin: 0; padding: 0; display: flex; gap: 0.3rem; flex: 1; min-width: 0; }
.ct-trail li { flex: 1; height: 1.6rem; display: grid; place-items: center; border: var(--ct-bw) solid var(--ct-border); border-radius: 0.5rem; font-size: 0.75rem; font-weight: 700; min-width: 0; }
.ct-trail-done { background: var(--ct-text); color: var(--ct-sun); }
.ct-trail li.ct-trail-now { background: var(--ct-accent); color: var(--ct-accent-text); flex: 2.2; font-family: var(--ct-font-display); font-weight: 800; }
.ct-trail-locked { border-style: dashed !important; color: var(--ct-muted); }
.ct-trail-count { font-family: var(--ct-font-display); font-weight: 800; font-size: 0.85rem; white-space: nowrap; }
.ct-lesson-head { display: grid; gap: var(--ct-space-xs); }
.ct-lesson-head h1 { font-size: clamp(2rem, 8vw, 2.6rem); font-weight: 900; line-height: 1.05; }
.ct-lesson-head .ct-lesson-goal { color: var(--ct-text); font-weight: 600; align-items: flex-start; margin: 0; }
.ct-goal-tag { flex: none; font-family: var(--ct-font-display); font-weight: 800; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; background: var(--ct-sun); color: var(--ct-on-sun); border: 2px solid var(--ct-border); border-radius: 0.4rem; padding: 0.05rem 0.4rem; margin-top: 0.15rem; }
.ct-lesson-body { display: block; }
.ct-demo { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ct-space-md); }
.ct-lesson-copy { display: flex; flex-direction: column; gap: var(--ct-space-sm); line-height: 1.55; }
.ct-lesson-copy h2 { font-weight: 900; font-size: 1.3rem; display: flex; flex-wrap: wrap; align-items: center; gap: var(--ct-space-sm); }
.ct-lesson-copy p { margin: 0; max-width: 38rem; font-size: 1.02rem; }
.ct-lesson-scene { position: relative; background: var(--ct-scene); height: min(50vh, 24rem); min-height: 20rem; }
.ct-reset { margin-top: var(--ct-space-lg, 1.5rem); display: flex; }
.ct-reset-confirm { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: var(--ct-bw) dashed var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-reset-confirm p { margin: 0; }
.ct-figure { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: var(--ct-space-md); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-figure-diagram { flex: none; width: min(100%, 16rem); height: auto; }
.ct-figure figcaption { flex: 1 1 14rem; max-width: 34rem; line-height: 1.5; }
.ct-visual-guide { display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-visual-guide-heading { margin: 0; font-family: var(--ct-font-display); font-size: 1.05rem; }
.ct-visual-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11.5rem), 1fr)); gap: var(--ct-space-md); }
.ct-visual-card { margin: 0; display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-visual-card:only-child { max-width: 24rem; }
.ct-visual-card-goal { border-color: var(--ct-accent); }
.ct-visual-card-head { display: flex; flex-direction: column; gap: 0.25rem; }
.ct-visual-card-head h4 { margin: 0; font-family: var(--ct-font-display); font-size: 1rem; line-height: 1.25; }
.ct-visual-tag { align-self: flex-start; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; padding: 0.15rem 0.5rem; border-radius: 999px; background: var(--ct-bg); color: var(--ct-muted); border: 1px solid var(--ct-border); }
.ct-visual-tag-goal { background: var(--ct-accent); color: var(--ct-accent-text); border-color: var(--ct-accent); }
.ct-visual-card-diagram { width: 100%; max-width: 14rem; height: auto; align-self: center; }
.ct-visual-card figcaption { font-size: 0.92rem; line-height: 1.45; color: var(--ct-text); }
.ct-hint-disclosure { border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); padding: var(--ct-space-sm) var(--ct-space-md); }
.ct-hint-disclosure summary { cursor: pointer; font-family: var(--ct-font-display); font-weight: 700; list-style: none; display: flex; align-items: center; justify-content: space-between; gap: var(--ct-space-sm); padding: 0.25rem 0; }
.ct-hint-disclosure summary::-webkit-details-marker { display: none; }
.ct-hint-disclosure summary::after { content: '▸'; font-size: 0.9rem; color: var(--ct-muted); transition: transform 0.15s ease; }
.ct-hint-disclosure[open] summary::after { transform: rotate(90deg); }
.ct-hint-disclosure[open] summary { margin-bottom: var(--ct-space-sm); }
.ct-playground { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-playground h3 { margin: 0; }
.ct-palette { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: var(--ct-space-sm); }
.ct-palette-row { display: flex; gap: var(--ct-space-xs); }
button.ct-move-btn { cursor: pointer; color: var(--ct-text); flex: 1; }
button.ct-move-btn:hover { border-color: var(--ct-accent); }
button.ct-move-btn:focus-visible { outline: 2px solid var(--ct-accent); outline-offset: 2px; }
[data-theme='toybox'] .ct-lesson-scene::before { content: ''; position: absolute; inset: auto -10% -45% -10%; height: 70%; background: var(--ct-floor); border-top: var(--ct-bw) solid var(--ct-border); border-radius: 50%; }
[data-theme='night'] .ct-lesson-scene { background: radial-gradient(ellipse 70% 80% at 50% 10%, color-mix(in srgb, var(--ct-text) 10%, transparent), transparent 70%), var(--ct-scene); }
.ct-caption { position: absolute; z-index: 2; margin: 0; left: 0.75rem; right: 0.75rem; bottom: 0.75rem; display: flex; align-items: center; gap: 0.6rem; background: var(--ct-surface); border: var(--ct-bw) solid var(--ct-border); border-radius: 0.75rem; padding: 0.4rem 0.6rem; font-weight: 600; font-size: 0.92rem; }
.ct-caption b { font-family: var(--ct-font-display); font-size: 1.3rem; background: var(--ct-accent); color: var(--ct-accent-text); border-radius: 0.45rem; padding: 0 0.45rem; }
.ct-caption-short { display: none; }
[data-theme='night'] .ct-caption { right: auto; bottom: auto; top: 0.75rem; left: 1rem; background: transparent; border: 0; padding: 0; display: grid; gap: 0.1rem; font-family: var(--ct-mono); }
[data-theme='night'] .ct-caption b { background: transparent; color: var(--ct-accent); font-family: var(--ct-mono); font-size: 2.4rem; line-height: 1; padding: 0; }
[data-theme='night'] .ct-caption-long { display: none; }
[data-theme='night'] .ct-caption-short { display: inline; font-size: 0.72rem; font-weight: 400; color: var(--ct-muted); letter-spacing: 0.08em; text-transform: uppercase; }
.ct-alg-head { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: var(--ct-space-sm); }
.ct-alg-head h3 { font-weight: 900; font-size: 1.2rem; }
.ct-alg-head span { color: var(--ct-muted); font-weight: 700; font-size: 0.9rem; }
.ct-algorithm .ct-moves { padding-top: 1.2rem; gap: 0.45rem; }
[data-theme='toybox'] .ct-move { font-family: var(--ct-font-display); font-weight: 800; font-size: 1.3rem; border-radius: 0.65rem; position: relative; }
.ct-move { position: relative; }
.ct-move.ct-move-past { background: var(--ct-bg); color: var(--ct-muted); }
[data-theme='toybox'] .ct-move.ct-move-past { box-shadow: none; transform: translateY(3px); }
[data-theme='toybox'] .ct-move.ct-move-past::after { content: ''; position: absolute; left: 22%; right: 22%; top: 52%; border-top: 2px solid currentColor; opacity: 0.55; }
.ct-move[aria-current='step'] { background: var(--ct-accent); color: var(--ct-accent-text); border-color: var(--ct-accent); }
[data-theme='toybox'] .ct-move[aria-current='step'] { border-color: var(--ct-border); }
.ct-algorithm .ct-move[aria-current='step']::before { content: 'NOW'; white-space: nowrap; position: absolute; left: 50%; top: -1.25rem; transform: translateX(-50%); font-family: var(--ct-font-display); font-size: 0.6rem; letter-spacing: 0.1em; font-weight: 900; color: var(--ct-text); }
[data-theme='night'] .ct-algorithm .ct-move[aria-current='step']::before { font-family: var(--ct-mono); font-weight: 600; color: var(--ct-accent); }
[data-theme='night'] .ct-algorithm .ct-moves { gap: 4px; }
[data-theme='night'] .ct-move { background: var(--ct-bg); border-radius: 3px; font-weight: 600; font-size: 1.25rem; padding: 0.45rem 0.4rem 0.6rem; }
[data-theme='night'] .ct-move.ct-move-past::before { content: ''; position: absolute; top: 4px; right: 4px; width: 5px; height: 5px; border-radius: 50%; background: var(--ct-muted); }
[data-theme='night'] .ct-move[aria-current='step'] { background: var(--ct-accent); box-shadow: 0 0 18px color-mix(in srgb, var(--ct-accent) 35%, transparent); }
[data-theme='night'] .ct-lesson-head h1 { font-weight: 700; font-size: clamp(2.4rem, 11vw, 3.2rem); line-height: 0.95; }
[data-theme='night'] .ct-goal-tag { background: transparent; border: 0; color: var(--ct-accent); font-family: var(--ct-mono); font-weight: 400; padding: 0; border-radius: 0; margin-top: 0.2rem; font-size: 0.72rem; letter-spacing: 0.12em; }
[data-theme='night'] .ct-trail ol { gap: 3px; }
[data-theme='night'] .ct-trail li { height: 0.5rem; border: 0; border-radius: 1px; background: color-mix(in srgb, var(--ct-muted) 35%, transparent); font-size: 0; }
[data-theme='night'] .ct-trail li > * { display: none; }
[data-theme='night'] .ct-trail li.ct-trail-done { background: var(--ct-muted); }
[data-theme='night'] .ct-trail li.ct-trail-now { background: var(--ct-accent); flex: 2.5; height: 0.75rem; }
[data-theme='night'] .ct-trail li.ct-trail-locked { background: transparent; border: 1px dashed var(--ct-muted) !important; }
[data-theme='night'] .ct-trail-count { font-family: var(--ct-mono); font-size: 0.75rem; font-weight: 400; color: var(--ct-muted); }
[data-theme='night'] .ct-lesson-nav { border-top: 1px solid var(--ct-border); padding-top: var(--ct-space-md); }

/* Night Home */
[data-theme='night'] .ct-home { text-align: left; gap: 0; }
[data-theme='night'] .ct-home-copy { justify-items: start; padding: var(--ct-space-md) 0 var(--ct-space-lg); }
[data-theme='night'] .ct-home h1 { font-weight: 700; text-transform: uppercase; font-size: clamp(3rem, 15vw, 5rem); line-height: 0.88; letter-spacing: 0.01em; }
[data-theme='night'] .ct-mark { display: block; background: transparent; color: var(--ct-accent); padding: 0; transform: none; }
[data-theme='night'] .ct-tagline { color: var(--ct-muted); max-width: 28rem; }
[data-theme='night'] .ct-cta-row { justify-content: flex-start; }
[data-theme='night'] .ct-home .ct-picker { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0; border: 1px solid var(--ct-border); border-radius: var(--ct-radius); overflow: hidden; width: 100%; padding: 0; }
[data-theme='night'] .ct-home .ct-picker legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
[data-theme='night'] .ct-home .ct-picker label { flex-direction: column; justify-content: center; gap: 0.15rem; border: 0; border-left: 1px solid var(--ct-border); border-radius: 0; background: transparent; padding: 0.6rem 0.25rem; box-shadow: none; text-align: center; font-size: 1.05rem; min-width: 0; }
[data-theme='night'] .ct-home .ct-picker label:first-of-type { border-left: 0; }
[data-theme='night'] .ct-home .ct-picker label:has(input:checked) { background: var(--ct-text); color: var(--ct-bg); }
[data-theme='night'] .ct-home .ct-picker label:has(input:disabled) { background: repeating-linear-gradient(135deg, transparent 0 6px, color-mix(in srgb, var(--ct-text) 4%, transparent) 6px 12px); }
[data-theme='night'] .ct-home .ct-picker .ct-icon { display: none; }
[data-theme='night'] .ct-home .ct-picker label:has(input:checked) .ct-badge { color: var(--ct-bg); border-color: var(--ct-bg); }
[data-theme='night'] .ct-hero-wrap { background: radial-gradient(ellipse 60% 70% at 50% 0%, color-mix(in srgb, var(--ct-text) 13%, transparent), transparent 70%); }
[data-theme='night'] .ct-hero-wrap::after { content: ''; position: absolute; left: 25%; right: 25%; bottom: 1.25rem; height: 1.4rem; background: radial-gradient(ellipse at center, color-mix(in srgb, var(--ct-accent) 28%, transparent), transparent 70%); pointer-events: none; }
[data-theme='night'] .ct-path-card { border: 0; border-top: 1px solid var(--ct-border); border-radius: 0; box-shadow: none; background: transparent; padding: var(--ct-space-lg) 0 var(--ct-space-md); }
[data-theme='night'] .ct-path-head h2 { font-size: 1.2rem; }
[data-theme='night'] .ct-path-head p { font-family: var(--ct-mono); color: var(--ct-accent); font-size: 0.85rem; font-weight: 400; }
[data-theme='night'] .ct-meter { height: 2px; border: 0; border-radius: 0; background: var(--ct-border); }
[data-theme='night'] .ct-meter::-webkit-progress-value { background: var(--ct-accent); }
[data-theme='night'] .ct-meter::-moz-progress-bar { background: var(--ct-accent); }
[data-theme='night'] .ct-board { gap: 1px; background: var(--ct-border); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); overflow: hidden; }
[data-theme='night'] .ct-tile { border: 0; border-radius: 0; padding: 0.55rem 0.75rem; gap: 0.6rem; }
[data-theme='night'] .ct-tile-num { border: 0; width: 1.6rem; height: auto; font-family: var(--ct-mono); font-weight: 400; font-size: 0.8rem; color: var(--ct-muted); background: transparent; }
[data-theme='night'] .ct-tile-name { font-weight: 600; }
[data-theme='night'] .ct-tile-state { font-family: var(--ct-mono); font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 400; }
[data-theme='night'] .ct-tile-done .ct-tile-num { background: transparent; color: var(--ct-muted); }
[data-theme='night'] .ct-tile-done::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--ct-muted); }
[data-theme='night'] .ct-tile-in-progress { box-shadow: none; }
[data-theme='night'] .ct-tile-in-progress .ct-tile-num { background: transparent; color: var(--ct-accent); }
[data-theme='night'] .ct-tile-locked { background: var(--ct-bg); border: 0; }

/* Path, Library, Practice: same language, no logic changes */
.ct-node { border-radius: 0.85rem; }
.ct-node-in-progress { background: var(--ct-tint); }
.ct-node-locked { background: transparent; }
.ct-status { text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.05em; line-height: 1.6; }
[data-theme='night'] .ct-node { border-radius: var(--ct-radius); }
[data-theme='night'] .ct-node-in-progress { border-color: var(--ct-accent); }
[data-theme='night'] .ct-node-locked { background: var(--ct-bg); }
[data-theme='night'] .ct-card, [data-theme='night'] .ct-panel, [data-theme='night'] .ct-step, [data-theme='night'] .ct-algorithm, [data-theme='night'] .ct-tryit { box-shadow: none; }
.ct-library h1, .ct-practice h1, .ct-path-page h1 { font-weight: 900; }

/* Slice-move hint (middle layer / M E S) */
.ct-hint-region { position: absolute; z-index: 3; top: var(--ct-space-sm); left: var(--ct-space-sm); right: var(--ct-space-sm); pointer-events: none; }
.ct-hint { pointer-events: auto; display: flex; align-items: center; gap: var(--ct-space-sm); padding: var(--ct-space-sm) var(--ct-space-md); background: var(--ct-surface); color: var(--ct-text); border: var(--ct-bw) solid var(--ct-border); border-left: 4px solid var(--ct-focus); border-radius: var(--ct-radius); box-shadow: var(--ct-shadow); font-size: 0.9rem; }
.ct-hint p { margin: 0; flex: 1; }
.ct-hint-close { font: inherit; font-weight: 700; min-height: 2.75rem; padding: var(--ct-space-xs) var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: 999px; background: var(--ct-surface); color: var(--ct-text); cursor: pointer; }
[data-theme='night'] .ct-hint-region { top: auto; bottom: var(--ct-space-sm); }
[data-theme='toybox'] .ct-lesson-scene .ct-hint-region { top: var(--ct-space-sm); bottom: auto; }

@media (min-width: 48rem) {
  [data-theme='toybox'] .ct-home { grid-template-columns: 1.1fr 1fr; grid-template-rows: auto 1fr; align-items: start; gap: var(--ct-space-xl); }
  [data-theme='toybox'] .ct-hero-wrap { grid-column: 1; grid-row: 1; }
  [data-theme='toybox'] .ct-home-copy { grid-column: 1; grid-row: 2; }
  [data-theme='toybox'] .ct-path-card { grid-column: 2; grid-row: 1 / span 2; }
  [data-theme='night'] .ct-home { grid-template-columns: 1fr 1.05fr; grid-template-rows: auto 1fr; align-items: start; }
  [data-theme='night'] .ct-hero-wrap { grid-column: 1; grid-row: 1 / span 2; align-self: stretch; display: grid; place-items: center; min-height: 30rem; border-right: 1px solid var(--ct-border); }
  [data-theme='night'] .ct-hero { height: 26rem; }
  [data-theme='night'] .ct-home-copy { grid-column: 2; grid-row: 1; padding: var(--ct-space-xl) var(--ct-space-lg) var(--ct-space-lg); }
  [data-theme='night'] .ct-path-card { grid-column: 2; grid-row: 2; padding: var(--ct-space-lg); }
  .ct-home h1 { font-size: clamp(3rem, 6vw, 3.6rem); }
  [data-theme='night'] .ct-home h1 { font-size: 5rem; }
  .ct-demo { grid-template-columns: 1fr 1fr; gap: var(--ct-space-lg) var(--ct-space-xl); align-items: start; }
  .ct-demo > .ct-lesson-scene, .ct-demo > .ct-lesson-stage { grid-column: 1; grid-row: 1 / span 6; position: sticky; top: var(--ct-space-md); }
  .ct-demo > :not(.ct-lesson-scene):not(.ct-lesson-stage) { grid-column: 2; }
  .ct-lesson-head h1 { font-size: 2.6rem; }
  [data-theme='night'] .ct-lesson-head h1 { font-size: 3.2rem; }
}
@media (max-width: 40rem) {
  .ct-trail li { height: 1.4rem; }
  .ct-tile-state { font-size: 0.75rem; }
  [data-theme='night'] .ct-home-copy { padding-inline: 0; }
  /* Keep the cube pinned in view while the learner scrolls to buttons below it. */
  .ct-lesson-stage { display: contents; }
  .ct-lesson-scene { position: sticky; top: var(--ct-space-sm); z-index: 5; height: 38vh; min-height: 13rem; max-height: 18rem; display: flex; flex-direction: column; }
  .ct-lesson-scene .cube-scene { flex: 1 1 0; min-height: 0; height: auto; }
  /* Caption sits below the cube instead of covering it. */
  [data-theme='toybox'] .ct-lesson-scene .ct-caption { position: static; flex: none; margin: 0 0.5rem 0.5rem; }
}
@media (prefers-reduced-motion: no-preference) {
  .ct-hint { animation: ct-hint-in 0.2s ease-out; }
  [data-theme='toybox'] .ct-tile-in-progress .ct-tile-num { animation: ct-pulse 1.8s ease-in-out infinite; }
  [data-theme='night'] .ct-move[aria-current='step'] { animation: ct-blink 1s steps(2, start) infinite; }
}
@keyframes ct-hint-in { from { opacity: 0; transform: translateY(-4px); } }
@keyframes ct-pulse { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ct-accent) 45%, transparent); } 50% { box-shadow: 0 0 0 8px transparent; } }
@keyframes ct-blink { 50% { opacity: 0.85; } }
${tourCss}
`
