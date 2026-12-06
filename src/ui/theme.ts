/**
 * Design tokens as CSS custom properties, plus shared base styles.
 * Two owner-approved themes (docs/mockups): Toy Box (A) and Night Session (B), selected by
 * `data-theme` on <html>. Screens only reference the variables (var(--ct-*)), so restyling
 * means editing this file.
 */
import type { ThemeName } from './state/themeStore'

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
  --ct-shadow: ${t.shadow};`

export const themeCss = `
:root, [data-theme='toybox'] {${vars(themes.toybox)}
}
[data-theme='night'] {${vars(themes.night)}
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
.ct-node { display: flex; flex-direction: column; gap: var(--ct-space-xs); padding: var(--ct-space-md); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); color: var(--ct-text); text-decoration: none; }
a.ct-node:hover { border-color: var(--ct-accent); }
.ct-node-in-progress { border-color: var(--ct-accent); border-width: calc(var(--ct-bw) + 1px); }
.ct-node-locked { color: var(--ct-muted); background: var(--ct-bg); border-style: dashed; cursor: not-allowed; }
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
.ct-lesson-scene { width: 100%; height: min(50vh, 24rem); min-height: 16rem; border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); overflow: hidden; }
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
[data-theme='toybox'] .ct-hero { border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); box-shadow: var(--ct-shadow); overflow: hidden; }
[data-theme='toybox'] .ct-nav a[aria-current='page'] { border: var(--ct-bw) solid var(--ct-border); }

/* Night Session: thin hairlines, uppercase condensed display type, LED current move. */
[data-theme='night'] h1, [data-theme='night'] h2, [data-theme='night'] h3, [data-theme='night'] .ct-node-title { text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; }
[data-theme='night'] .ct-move { font-variant-numeric: tabular-nums; }
[data-theme='night'] .ct-move[aria-current='step'] { box-shadow: 0 0 0 1px var(--ct-sun), 0 0 14px var(--ct-sun); }
[data-theme='night'] .ct-hero { border-radius: var(--ct-radius); box-shadow: 0 0 0 1px var(--ct-border), 0 0 60px color-mix(in srgb, var(--ct-accent) 12%, transparent); overflow: hidden; }
[data-theme='night'] .ct-status, [data-theme='night'] .ct-badge, [data-theme='night'] .ct-input { font-family: var(--ct-mono); }
[data-theme='night'] .ct-btn:disabled { border-color: var(--ct-border); }

/* Toy Box is a touch lighter on a phone: thinner outlines, smaller shadow. */
@media (max-width: 40rem) {
  [data-theme='toybox'] { --ct-bw: 2px; --ct-shadow: 3px 3px 0 var(--ct-border); }
  .ct-main { padding: var(--ct-space-sm); }
  .ct-header { padding: var(--ct-space-xs) var(--ct-space-sm); }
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
`
