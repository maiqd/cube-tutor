import { engine3x3 } from '../cube/cube3'
import { invertMoves, parseNotation } from '../cube/moves'
import type { CubeState, Face, Move } from '../cube/types'
import { isFirstLayerSolved } from './firstLayer'
import { encode, homeAt, isHome, locate, moveTuple, simplifyMoves } from './pieces'
import type { Home } from './pieces'
import type { SolutionStep, StageSolver } from './types'

const rightInsert = (front: Face, right: Face) => parseNotation(`U ${right} U' ${right}' U' ${front}' U ${front}`)
const leftInsert = (front: Face, left: Face) => parseNotation(`U' ${left}' U ${left} U ${front} U' ${front}'`)

/**
 * Middle-layer edges FR, FL, BL, BR. Each slot has a right insert (viewed from
 * the face on its left) and a left insert (viewed from the face on its right);
 * either only disturbs its own slot and the top layer.
 */
const SLOTS: { home: Home; algs: { ref: 'second-layer-right' | 'second-layer-left'; moves: Move[] }[] }[] = [
  { home: homeAt([1, 0, 1]), algs: [{ ref: 'second-layer-right', moves: rightInsert('F', 'R') }, { ref: 'second-layer-left', moves: leftInsert('R', 'F') }] },
  { home: homeAt([-1, 0, 1]), algs: [{ ref: 'second-layer-right', moves: rightInsert('L', 'F') }, { ref: 'second-layer-left', moves: leftInsert('F', 'L') }] },
  { home: homeAt([-1, 0, -1]), algs: [{ ref: 'second-layer-right', moves: rightInsert('B', 'L') }, { ref: 'second-layer-left', moves: leftInsert('L', 'B') }] },
  { home: homeAt([1, 0, -1]), algs: [{ ref: 'second-layer-right', moves: rightInsert('R', 'B') }, { ref: 'second-layer-left', moves: leftInsert('B', 'R') }] },
]

export const SECOND_LAYER_ALGS = SLOTS.flatMap((s) => s.algs.map((a) => a.moves))

export function isSecondLayerSolved(state: CubeState): boolean {
  return isFirstLayerSolved(state) && SLOTS.every((s) => isHome(state, s.home))
}

interface Op { moves: Move[]; cost: number; ref?: 'second-layer-right' | 'second-layer-left' }
const U_TURNS: Op[] = parseNotation("U U' U2").map((m) => ({ moves: [m], cost: 1 }))

/** Cheapest sequence (Dijkstra over one edge's 24 positions) bringing it home; inserts of placed slots are excluded. */
function planEdge(from: Home, k: number): { moves: Move[]; ref?: Op['ref'] } | null {
  const ops: Op[] = [...U_TURNS]
  for (let s = k; s < SLOTS.length; s++) {
    for (const a of SLOTS[s].algs) {
      ops.push({ moves: a.moves, cost: 8, ref: a.ref }, { moves: invertMoves(a.moves), cost: 8 })
    }
  }
  type Node = { cost: number; tuple: Home; path: Move[]; ref?: Op['ref'] }
  const goal = encode(SLOTS[k].home)
  const best = new Map<number, Node>([[encode(from), { cost: 0, tuple: from, path: [] }]])
  const done = new Set<number>()
  for (;;) {
    let cur: [number, Node] | undefined
    for (const e of best) if (!done.has(e[0]) && (!cur || e[1].cost < cur[1].cost)) cur = e
    if (!cur) return null
    if (cur[0] === goal) return { moves: cur[1].path, ref: cur[1].ref }
    done.add(cur[0])
    for (const op of ops) {
      const t = op.moves.reduce((acc, m) => moveTuple(acc, m), cur[1].tuple)
      const key = encode(t)
      const cost = cur[1].cost + op.cost
      const prev = best.get(key)
      if (!prev || cost < prev.cost) {
        best.set(key, { cost, tuple: t, path: [...cur[1].path, ...op.moves], ref: cur[1].ref ?? op.ref })
      }
    }
  }
}

export const secondLayerSolver: StageSolver = {
  id: 'second-layer',
  /** Requires a solved first layer (returns null otherwise); already-solved layers give an empty-move step. */
  solve(state: CubeState): SolutionStep | null {
    if (!isFirstLayerSolved(state)) return null
    let working = state
    const all: Move[] = []
    let ref: Op['ref']
    for (let k = 0; k < SLOTS.length; k++) {
      const at = locate(working, SLOTS[k].home)
      if (!at) return null
      const plan = planEdge(at, k)
      if (!plan) return null
      working = engine3x3.applyMoves(working, plan.moves)
      if (!isHome(working, SLOTS[k].home) || !isFirstLayerSolved(working)) return null
      all.push(...plan.moves)
      ref ??= plan.ref
    }
    if (!isSecondLayerSolved(working)) return null
    return {
      moves: simplifyMoves(all),
      goal: 'Complete the middle layer by placing the four edge pieces that have no yellow',
      note:
        'Turn the top layer until an edge matches the center below it, then use the right insert ' +
        "(U R U' R' U' F' U F) if it belongs in the slot to its right, or the left insert (U' L' U L U F U' F') " +
        'if it belongs to its left. An edge that is stuck in the middle layer in the wrong spot is first ' +
        'popped up to the top layer with an insert, then placed again.' +
        (all.length === 0 ? ' The middle layer is already complete, so there is nothing to move.' : ''),
      algorithmRef: ref ?? 'second-layer-right',
    }
  },
}
