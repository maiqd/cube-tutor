import { engine3x3 } from '../cube/cube3'
import type { CubeState } from '../cube/types'
import { crossSolver } from './cross'
import { firstLayerSolver } from './firstLayer'
import { orientCornersSolver } from './orientCorners'
import { permuteCornersSolver } from './permuteCorners'
import { runPipeline } from './pipeline'
import { secondLayerSolver } from './secondLayer'
import type { Solution, SolveOptions, SolveStrategy } from './types'
import { yellowCrossSolver } from './yellowCross'

/** The six beginner-method stages, in solving order (white bottom, yellow top). */
export const BEGINNER_STAGES = [crossSolver, firstLayerSolver, secondLayerSolver, yellowCrossSolver, orientCornersSolver, permuteCornersSolver]

export const beginnerSolver: SolveStrategy = {
  methodId: 'beginner',
  solve(state: CubeState, opts?: SolveOptions): Solution {
    return runPipeline(state, BEGINNER_STAGES, opts?.allowedStages, engine3x3)
  },
}
