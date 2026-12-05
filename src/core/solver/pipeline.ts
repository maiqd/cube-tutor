import type { CubeEngine, CubeState } from '../cube/types'
import type { Solution, SolutionStep, StageSolver } from './types'

export function runPipeline(
  state: CubeState,
  stages: StageSolver[],
  allowedStages: string[] | undefined,
  engine: CubeEngine,
): Solution {
  const v = engine.validate(state)
  if (!v.ok) return { solved: false, steps: [], solvedStages: 0, error: v.reason }

  let working = state
  const steps: SolutionStep[] = []
  let solvedStages = 0
  for (const stage of stages) {
    if (allowedStages && !allowedStages.includes(stage.id)) continue
    const step = stage.solve(working)
    if (step === null) break
    working = engine.applyMoves(working, step.moves)
    steps.push(step)
    solvedStages++
  }
  return { solved: engine.isSolved(working), steps, solvedStages }
}
