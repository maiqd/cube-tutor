import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { invertMoves } from '../../core/cube/moves'
import type { CubeState } from '../../core/cube/types'
import type { Algorithm } from '../../core/curriculum/types'

/**
 * The setup state from which performing `algorithm` lands on `goal` (defaults to `SOLVED_3x3`).
 * Passing a stage-masked `goal` (with not-yet-solved stickers greyed out) keeps the 3D demo
 * and Try-it cube aligned 1-for-1 with the lesson's Expected Result diagram.
 */
export function setupStateFor(algorithm: Algorithm, goal: CubeState = SOLVED_3x3): CubeState {
  return engine3x3.applyMoves(goal, invertMoves(algorithm.moves))
}

/** The cube state the algorithm produces when performed from `from`. */
export function expectedStateAfter(algorithm: Algorithm, from: CubeState): CubeState {
  return engine3x3.applyMoves(from, algorithm.moves)
}

/** Collapse lowercase (greyed-out/masked) stickers to '_' so invisible turns on grey layers don't differ. */
function visibleState(state: CubeState): CubeState {
  return state.replace(/[a-z]/g, '_')
}

/**
 * True when `learnerState` — the cube after the learner's turns, starting from
 * `from` (defaults to SOLVED_3x3) — visually matches what the algorithm produces.
 * Visible-state equality, not move equality: any equivalent sequence passes, and
 * invisible turns on greyed-out upper layers never fail a solved stage.
 */
export function checkTryIt(learnerState: CubeState, algorithm: Algorithm, from: CubeState = SOLVED_3x3): boolean {
  return visibleState(learnerState) === visibleState(expectedStateAfter(algorithm, from))
}
