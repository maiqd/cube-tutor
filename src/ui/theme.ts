/**
 * Design tokens as CSS custom properties, plus shared base styles.
 * Screens only reference the variables (var(--ct-*)), so restyling means editing this file.
 */
export const theme = {
  colors: {
    bg: '#f7f7fa',
    surface: '#ffffff',
    text: '#1c1b22',
    muted: '#5f5b6b',
    border: '#d9d7e0',
    accent: '#2f5bea',
    accentText: '#ffffff',
    focus: '#f59e0b',
  },
  font: {
    sans: "system-ui, 'Segoe UI', Roboto, sans-serif",
  },
  space: { xs: '0.25rem', sm: '0.5rem', md: '1rem', lg: '1.5rem', xl: '2.5rem' },
  radius: '0.5rem',
} as const

export const themeCss = `
:root {
  --ct-bg: ${theme.colors.bg};
  --ct-surface: ${theme.colors.surface};
  --ct-text: ${theme.colors.text};
  --ct-muted: ${theme.colors.muted};
  --ct-border: ${theme.colors.border};
  --ct-accent: ${theme.colors.accent};
  --ct-accent-text: ${theme.colors.accentText};
  --ct-focus: ${theme.colors.focus};
  --ct-font: ${theme.font.sans};
  --ct-space-xs: ${theme.space.xs};
  --ct-space-sm: ${theme.space.sm};
  --ct-space-md: ${theme.space.md};
  --ct-space-lg: ${theme.space.lg};
  --ct-space-xl: ${theme.space.xl};
  --ct-radius: ${theme.radius};
}
.ct-app { min-height: 100svh; display: flex; flex-direction: column; background: var(--ct-bg); color: var(--ct-text); font-family: var(--ct-font); }
.ct-app a:focus-visible, .ct-app button:focus-visible, .ct-app input:focus-visible + label, .ct-app :focus-visible { outline: 3px solid var(--ct-focus); outline-offset: 2px; }
.ct-nav { display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); padding: var(--ct-space-sm) var(--ct-space-md); background: var(--ct-surface); border-bottom: 1px solid var(--ct-border); }
.ct-nav a { padding: var(--ct-space-sm) var(--ct-space-md); border-radius: var(--ct-radius); color: var(--ct-text); text-decoration: none; }
.ct-nav a[aria-current='page'] { background: var(--ct-accent); color: var(--ct-accent-text); }
.ct-main { flex: 1; width: 100%; max-width: 64rem; margin: 0 auto; padding: var(--ct-space-md); box-sizing: border-box; }
.ct-hero { height: min(50vh, 26rem); min-height: 14rem; }
.ct-home { display: flex; flex-direction: column; align-items: center; text-align: center; gap: var(--ct-space-md); }
.ct-cta { display: inline-block; padding: var(--ct-space-md) var(--ct-space-xl); border-radius: var(--ct-radius); background: var(--ct-accent); color: var(--ct-accent-text); font-weight: 600; text-decoration: none; }
.ct-picker { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); justify-content: center; }
.ct-picker legend { color: var(--ct-muted); margin-bottom: var(--ct-space-sm); padding: 0; }
.ct-picker label { display: inline-flex; align-items: center; gap: var(--ct-space-sm); padding: var(--ct-space-sm) var(--ct-space-md); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-picker input:disabled + span { color: var(--ct-muted); }
.ct-badge { font-size: 0.75rem; padding: 0 var(--ct-space-sm); border-radius: 999px; border: 1px solid var(--ct-border); color: var(--ct-muted); }
.ct-path { list-style: none; margin: var(--ct-space-md) 0 0; padding: 0; display: grid; gap: var(--ct-space-md); }
.ct-node { display: flex; flex-direction: column; gap: var(--ct-space-xs); padding: var(--ct-space-md); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); color: var(--ct-text); text-decoration: none; }
a.ct-node:hover { border-color: var(--ct-accent); }
.ct-node-in-progress { border-color: var(--ct-accent); border-width: 2px; }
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
.ct-lesson-scene { width: 100%; height: min(50vh, 24rem); min-height: 16rem; border: 1px solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); overflow: hidden; }
.ct-algorithm, .ct-tryit { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-algorithm p, .ct-tryit p { margin: 0; }
.ct-moves { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: var(--ct-space-xs); }
.ct-move { min-width: 2.5rem; text-align: center; padding: var(--ct-space-xs) var(--ct-space-sm); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); font-family: ui-monospace, monospace; font-size: 1.15rem; }
.ct-move[aria-current='step'] { background: var(--ct-accent); color: var(--ct-accent-text); border-color: var(--ct-accent); font-weight: 700; text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 4px; }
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
.ct-panel { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-field { display: flex; flex-direction: column; gap: var(--ct-space-xs); }
.ct-field label, .ct-speed { font-weight: 600; display: inline-flex; align-items: center; gap: var(--ct-space-sm); }
.ct-input, .ct-select { font: inherit; padding: var(--ct-space-sm); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); color: var(--ct-text); }
.ct-input { font-family: ui-monospace, monospace; font-size: 1.15rem; }
.ct-input[aria-invalid='true'] { border-color: var(--ct-focus); border-width: 2px; }
.ct-field-hint { color: var(--ct-muted); }
.ct-field-error { font-weight: 600; border-left: 4px solid var(--ct-focus); padding-left: var(--ct-space-sm); }
.ct-error, .ct-notice { display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-error { padding: var(--ct-space-md); border: 1px solid var(--ct-border); border-left: 4px solid var(--ct-focus); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-celebrate { padding: var(--ct-space-md); border: 2px solid var(--ct-accent); border-radius: var(--ct-radius); background: var(--ct-surface); font-weight: 600; font-size: 1.1rem; }
.ct-celebrate a { color: var(--ct-accent); }
.ct-playback { display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-playback-status { color: var(--ct-muted); }
.ct-steps { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--ct-space-md); }
.ct-step { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-step-active { border-color: var(--ct-accent); border-width: 2px; }
.ct-step-body { display: flex; flex-direction: column; gap: var(--ct-space-sm); }
.ct-note { line-height: 1.55; }
.ct-already { color: var(--ct-muted); font-style: italic; }
.ct-library { display: flex; flex-direction: column; gap: var(--ct-space-md); }
.ct-library h1, .ct-card h2 { margin: 0; }
.ct-cards { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); gap: var(--ct-space-md); }
.ct-card { display: flex; flex-direction: column; gap: var(--ct-space-sm); padding: var(--ct-space-md); border: 1px solid var(--ct-border); border-radius: var(--ct-radius); background: var(--ct-surface); }
.ct-card p { margin: 0; }
.ct-card-state { display: flex; flex-wrap: wrap; gap: var(--ct-space-sm); align-items: center; }
.ct-card-learned { border-color: var(--ct-accent); }
.ct-card-locked { color: var(--ct-muted); background: var(--ct-bg); border-style: dashed; }
.ct-card-locked .ct-move { opacity: 0.6; }
`
