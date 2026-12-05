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
`
