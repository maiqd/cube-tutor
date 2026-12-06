import { beginnerCurriculum } from './curriculum/beginner'
import { beginnerEn } from './curriculum/text/beginner.en'
import { beginnerVi } from './curriculum/text/beginner.vi'
import type { CurriculumModule, CurriculumText } from './curriculum/types'
import { engine3x3 } from './cube/cube3'
import type { CubeEngine } from './cube/types'
import { beginnerSolver } from './solver/beginner'
import type { SolveStrategy } from './solver/types'

export const cubeTypes: Map<string, CubeEngine> = new Map([['3x3', engine3x3]])

export const methods: Map<string, { strategy: SolveStrategy; curriculum: CurriculumModule; text: Record<string, CurriculumText> }> = new Map([
  ['beginner', { strategy: beginnerSolver, curriculum: beginnerCurriculum, text: { en: beginnerEn, vi: beginnerVi } }],
])
