import type { Move } from '../cube/types'

export interface Algorithm {
  id: string
  name: string
  notation: string
  moves: Move[]
  description: string
}

export interface Lesson {
  id: string
  title: string
  body: string
  algorithmRefs: string[]
  challengeAlgorithmId?: string
}

export interface Stage {
  id: string
  title: string
  goal: string
  order: number
  lessons: Lesson[]
  algorithms: Algorithm[]
}

export interface CurriculumModule {
  methodId: string
  stages: Stage[]
}
