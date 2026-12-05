import { engine3x3, FACELETS, SOLVED_3x3 } from '../cube/cube3'
import type { Vec } from '../cube/cube3'
import type { CubeState, Face, Move, Turn } from '../cube/types'

/**
 * Piece helpers shared by the stage solvers. A "home" is the ordered list of
 * facelet indices a piece occupies when solved (down-facing sticker first).
 * A "tuple" is the same list for wherever the piece currently sits.
 * All geometry is derived from the engine's facelet layout.
 */
export type Home = number[]

const isDown = (n: Vec) => n[1] === -1

const bySlot = new Map<string, number[]>()
FACELETS.forEach((f, i) => {
  const key = f.pos.join(',')
  bySlot.set(key, [...(bySlot.get(key) ?? []), i])
})
const PIECE_SLOTS = [...bySlot.values()].filter((v) => v.length > 1)

/** Solved facelet indices of the piece at a cube coordinate, D sticker first. */
export function homeAt(pos: Vec): Home {
  const idx = bySlot.get(pos.join(','))
  if (!idx) throw new Error('no piece at ' + pos.join(','))
  return [...idx].sort((a, b) => Number(isDown(FACELETS[b].normal)) - Number(isDown(FACELETS[a].normal)) || a - b)
}

/** Where the piece with this home's colors currently is, or undefined if no such piece. */
export function locate(state: CubeState, home: Home): Home | undefined {
  const colors = home.map((i) => SOLVED_3x3[i])
  const want = [...colors].sort().join('')
  for (const slot of PIECE_SLOTS) {
    if (slot.length !== home.length) continue
    const have = slot.map((i) => state[i])
    if ([...have].sort().join('') === want) return colors.map((c) => slot[have.indexOf(c)])
  }
  return undefined
}

export const isHome = (state: CubeState, home: Home) => home.every((i) => state[i] === SOLVED_3x3[i])

const FACES: Face[] = ['U', 'D', 'L', 'R', 'F', 'B']
const TURNS: Turn[] = ['', "'", '2']
export const ALL_MOVES: Move[] = FACES.flatMap((face) => TURNS.map((turn) => ({ face, turn })))

const moveKey = (m: Move) => m.face + m.turn
const probe = Array.from({ length: 54 }, (_, i) => String.fromCharCode(256 + i)).join('')
const FORWARD = new Map<string, number[]>()
for (const m of ALL_MOVES) {
  const r = engine3x3.applyMoves(probe, [m])
  const fwd = new Array<number>(54)
  for (let dest = 0; dest < 54; dest++) fwd[r.charCodeAt(dest) - 256] = dest
  FORWARD.set(moveKey(m), fwd)
}

/** Where the facelets of a tuple end up after one move. */
export function moveTuple(tuple: number[], m: Move): number[] {
  const f = FORWARD.get(moveKey(m))!
  return tuple.map((p) => f[p])
}

export const encode = (tuple: number[]) => tuple.reduce((a, p) => a * 54 + p, 0)

/** Exact move distance (all 18 moves) from every reachable arrangement of the tracked pieces to solved. */
export function buildDistanceTable(home: Home): Map<number, number> {
  const dist = new Map<number, number>([[encode(home), 0]])
  let frontier = [home]
  for (let d = 1; frontier.length > 0; d++) {
    const next: number[][] = []
    for (const t of frontier) {
      for (const m of ALL_MOVES) {
        const n = moveTuple(t, m)
        const k = encode(n)
        if (!dist.has(k)) {
          dist.set(k, d)
          next.push(n)
        }
      }
    }
    frontier = next
  }
  return dist
}

/** Merge adjacent same-face moves (U then U' cancels, U U -> U2). */
export function simplifyMoves(moves: Move[]): Move[] {
  const out: Move[] = []
  for (const m of moves) {
    const last = out[out.length - 1]
    if (last && last.face === m.face) {
      out.pop()
      const q = (QUARTERS[last.turn] + QUARTERS[m.turn]) % 4
      if (q !== 0) out.push({ face: m.face, turn: q === 1 ? '' : q === 2 ? '2' : "'" })
    } else out.push(m)
  }
  return out
}
const QUARTERS: Record<Turn, number> = { '': 1, '2': 2, "'": 3 }

/** One step a last-layer search may take: an algorithm (or a single U turn) and its cost in moves. */
export interface LastLayerOp { moves: Move[]; cost: number; ref?: string }
export const U_TURN_OPS: LastLayerOp[] = [
  { moves: [{ face: 'U', turn: '' }], cost: 1 },
  { moves: [{ face: 'U', turn: "'" }], cost: 1 },
  { moves: [{ face: 'U', turn: '2' }], cost: 1 },
]

/**
 * Cheapest sequence of ops (Dijkstra) from `start` to a state satisfying `isGoal`.
 * `key` may abstract the state (e.g. only where yellow stickers are) as long as
 * both the goal and every op's effect on the key depend only on the key.
 * Returns the moves and the refs of the algorithms used, in order, or null.
 */
export function planWithOps(
  start: CubeState,
  ops: LastLayerOp[],
  isGoal: (s: CubeState) => boolean,
  key: (s: CubeState) => string,
): { moves: Move[]; refs: string[] } | null {
  type Node = { cost: number; state: CubeState; path: Move[]; refs: string[] }
  const best = new Map<string, Node>([[key(start), { cost: 0, state: start, path: [], refs: [] }]])
  const done = new Set<string>()
  for (;;) {
    let cur: [string, Node] | undefined
    for (const e of best) if (!done.has(e[0]) && (!cur || e[1].cost < cur[1].cost)) cur = e
    if (!cur) return null
    const node = cur[1]
    if (isGoal(node.state)) return { moves: node.path, refs: node.refs }
    done.add(cur[0])
    for (const op of ops) {
      const state = engine3x3.applyMoves(node.state, op.moves)
      const k = key(state)
      const cost = node.cost + op.cost
      const prev = best.get(k)
      if (!prev || cost < prev.cost) {
        best.set(k, { cost, state, path: [...node.path, ...op.moves], refs: op.ref ? [...node.refs, op.ref] : node.refs })
      }
    }
  }
}

/** Facelet indices of the top layer (U face plus the top row of each side face). */
export const TOP_EDGE_FACELETS = [1, 3, 5, 7, 10, 19, 37, 46]
export const TOP_CORNER_FACELETS = [0, 2, 6, 8, 9, 11, 18, 20, 36, 38, 45, 47]
/** Which of the given facelets currently show yellow, as a bit string. */
export const yellowMask = (state: CubeState, facelets: number[]) => facelets.map((i) => (state[i] === 'Y' ? '1' : '0')).join('')
