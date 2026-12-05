import { engine3x3 } from '../cube/cube3'
import { parseNotation } from '../cube/moves'
import type { CubeState } from '../cube/types'
import { isLastLayerOriented, SUNE, SUNE_MIRROR } from './orientCorners'
import { planWithOps, simplifyMoves, U_TURN_OPS } from './pieces'
import type { SolutionStep, StageSolver } from './types'

/** The curriculum's spelling of the corner-cycle. It cycles three corners but also twists them. */
export const TAUGHT_CORNER_CYCLE = parseNotation("U R U' L' U R' U' L")

/**
 * The corner 3-cycle this stage actually uses: it cycles the corners at
 * front-right, back-right and back-left and keeps every yellow sticker on top.
 * The taught spelling twists corners, and this stage runs after the top face is
 * already yellow, so it cannot be used here (asserted in tests).
 */
export const CORNER_CYCLE = parseNotation("R' F R' B2 R F' R' B2 R2")

/**
 * Edge 3-cycle built from algorithms the learner already knows: sune, U, mirror
 * sune, U'. It cycles the front, right and left top edges and nothing else.
 * The beginner method has no separate edge stage, so this stage places the
 * top edges too; without it some cubes could not be finished.
 */
export const EDGE_CYCLE = [...SUNE, ...parseNotation('U'), ...SUNE_MIRROR, ...parseNotation("U'")]

const OPS = [
  ...U_TURN_OPS,
  { moves: CORNER_CYCLE, cost: CORNER_CYCLE.length, ref: 'corner-cycle' },
  { moves: EDGE_CYCLE, cost: EDGE_CYCLE.length, ref: 'edge-cycle' },
]

export const permuteCornersSolver: StageSolver = {
  id: 'permute-corners',
  /** Requires an all-yellow top face (returns null otherwise); a solved cube gives an empty-move step. */
  solve(state: CubeState): SolutionStep | null {
    if (!isLastLayerOriented(state)) return null
    const plan = planWithOps(state, OPS, engine3x3.isSolved, (s) => s)
    if (!plan) return null
    return {
      moves: simplifyMoves(plan.moves),
      goal: 'Move the top corners and edges into their places to finish the cube',
      note:
        'The top is all yellow; now each top piece has to reach the spot between its matching side colors. ' +
        "Cycle three corners with the corner-cycle. Here it is done as R' F R' B2 R F' R' B2 R2, because the " +
        "U R U' L' U R' U' L version also twists the corners it moves and would undo the yellow top. " +
        "Cycle the front, right and left edges with a sune, U, the mirror sune, then U'. " +
        'Repeat as needed, then turn the top layer to line everything up.' +
        (plan.moves.length === 0 ? ' The cube is already solved, so there is nothing to move.' : ''),
      algorithmRef: 'corner-cycle',
    }
  },
}
