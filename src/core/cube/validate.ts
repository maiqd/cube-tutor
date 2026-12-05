import type { CubeState, ValidationResult } from './types'

// Facelet indices: U 0-8, R 9-17, F 18-26, D 27-35, L 36-44, B 45-53.
// Each corner lists its facelets clockwise, starting with the U/D facelet.
const CORNERS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
]
// Each edge lists its two facelets.
const EDGES = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
]
const CENTERS = [4, 13, 22, 31, 40, 49]

// Solved state, duplicated here to keep this module free of a cube3 import cycle.
const SOLVED = 'Y'.repeat(9) + 'O'.repeat(9) + 'G'.repeat(9) + 'W'.repeat(9) + 'R'.repeat(9) + 'B'.repeat(9)

const key = (s: string, idx: number[]) => idx.map((i) => s[i]).sort().join('')
const CORNER_HOME = CORNERS.map((c) => key(SOLVED, c))
const EDGE_HOME = EDGES.map((e) => key(SOLVED, e))

function parity(perm: number[]): number {
  let inversions = 0
  for (let i = 0; i < perm.length; i++)
    for (let j = i + 1; j < perm.length; j++) if (perm[i] > perm[j]) inversions++
  return inversions % 2
}

const fail = (reason: string): ValidationResult => ({ ok: false, reason })

export function validate(state: CubeState): ValidationResult {
  if (typeof state !== 'string' || state.length !== 54) {
    return fail('A cube needs exactly 54 stickers — some are missing or extra.')
  }
  for (const c of 'YORGWB') {
    if (state.split(c).length - 1 !== 9) {
      return fail('Each color should appear on exactly 9 stickers — check for a mis-colored sticker.')
    }
  }
  for (const i of CENTERS) {
    if (state[i] !== SOLVED[i]) {
      return fail('The center stickers are in the wrong places — centers never move on a real cube.')
    }
  }

  const cornerPerm: number[] = []
  const cornerTwist: number[] = []
  const seenC = new Set<number>()
  for (const c of CORNERS) {
    const piece = CORNER_HOME.indexOf(key(state, c))
    if (piece < 0 || seenC.has(piece)) {
      return fail("Those corner colors don't form a real cube — check the stickers on each corner.")
    }
    seenC.add(piece)
    cornerPerm.push(piece)
    cornerTwist.push(c.findIndex((i) => state[i] === 'Y' || state[i] === 'W'))
  }

  const edgePerm: number[] = []
  const edgeFlip: number[] = []
  const seenE = new Set<number>()
  for (const e of EDGES) {
    const piece = EDGE_HOME.indexOf(key(state, e))
    if (piece < 0 || seenE.has(piece)) {
      return fail("Those edge colors don't form a real cube — check the stickers on each edge.")
    }
    seenE.add(piece)
    edgePerm.push(piece)
    // Oriented iff the sticker in the first slot matches the piece's home first-slot color.
    edgeFlip.push(state[e[0]] === SOLVED[EDGES[piece][0]] ? 0 : 1)
  }

  if (cornerTwist.reduce((a, b) => a + b, 0) % 3 !== 0) {
    return fail("One corner is twisted in place — this cube can't be solved by turning.")
  }
  if (edgeFlip.reduce((a, b) => a + b, 0) % 2 !== 0) {
    return fail("One edge is flipped in place — this cube can't be solved by turning.")
  }
  if (parity(cornerPerm) !== parity(edgePerm)) {
    return fail("Two pieces are swapped — this cube can't be solved by turning.")
  }
  return { ok: true }
}
