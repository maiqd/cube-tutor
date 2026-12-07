import type { CubeState, Sticker } from './types'

/** A partially painted net: 54 facelets in CubeState order (U R F D L B), null = not painted yet. */
export type Paint = (Sticker | null)[]

const CENTER_COLORS: Record<number, Sticker> = { 4: 'Y', 13: 'O', 22: 'G', 31: 'W', 40: 'R', 49: 'B' }
const COLORS: Sticker[] = ['Y', 'O', 'G', 'W', 'R', 'B']

export const isCenter = (index: number): boolean => index in CENTER_COLORS

export function emptyPaint(): Paint {
  return Array.from({ length: 54 }, (_, i) => CENTER_COLORS[i] ?? null)
}

/** Returns a new paint; centers (and out-of-range indices) are left alone. */
export function paintSticker(paint: Paint, index: number, color: Sticker): Paint {
  if (isCenter(index) || index < 0 || index > 53) return paint
  const next = paint.slice()
  next[index] = color
  return next
}

export function colorCounts(paint: Paint): Record<Sticker, number> {
  const counts = { W: 0, Y: 0, G: 0, B: 0, O: 0, R: 0 }
  for (const c of paint) if (c) counts[c]++
  return counts
}

export const unpainted = (paint: Paint): number => paint.filter((c) => c === null).length

/** The CubeState for a fully painted net, or null while any sticker is still empty. */
export function toCubeState(paint: Paint): CubeState | null {
  return paint.every((c) => c !== null) ? paint.join('') : null
}

export function paintFromState(state: CubeState): Paint {
  return state.split('').map((c) => (COLORS.includes(c as Sticker) ? (c as Sticker) : null))
}
