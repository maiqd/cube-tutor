import { engine3x3 } from '../cube/cube3'
import { invertMoves, parseNotation } from '../cube/moves'
import type { CubeState, Move } from '../cube/types'
import { isCrossSolved } from './cross'
import { encode, homeAt, isHome, locate, moveTuple, simplifyMoves } from './pieces'
import type { Home } from './pieces'
import type { SolutionStep, StageSolver } from './types'

/**
 * White corners DFR, DLF, DLB, DBR, each paired with the right-hook for its
 * slot (R U R' U' with R replaced by the face to the slot's right). The
 * right-hook leaves the cross and the other three bottom corners intact
 * (asserted in tests), so only the corner being worked on is tracked.
 */
const CORNERS: { home: Home; hook: Move[] }[] = [
  { home: homeAt([1, -1, 1]), hook: parseNotation("R U R' U'") },
  { home: homeAt([-1, -1, 1]), hook: parseNotation("F U F' U'") },
  { home: homeAt([-1, -1, -1]), hook: parseNotation("L U L' U'") },
  { home: homeAt([1, -1, -1]), hook: parseNotation("B U B' U'") },
]

export const RIGHT_HOOKS = CORNERS.map((c) => c.hook)

export function isFirstLayerSolved(state: CubeState): boolean {
  return isCrossSolved(state) && CORNERS.every((c) => isHome(state, c.home))
}

interface Op { moves: Move[]; cost: number }
const U_TURNS: Op[] = parseNotation("U U' U2").map((m) => ({ moves: [m], cost: 1 }))

/** Cheapest op sequence (Dijkstra over the 24 positions of one corner) bringing it home, or null. */
function planCorner(from: Home, k: number): Move[] | null {
  const ops: Op[] = [...U_TURNS]
  // Hooks of already-placed slots would knock those corners out, so only unplaced slots are allowed.
  for (let s = k; s < CORNERS.length; s++) {
    ops.push({ moves: CORNERS[s].hook, cost: 4 }, { moves: invertMoves(CORNERS[s].hook), cost: 4 })
  }
  const goal = encode(CORNERS[k].home)
  const best = new Map<number, { cost: number; tuple: Home; path: Move[] }>([
    [encode(from), { cost: 0, tuple: from, path: [] }],
  ])
  const done = new Set<number>()
  for (;;) {
    let cur: [number, { cost: number; tuple: Home; path: Move[] }] | undefined
    for (const e of best) if (!done.has(e[0]) && (!cur || e[1].cost < cur[1].cost)) cur = e
    if (!cur) return null
    if (cur[0] === goal) return cur[1].path
    done.add(cur[0])
    for (const op of ops) {
      const t = op.moves.reduce((acc, m) => moveTuple(acc, m), cur[1].tuple)
      const key = encode(t)
      const cost = cur[1].cost + op.cost
      const prev = best.get(key)
      if (!prev || cost < prev.cost) best.set(key, { cost, tuple: t, path: [...cur[1].path, ...op.moves] })
    }
  }
}

export const firstLayerSolver: StageSolver = {
  id: 'first-layer',
  /** Requires a solved cross (returns null otherwise); already-solved layer gives an empty-move step. */
  solve(state: CubeState): SolutionStep | null {
    if (!isCrossSolved(state)) return null
    let working = state
    const all: Move[] = []
    for (let k = 0; k < CORNERS.length; k++) {
      const at = locate(working, CORNERS[k].home)
      if (!at) return null
      const plan = planCorner(at, k)
      if (!plan) return null
      working = engine3x3.applyMoves(working, plan)
      if (!isHome(working, CORNERS[k].home) || !isCrossSolved(working)) return null
      all.push(...plan)
    }
    if (!isFirstLayerSolved(working)) return null
    return {
      moves: simplifyMoves(all),
      goal: 'Finish the white layer by placing the four white corners',
      note:
        'Turn the top layer to line each white corner up above its slot (between its two matching centers), ' +
        "then repeat the right-hook (R U R' U') until the corner drops in with white facing down." +
        (all.length === 0 ? ' The first layer is already complete, so there is nothing to move.' : ''),
      algorithmRef: 'right-hook',
    }
  },
}
