import { FACELETS, type Vec } from '../../core/cube/cube3'
import type { Face, Move } from '../../core/cube/types'

/**
 * Pure geometry for rendering and gestures. Reuses the engine's FACELETS layout
 * (cube coords: x right, y up, z front; cubie centres in {-1,0,1}^3) so the
 * renderer cannot disagree with the engine's chirality.
 */

/** Plain sticker colours (Task 17 owns the final look). */
export const STICKER_COLORS: Record<string, string> = {
  Y: '#ffd500',
  W: '#ffffff',
  G: '#009b48',
  B: '#0046ad',
  O: '#ff5800',
  R: '#b71234',
}

export const FACE_NORMAL: Record<Face, Vec> = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  R: [1, 0, 0],
  L: [-1, 0, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
}

export interface CubieSticker {
  /** Index into the 54-char CubeState. */
  index: number
  /** Outward normal of the sticker (cube coords). */
  normal: Vec
}

export interface Cubie {
  pos: Vec
  stickers: CubieSticker[]
}

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** The 26 visible cubies (the hidden core is omitted), each with the facelets it carries. */
export const CUBIES: Cubie[] = (() => {
  const byPos = new Map<string, Cubie>()
  FACELETS.forEach((f, index) => {
    const k = f.pos.join(',')
    let c = byPos.get(k)
    if (!c) byPos.set(k, (c = { pos: [...f.pos] as Vec, stickers: [] }))
    c.stickers.push({ index, normal: [...f.normal] as Vec })
  })
  return [...byPos.values()]
})()

/** True if a cubie at `pos` is in the layer turned by `face`. */
export function inLayer(pos: Vec, face: Face): boolean {
  return dot(pos, FACE_NORMAL[face]) === 1
}

/**
 * Full rotation of a move's layer: right-handed angle (radians) about `axis`,
 * the face's outward normal. Clockwise as seen from outside the face is
 * negative about the outward normal (same convention as the engine's rotateCw).
 * Animate by rotating `angle * progress`.
 */
export function layerRotation(move: Move): { axis: Vec; angle: number } {
  const angle = move.turn === '' ? -Math.PI / 2 : move.turn === "'" ? Math.PI / 2 : -Math.PI
  return { axis: FACE_NORMAL[move.face], angle }
}

const FACE_BY_NORMAL = new Map<string, Face>(
  (Object.keys(FACE_NORMAL) as Face[]).map((f) => [FACE_NORMAL[f].join(','), f]),
)

/**
 * Face-drag gesture → move. `normal` is the outward normal of the grabbed
 * sticker, `pos` its cubie centre, `drag` the drag vector in cube/world space
 * (pointer ray intersected with the sticker's face plane). The drag is snapped
 * to the dominant in-plane axis d; the layer turns about a = normal × d, which
 * moves the grabbed sticker toward d. Returns null for a middle slice (not a
 * face move) or a drag with no in-plane component. Thresholding is the caller's job.
 */
export function dragToMove(normal: Vec, pos: Vec, drag: Vec): Move | null {
  let best = -1
  let bestMag = 0
  for (let k = 0; k < 3; k++) {
    if (normal[k] !== 0) continue
    if (Math.abs(drag[k]) > bestMag) {
      bestMag = Math.abs(drag[k])
      best = k
    }
  }
  if (best < 0 || bestMag === 0) return null
  const d: Vec = [0, 0, 0]
  d[best] = Math.sign(drag[best])
  const a: Vec = [
    normal[1] * d[2] - normal[2] * d[1],
    normal[2] * d[0] - normal[0] * d[2],
    normal[0] * d[1] - normal[1] * d[0],
  ]
  const c = Math.round(dot(pos, a))
  if (c === 0) return null
  // Positive rotation about a. If the layer's face normal is +a that is
  // counter-clockwise (prime); if it is -a it is clockwise.
  const faceNormal = a.map((x) => x * c + 0) as Vec
  const face = FACE_BY_NORMAL.get(faceNormal.join(','))
  if (!face) return null
  return { face, turn: c > 0 ? "'" : '' }
}
