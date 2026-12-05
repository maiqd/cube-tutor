import { parseNotation } from '../cube/moves'
import type { CubeState } from '../cube/types'
import { planWithOps, simplifyMoves, TOP_CORNER_FACELETS, U_TURN_OPS, yellowMask } from './pieces'
import { isYellowCrossSolved } from './yellowCross'
import type { SolutionStep, StageSolver } from './types'

/**
 * Sune and its left-hand mirror. Both only move top-layer pieces and keep the
 * yellow cross (asserted in tests). The mirror is L' U' L U' L' U2 L — the
 * exact reflection of the sune; other spellings can break the first two layers.
 */
export const SUNE = parseNotation("R U R' U R U2 R'")
export const SUNE_MIRROR = parseNotation("L' U' L U' L' U2 L")

export function isLastLayerOriented(state: CubeState): boolean {
  return isYellowCrossSolved(state) && state.slice(0, 9) === 'YYYYYYYYY'
}

const OPS = [
  ...U_TURN_OPS,
  { moves: SUNE, cost: SUNE.length, ref: 'sune' },
  { moves: SUNE_MIRROR, cost: SUNE_MIRROR.length, ref: 'sune-mirror' },
]

export const orientCornersSolver: StageSolver = {
  id: 'orient-corners',
  /** Requires the yellow cross (returns null otherwise); an all-yellow top gives an empty-move step. */
  solve(state: CubeState): SolutionStep | null {
    if (!isYellowCrossSolved(state)) return null
    // The sunes keep the cross, so only where the yellow corner stickers are matters.
    const plan = planWithOps(state, OPS, (s) => s.slice(0, 9) === 'YYYYYYYYY', (s) => yellowMask(s, TOP_CORNER_FACELETS))
    if (!plan) return null
    return {
      moves: simplifyMoves(plan.moves),
      goal: 'Turn the whole top face yellow',
      note:
        'Count the top corners that already show yellow on top. With exactly one, you are one algorithm away: ' +
        "hold that corner at the front left and do the sune (R U R' U R U2 R'), or hold it at the front right and do " +
        "the mirror sune (L' U' L U' L' U2 L); one of the two finishes the top. With none or two, first do a sune or " +
        'mirror sune to get down to exactly one, then finish.' +
        (plan.moves.length === 0 ? ' The top face is already all yellow, so there is nothing to move.' : ''),
      algorithmRef: plan.refs[0] ?? 'sune',
    }
  },
}
