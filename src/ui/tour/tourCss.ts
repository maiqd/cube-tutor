/** Walkthrough styles; interpolated into `themeCss` so they follow both themes' variables. */
export const tourCss = `
.ct-tour-backdrop { position: fixed; inset: 0; z-index: 1000; background: color-mix(in srgb, var(--ct-bg) 55%, rgb(0 0 0 / 0.55)); }
.ct-tour-backdrop-spot { background: transparent; }
.ct-tour-spot { position: fixed; border-radius: var(--ct-radius); box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.55), 0 0 0 3px var(--ct-accent); pointer-events: none; }
.ct-tour-card { position: fixed; width: min(340px, calc(100vw - 24px)); box-sizing: border-box; padding: var(--ct-space-lg); background: var(--ct-surface); color: var(--ct-text); border: var(--ct-bw) solid var(--ct-border); border-radius: var(--ct-radius); box-shadow: var(--ct-shadow); }
.ct-tour-card:focus { outline: none; }
.ct-tour-card:focus-visible { outline: 2px solid var(--ct-focus); outline-offset: 2px; }
.ct-tour-card-compact { width: min(280px, calc(100vw - 24px)); }
.ct-tour-card-compact .ct-tour-ill { display: none; }
.ct-tour-card-docked { left: 50%; bottom: 12px; transform: translateX(-50%); }
@media (min-width: 720px) { .ct-tour-card-docked { bottom: auto; top: 50%; transform: translate(-50%, -50%); } }
.ct-tour-card h2 { margin: 0 0 var(--ct-space-sm); font-family: var(--ct-font-display); font-size: 1.15rem; }
.ct-tour-card p { margin: 0 0 var(--ct-space-md); line-height: 1.45; }
.ct-tour-card .ct-tour-progress { font-size: 0.78rem; color: var(--ct-muted); margin-bottom: var(--ct-space-xs); }
.ct-tour-actions { display: flex; gap: var(--ct-space-sm); justify-content: flex-end; flex-wrap: wrap; }
.ct-tour-actions .ct-toggle:first-child { margin-right: auto; }
.ct-tour-ill { display: block; width: 100%; height: auto; margin-bottom: var(--ct-space-sm); background: var(--ct-tint); border-radius: var(--ct-radius); }
.ct-tour-cube { fill: var(--ct-accent); fill-opacity: 0.25; stroke: var(--ct-border); stroke-width: 2.5; stroke-linejoin: round; }
.ct-tour-cube-edge { fill: none; stroke: var(--ct-border); stroke-width: 2; stroke-linejoin: round; }
.ct-tour-pointer circle { fill: var(--ct-text); }
.ct-tour-trail { fill: none; stroke: var(--ct-text); stroke-width: 2.5; stroke-dasharray: 5 5; stroke-linecap: round; }
.ct-tour-key rect { fill: var(--ct-surface); stroke: var(--ct-border); stroke-width: 2.5; }
.ct-tour-key text { fill: var(--ct-text); font: 700 20px var(--ct-mono); }
@media (prefers-reduced-motion: no-preference) {
  .ct-tour-card { animation: ct-tour-in 0.18s ease-out; }
  .ct-tour-anim.ct-tour-ill-orbit .ct-tour-pointer { animation: ct-tour-orbit 2s ease-in-out infinite; }
  .ct-tour-anim.ct-tour-ill-twist .ct-tour-pointer { animation: ct-tour-twist 2s ease-in-out infinite; }
  .ct-tour-anim .ct-tour-key { animation: ct-tour-press 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
}
@keyframes ct-tour-in { from { opacity: 0; } }
@keyframes ct-tour-orbit { 0% { transform: translate(0, 0); } 100% { transform: translate(40px, 4px); } }
@keyframes ct-tour-twist { 0% { transform: translate(0, 0); } 100% { transform: translate(42px, 16px); } }
@keyframes ct-tour-press { 0%, 60%, 100% { transform: scale(1); } 30% { transform: scale(0.9); } }
`
