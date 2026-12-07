import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { invertMoves } from '../../core/cube/moves'
import type { CubeState } from '../../core/cube/types'
import type { Algorithm } from '../../core/curriculum/types'

/**
 * The setup state from which performing `algorithm` lands on `SOLVED_3x3`.
 * Used by lesson demos and Try-it so watching or practicing an algorithm
 * visibly solves the target piece/pattern into place.
 */
export function setupStateFor(algorithm: Algorithm): CubeState {
  return engine3x3.applyMoves(SOLVED_3x3, invertMoves(algorithm.moves))
}

/** The cube state the algorithm produces when performed from `from`. */
export function expectedStateAfter(algorithm: Algorithm, from: CubeState): CubeState {
  return engine3x3.applyMoves(from, algorithm.moves)
}

/**
 * True when `learnerState` — the cube after the learner's turns, starting from
 * `from` (defaults to SOLVED_3x3) — equals what the algorithm produces.
 * State equality, not move equality: any equivalent sequence passes.
 */
export function checkTryIt(learnerState: CubeState, algorithm: Algorithm, from: CubeState = SOLVED_3x3): boolean {
  return learnerState === expectedStateAfter(algorithm, from)
}
