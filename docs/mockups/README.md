# Visual direction mockups (Task 17, Step 1)

Three directions for the owner to react to before the look is locked in. Each file is a single self-contained HTML page with no network requests. Open it straight from disk (`file://`). Each page shows the **Home** and **Lesson** screens, and the **Wide / Phone 375** toggle at the top switches between a desktop layout and side-by-side phone frames. The layouts use container queries, so the phone frames render the real 375px layout. The cube is CSS 3D and uses the app's real sticker colours (`src/ui/scene/cubeGeometry.ts`): U yellow, D white, F green, B blue, R orange, L red. On the Lesson screen it is part-way through the `U` move of Sune.

PNG previews (`*-desktop.png`, `*-phone.png`) sit next to each file. They are captured at half scale with reduced motion on.

All three share these choices:

- The current move has a non-colour cue: an underline, a "NOW" label, a caret or a hand-drawn circle.
- Locked and done stages always carry an icon and a word ("Done", "Locked", "You're here"). Locked stages also use dashed or italic styling, so colour is never the only signal.
- Focus is shown with a visible outline.
- Every animation sits inside `@media (prefers-reduced-motion: no-preference)`. With reduced motion there are 0 running animations and the cube is held at a static mid-twist.
- No horizontal overflow at 375px.
- No console errors.
- Text contrast is at least 4.5:1 for every text/background pair. The measured ratios are listed below.

## A · Toy Box — `direction-a-toybox.html`

A chunky sticker-book feel. Cream dotted paper, thick ink outlines, hard offset shadows, rounded display type and a yellow "sun" disc behind the cube. The stage map is a board-game track of numbered tiles. Move tokens look like keycaps: past moves sink and get struck through, and the current move lifts with a "NOW" tag. The motion is springy, with overshoot easing on the twist.

- **Strengths:** the warmest and most "playful"; most obviously fun for a beginner; buttons look pressable; very legible.
- **Risks:** the heavy outlines take more space on a phone; this direction sits closest to "childish" and needs restraint; the chunky look may age faster.

## B · Night Session — `direction-b-night-session.html`

A speedcubing-stage look: near-black, a spotlit cube, condensed uppercase display type, monospace numerals and one lime accent. The stage map is a list of "splits", like a timer's lap list, with a progress hairline. The current move is a lit LED cell with a blinking caret, and the turning layer's stickers get a lime outline. The motion is crisp and fast, with no bounce.

- **Strengths:** the stickers pop hardest on a dark background, so the cube reads as the hero most strongly; it feels "cool" and aspirational, which suits teens and adults; the dense layout works well on a phone.
- **Risks:** it is the least warm, and a beginner may find it intimidating; long lesson text in a dark theme is a little more tiring to read; the lime accent is a strong brand choice.

## C · Field Notes — `direction-c-field-notes.html`

A calm study notebook: graph paper, serif type (Iowan / Palatino), a "Fig. 6.1" specimen plate for the cube, and handwritten margin notes in rust ink. The stage map is a table of contents with chapter numerals, dotted leaders and the words done / reading / locked. The current move is circled in ink with a "↑ now" note. The motion is slow and gentle, with an ink-fade reveal.

- **Strengths:** the best for reading lesson copy; it feels grown-up and "learning-first", which matches the anti-goal that polish must never obscure learning clarity; it is the most distinctive.
- **Risks:** it is less energetic, and the playfulness lives only in the margin notes; the serif-heavy look may read as "homework" to younger learners; the hand font depends on the system (Bradley Hand / Segoe Print).

## Recommendation

**A (Toy Box)**, toned down a little: thinner 2px outlines on phone, and keep the sun disc. It best meets the spec's "playful but not childish" goal. Its board-game path makes progression feel like a game, which serves the spec's goal that visible progression is the motivation engine. It also stays light and readable for lesson text. If the owner wants something more grown-up, C is the strong alternative. B is the boldest look, but it fits a speedcubing audience better than a beginner tutor.

## Token values for `src/ui/theme.ts`

Applying a direction is mechanical: replace `theme.colors`, `theme.font.sans` and `theme.radius`. Extra tokens a direction relies on are listed under "Extras". They would become new `--ct-*` variables.

| token | A · Toy Box | B · Night Session | C · Field Notes |
|---|---|---|---|
| bg | `#fff4de` | `#0f1014` | `#f3efe6` |
| surface | `#ffffff` | `#1a1c23` | `#fffcf5` |
| text | `#1d1a2e` | `#f4f2ea` | `#22262a` |
| muted | `#5a5470` | `#a7aab8` | `#585e66` |
| border | `#1d1a2e` (2.5px) | `#353946` (1px) | `#cbc3b0` (1px) |
| accent | `#0b6e68` | `#c6f23a` | `#1d4e89` |
| accentText | `#ffffff` | `#0f1014` | `#ffffff` |
| focus | `#c2410c` | `#6fe3f0` | `#b4430f` |
| font (body) | `'Avenir Next', Avenir, 'Nunito Sans', 'Segoe UI', 'Helvetica Neue', sans-serif` | `'Avenir Next', Avenir, 'Segoe UI', 'Helvetica Neue', sans-serif` | `'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif` |
| radius | `1rem` | `0.375rem` | `0.25rem` |
| Extras | display `ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Varela Round', 'Trebuchet MS', sans-serif`; shadow `4px 4px 0 #1d1a2e`; sun `#ffd84d` | display `'Avenir Next Condensed', 'DIN Condensed', 'Roboto Condensed', 'Arial Narrow', sans-serif` (uppercase); mono `'SF Mono', ui-monospace, Menlo, Consolas, monospace` | UI/labels `'Gill Sans', 'Gill Sans MT', Seravek, Optima, Candara, 'Segoe UI', sans-serif`; hand `'Bradley Hand', 'Segoe Print', 'Marker Felt', cursive`; annotation ink `#b4430f` |

The R3F scene background should follow `bg`, or `surface` for C's plate. The sticker colours stay unchanged in every direction.

### Measured contrast (WCAG 2.x)

- **A:**
  - text/bg 15.5
  - muted/bg 6.6
  - muted/surface 7.2
  - accentText/accent 6.1
  - accent/in-progress tile 5.4
  - focus/bg 4.8
- **B:**
  - text/bg 17.0
  - muted/bg 8.2
  - muted/surface 7.4
  - accentText/accent 14.6
  - accent/bg 14.6
  - focus/bg 12.6
- **C:**
  - text/bg 13.3
  - muted/bg 5.7
  - muted/surface 6.4
  - accentText/accent 8.4
  - accent/bg 7.3
  - annotation-ink/bg 4.9

## Notes

- Fonts are system stacks only, because the mockups must work offline. On non-Apple systems the fallbacks change the character, most of all for A's rounded display face and C's hand font. If the owner wants exact type everywhere, Step 2 could self-host one or two fonts in the bundle.
- C typesets primes as `′` in display text. The app's notation stays ASCII `'`, and only the rendering would change.
- The sound toggle is a single `aria-pressed` button labelled "Sound". It matches the store's `soundOn`.
