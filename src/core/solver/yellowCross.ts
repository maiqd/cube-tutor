import { parseNotation } from '../cube/moves'
import type { CubeState } from '../cube/types'
import { planWithOps, simplifyMoves, TOP_EDGE_FACELETS, U_TURN_OPS, yellowMask } from './pieces'
import { isSecondLayerSolved } from './secondLayer'
import type { SolutionStep, StageSolver } from './types'

/** The taught algorithm. It only moves top-layer pieces (asserted in tests), so the first two layers stay solved. */
export const YELLOW_CROSS_MOVES = parseNotation("F R U R' U' F'")

const U_EDGE_STICKERS = [1, 3, 5, 7]

export function isYellowCrossSolved(state: CubeState): boolean {
  return isSecondLayerSolved(state) && U_EDGE_STICKERS.every((i) => state[i] === 'Y')
}

const OPS = [...U_TURN_OPS, { moves: YELLOW_CROSS_MOVES, cost: YELLOW_CROSS_MOVES.length, ref: 'yellow-cross' }]

export const yellowCrossSolver: StageSolver = {
  id: 'yellow-cross',
  /** Requires the first two layers (returns null otherwise); an existing cross gives an empty-move step. */
  solve(state: CubeState): SolutionStep | null {
    if (!isSecondLayerSolved(state)) return null
    // Only edge orientation matters here, so the search tracks just where the yellow edge stickers are.
    const plan = planWithOps(state, OPS, (s) => U_EDGE_STICKERS.every((i) => s[i] === 'Y'), (s) => yellowMask(s, TOP_EDGE_FACELETS))
    if (!plan) return null
    return {
      moves: simplifyMoves(plan.moves),
      goal: 'Make a yellow cross on top',
      note:
        "Look at the yellow edge stickers on top and use F R U R' U' F'. A dot needs the algorithm once to become an L or a line. " +
        'Hold an L so its two yellow edges point to the back and the left, or a line so it runs left to right, then do the algorithm again. ' +
        'A line turns into the cross straight away; an L turns into a line first.' +
        (plan.moves.length === 0 ? ' The yellow cross is already there, so there is nothing to move.' : ''),
      algorithmRef: 'yellow-cross',
    }
  },
}
