import type { CubeState, Move } from '../cube/types'
import { engine3x3 } from '../cube/cube3'
import { ALL_MOVES, buildDistanceTable, encode, homeAt, isHome, locate, moveTuple } from './pieces'
import type { Home } from './pieces'
import type { SolutionStep, StageSolver } from './types'

/** White edges DF, DR, DB, DL (each: white D sticker, then side sticker matching its center). */
const EDGES: Home[] = [
  homeAt([0, -1, 1]),
  homeAt([1, -1, 0]),
  homeAt([0, -1, -1]),
  homeAt([-1, -1, 0]),
]

export function isCrossSolved(state: CubeState): boolean {
  return EDGES.every((e) => isHome(state, e))
}

/**
 * Table k: exact distance to having edges 0..k all home. Placing edge k by
 * descending table k therefore never leaves edges 0..k-1 displaced at the end.
 * Built lazily once (largest has ~190k states).
 */
let tables: Map<number, number>[] | undefined
const getTables = () => (tables ??= EDGES.map((_, k) => buildDistanceTable(EDGES.slice(0, k + 1).flat())))

export const crossSolver: StageSolver = {
  id: 'cross',
  solve(state: CubeState): SolutionStep | null {
    const ts = getTables()
    let working = state
    const all: Move[] = []
    for (let k = 0; k < EDGES.length; k++) {
      const located = EDGES.slice(0, k + 1).map((e) => locate(working, e))
      if (located.some((l) => l === undefined)) return null
      let tuple = (located as Home[]).flat()
      let d = ts[k].get(encode(tuple))
      if (d === undefined) return null
      const stage: Move[] = []
      while (d > 0) {
        const m = ALL_MOVES.find((mv) => ts[k].get(encode(moveTuple(tuple, mv))) === d! - 1)
        if (!m) return null
        stage.push(m)
        tuple = moveTuple(tuple, m)
        d--
      }
      working = engine3x3.applyMoves(working, stage)
      all.push(...stage)
    }
    if (!isCrossSolved(working)) return null
    return {
      moves: all,
      goal: 'Make the white cross on the bottom',
      note:
        'Bring each white edge down so its white sticker faces the bottom and its other color matches the center beside it. ' +
        'Place them one at a time without undoing the edges you already finished.' +
        (all.length === 0 ? ' The cross is already built, so there is nothing to move.' : ''),
    }
  },
}
