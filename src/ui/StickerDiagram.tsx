import { STICKER_COLORS } from './scene/cubeGeometry'

/** Marks a sticker that is not part of the picture: drawn as a quiet grey tile. */
export const GHOST = '_'

/** Net layout: [column, row] of each face in the classic cross, in CubeState face order U R F D L B. */
const FACE_SLOT: ReadonlyArray<readonly [string, number, number]> = [
  ['U', 1, 0],
  ['R', 2, 1],
  ['F', 1, 1],
  ['D', 1, 2],
  ['L', 0, 1],
  ['B', 3, 1],
]

const CELL = 10
const GAP = 1.2 // between stickers
const FACE_GAP = 3 // between faces
const FACE_SIZE = 3 * CELL + FACE_GAP
const WIDTH = 4 * FACE_SIZE - FACE_GAP
const HEIGHT = 3 * FACE_SIZE - FACE_GAP

/**
 * A flat, lightweight picture of a cube: U on top, L F R B across the middle, D below.
 * `state` is a 54-char facelet string (same layout as CubeState); `GHOST` characters are
 * greyed out so a diagram can show just the part a lesson is about. Decorative by default
 * (the surrounding text carries the meaning); pass `label` to expose it to screen readers.
 */
export function StickerDiagram({
  state,
  showFaceLetters = false,
  highlight,
  label,
  className,
}: {
  state: string
  showFaceLetters?: boolean
  highlight?: readonly number[]
  label?: string
  className?: string
}) {
  const highlighted = highlight && highlight.length > 0 ? new Set(highlight) : null
  return (
    <svg
      className={`ct-diagram${className ? ` ${className}` : ''}`}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {FACE_SLOT.map(([face, col, row], f) => {
        const x0 = col * FACE_SIZE
        const y0 = row * FACE_SIZE
        return (
          <g key={face} data-face={face}>
            {Array.from({ length: 9 }, (_, i) => {
              const idx = f * 9 + i
              const ch = state[idx]
              const ghost = ch === GHOST || !(ch in STICKER_COLORS)
              const isHighlighted = !!highlighted?.has(idx)
              const cls = ghost
                ? 'ct-sticker ct-sticker-ghost'
                : isHighlighted
                  ? 'ct-sticker ct-sticker-highlight'
                  : 'ct-sticker'
              return (
                <rect
                  key={i}
                  className={cls}
                  data-sticker={ghost ? 'ghost' : ch}
                  data-highlight={isHighlighted ? 'true' : undefined}
                  x={x0 + (i % 3) * CELL + GAP / 2}
                  y={y0 + Math.floor(i / 3) * CELL + GAP / 2}
                  width={CELL - GAP}
                  height={CELL - GAP}
                  rx={1.6}
                  fill={ghost ? undefined : STICKER_COLORS[ch]}
                />
              )
            })}
            {showFaceLetters && (
              <text className="ct-diagram-letter" x={x0 + 1.5 * CELL} y={y0 + 1.5 * CELL} textAnchor="middle" dominantBaseline="central">
                {face}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
