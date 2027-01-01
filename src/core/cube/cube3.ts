import type { CubeEngine, CubeState, Face, Move } from './types'
import { validate } from './validate'

/** Solved cube, white on the bottom: U=yellow R=orange F=green D=white L=red B=blue (physically valid). */
export const SOLVED_3x3: CubeState = 'Y'.repeat(9) + 'O'.repeat(9) + 'G'.repeat(9) + 'W'.repeat(9) + 'R'.repeat(9) + 'B'.repeat(9)

export type Vec = [number, number, number]

const FACE_ORDER: Face[] = ['U', 'R', 'F', 'D', 'L', 'B']

const NORMAL: Record<Face, Vec> = {
  U: [0, 1, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  B: [0, 0, -1],
}

/** Position of facelet (row, col) as seen from the given face, in cube coordinates (x right, y up, z front). */
function position(face: Face, row: number, col: number): Vec {
  switch (face) {
    case 'U': return [col - 1, 1, row - 1]
    case 'R': return [1, 1 - row, 1 - col]
    case 'F': return [col - 1, 1 - row, 1]
    case 'D': return [col - 1, -1, 1 - row]
    case 'L': return [-1, 1 - row, col - 1]
    case 'B': return [1 - col, 1 - row, -1]
  }
}

/** Geometry of each of the 54 facelets (cube coordinates); solvers derive pieces from this. */
export interface Facelet { pos: Vec; normal: Vec }

export const FACELETS: Facelet[] = FACE_ORDER.flatMap((face) =>
  Array.from({ length: 9 }, (_, i) => ({
    pos: position(face, Math.floor(i / 3), i % 3),
    normal: NORMAL[face],
  })),
)

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

/** Rotate v by -90 degrees about unit axis n (clockwise as seen looking at the face from outside). */
function rotateCw(v: Vec, n: Vec): Vec {
  const c = cross(n, v)
  const d = dot(n, v)
  return [-c[0] + n[0] * d, -c[1] + n[1] * d, -c[2] + n[2] * d]
}

function faceletIndex(pos: Vec, normal: Vec): number {
  const idx = FACELETS.findIndex((f) => f.pos.every((x, k) => x === pos[k]) && f.normal.every((x, k) => x === normal[k]))
  if (idx < 0) throw new Error('facelet model inconsistent')
  return idx
}

/** CW_PERM[f][dest] = source index: the sticker at source moves to dest. */
const CW_PERM: Record<Face, number[]> = {} as Record<Face, number[]>
/** CW_DEST[f][src] = dest index: where the sticker at src lands after one clockwise turn of f. */
const CW_DEST: Record<Face, number[]> = {} as Record<Face, number[]>
for (const face of FACE_ORDER) {
  const n = NORMAL[face]
  const perm = Array.from({ length: 54 }, (_, i) => i)
  const dest = Array.from({ length: 54 }, (_, i) => i)
  FACELETS.forEach((f, src) => {
    if (dot(f.pos, n) !== 1) return
    const d = faceletIndex(rotateCw(f.pos, n), rotateCw(f.normal, n))
    perm[d] = src
    dest[src] = d
  })
  CW_PERM[face] = perm
  CW_DEST[face] = dest
}

/** Whole-cube clockwise rotation about U (y move: R → F → L → B → R, keeping U top and D bottom). */
const Y_PERM: number[] = Array.from({ length: 54 }, (_, i) => i)
FACELETS.forEach((f, src) => {
  const d = faceletIndex(rotateCw(f.pos, NORMAL.U), rotateCw(f.normal, NORMAL.U))
  Y_PERM[d] = src
})

function applyPerm(state: string, perm: number[]): string {
  let out = ''
  for (let i = 0; i < 54; i++) out += state[perm[i]]
  return out
}

/** Rotate the whole cube horizontally (clockwise seen from U) by `quarterTurns` 90° steps. */
export function rotateCubeY(state: CubeState, quarterTurns: number): CubeState {
  const times = ((quarterTurns % 4) + 4) % 4
  let s = state
  for (let k = 0; k < times; k++) s = applyPerm(s, Y_PERM)
  return s
}

const SIDE_RING_UPPER = ['G', 'O', 'B', 'R'] as const
const SIDE_RING_LOWER = ['g', 'o', 'b', 'r'] as const

/**
 * Recolor the 4 side colors horizontally (G → O → B → R → G per quarter turn) while
 * preserving every sticker's spatial position and masked/ghost status. Equivalent to
 * setting up the same lesson pattern with a different side face as Front (F).
 */
export function recolorCubeY(state: CubeState, quarterTurns: number): CubeState {
  const shift = ((quarterTurns % 4) + 4) % 4
  if (shift === 0) return state
  let out = ''
  for (let i = 0; i < state.length; i++) {
    const ch = state[i]
    const ui = SIDE_RING_UPPER.indexOf(ch as (typeof SIDE_RING_UPPER)[number])
    if (ui >= 0) {
      out += SIDE_RING_UPPER[(ui + shift) % 4]
      continue
    }
    const li = SIDE_RING_LOWER.indexOf(ch as (typeof SIDE_RING_LOWER)[number])
    if (li >= 0) {
      out += SIDE_RING_LOWER[(li + shift) % 4]
      continue
    }
    out += ch
  }
  return out
}

/** Track where facelet indices `0..53` land after applying `moves` in order. */
export function permuteIndices(indices: readonly number[], moves: readonly Move[]): number[] {
  let cur = [...indices]
  for (const { face, turn } of moves) {
    const times = turn === '' ? 1 : turn === '2' ? 2 : 3
    const table = CW_DEST[face]
    for (let k = 0; k < times; k++) cur = cur.map((i) => table[i])
  }
  return cur
}

function applyMoves(state: CubeState, moves: Move[]): CubeState {
  let s = state
  for (const { face, turn } of moves) {
    const times = turn === '' ? 1 : turn === '2' ? 2 : 3
    for (let k = 0; k < times; k++) s = applyPerm(s, CW_PERM[face])
  }
  return s
}

function isSolved(state: CubeState): boolean {
  return state === SOLVED_3x3
}

const FACES_ARR: Face[] = ['U', 'D', 'L', 'R', 'F', 'B']
const TURNS = ['', "'", '2'] as const

function randomMoves(length: number): Move[] {
  const moves: Move[] = []
  let last: Face | null = null
  while (moves.length < length) {
    const face = FACES_ARR[Math.floor(Math.random() * 6)]
    if (face === last) continue
    last = face
    moves.push({ face, turn: TURNS[Math.floor(Math.random() * 3)] })
  }
  return moves
}

function scramble(length = 20): CubeState {
  for (;;) {
    const s = applyMoves(SOLVED_3x3, randomMoves(length))
    if (!isSolved(s)) return s
  }
}

export const engine3x3: CubeEngine = {
  typeId: '3x3',
  solved: SOLVED_3x3,
  applyMoves,
  isSolved,
  scramble,
  validate,
}
