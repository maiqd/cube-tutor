import type { Move } from '../cube/types'

export interface Algorithm {
  id: string
  notation: string
  moves: Move[]
}

export interface Lesson {
  id: string
  algorithmRefs: string[]
  challengeAlgorithmId?: string
}

export interface Stage {
  id: string
  order: number
  lessons: Lesson[]
  algorithms: Algorithm[]
}

export interface CurriculumModule {
  methodId: string
  stages: Stage[]
}

/** Learner-facing text for one method in one locale, keyed by structure id. */
export interface CurriculumText {
  stages: Record<string, { title: string; goal: string }>
  lessons: Record<string, { title: string; body: string }>
  algorithms: Record<string, { name: string; description: string }>
}
