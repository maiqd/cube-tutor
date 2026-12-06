import type { CubeState, Move } from '../cube/types'
import type { Msg } from '../messages'

export interface SolutionStep {
  moves: Move[]
  goal: Msg
  note?: Msg
  algorithmRef?: string
}

export interface Solution {
  solved: boolean
  steps: SolutionStep[]
  solvedStages: number
  error?: Msg
}

export interface StageSolver {
  readonly id: string
  /** Returns null when it cannot/should not solve from this state. */
  solve(state: CubeState): SolutionStep | null
}

export interface SolveOptions {
  /** undefined = all stages; ids matching no solver are skipped. */
  allowedStages?: string[]
}

export interface SolveStrategy {
  readonly methodId: string
  solve(state: CubeState, opts?: SolveOptions): Solution
}
