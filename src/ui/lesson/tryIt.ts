import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import type { CubeState } from '../../core/cube/types'
import type { Algorithm } from '../../core/curriculum/types'

/** The cube state the algorithm produces when performed from `from`. */
export function expectedStateAfter(algorithm: Algorithm, from: CubeState): CubeState {
  return engine3x3.applyMoves(from, algorithm.moves)
}

/**
 * True when `learnerState` — the cube after the learner's turns, starting from
 * SOLVED_3x3 (Try-it always starts solved) — equals what the algorithm produces.
 * State equality, not move equality: any equivalent sequence passes.
 */
export function checkTryIt(learnerState: CubeState, algorithm: Algorithm): boolean {
  return learnerState === expectedStateAfter(algorithm, SOLVED_3x3)
}
