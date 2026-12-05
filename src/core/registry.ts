import { beginnerCurriculum } from './curriculum/beginner'
import type { CurriculumModule } from './curriculum/types'
import { engine3x3 } from './cube/cube3'
import type { CubeEngine } from './cube/types'
import { beginnerSolver } from './solver/beginner'
import type { SolveStrategy } from './solver/types'

export const cubeTypes: Map<string, CubeEngine> = new Map([['3x3', engine3x3]])

export const methods: Map<string, { strategy: SolveStrategy; curriculum: CurriculumModule }> = new Map([
  ['beginner', { strategy: beginnerSolver, curriculum: beginnerCurriculum }],
])
