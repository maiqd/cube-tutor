import { parseNotation } from '../cube/moves'
import type { Algorithm, CurriculumModule } from './types'

function alg(id: string, notation: string): Algorithm {
  return { id, notation, moves: parseNotation(notation) }
}

const rightHook = alg('right-hook', "R U R' U'")
const secondRight = alg('second-layer-right', "U R U' R' U' F' U F")
const secondLeft = alg('second-layer-left', "U' F' U F U R U' R'")
const yellowCross = alg('yellow-cross', "F R U R' U' F'")
const sune = alg('sune', "R U R' U R U2 R'")
const suneMirror = alg('sune-mirror', "L' U' L U' L' U2 L")
const cornerCycle = alg('corner-cycle', "R' F R' B2 R F' R' B2 R2")

export const beginnerCurriculum: CurriculumModule = {
  methodId: 'beginner',
  stages: [
    {
      id: 'notation',
      order: 0,
      algorithms: [],
      lessons: [
        {
          id: 'notation-hold',
          algorithmRefs: [],
        },
        {
          id: 'notation-moves',
          algorithmRefs: [],
        },
      ],
    },
    {
      id: 'cross',
      order: 1,
      algorithms: [],
      lessons: [
        {
          id: 'cross-build',
          algorithmRefs: [],
        },
      ],
    },
    {
      id: 'first-layer',
      order: 2,
      algorithms: [rightHook],
      lessons: [
        {
          id: 'first-layer-right-hook',
          algorithmRefs: ['right-hook'],
          challengeAlgorithmId: 'right-hook',
        },
      ],
    },
    {
      id: 'second-layer',
      order: 3,
      algorithms: [secondRight, secondLeft],
      lessons: [
        {
          id: 'second-layer-right',
          algorithmRefs: ['second-layer-right'],
          challengeAlgorithmId: 'second-layer-right',
        },
        {
          id: 'second-layer-left',
          algorithmRefs: ['second-layer-left'],
          challengeAlgorithmId: 'second-layer-left',
        },
      ],
    },
    {
      id: 'yellow-cross',
      order: 4,
      algorithms: [yellowCross],
      lessons: [
        {
          id: 'yellow-cross-cases',
          algorithmRefs: ['yellow-cross'],
          challengeAlgorithmId: 'yellow-cross',
        },
      ],
    },
    {
      id: 'orient-corners',
      order: 5,
      algorithms: [sune, suneMirror],
      lessons: [
        {
          id: 'orient-corners-sune',
          algorithmRefs: ['sune'],
          challengeAlgorithmId: 'sune',
        },
        {
          id: 'orient-corners-mirror',
          algorithmRefs: ['sune-mirror'],
          challengeAlgorithmId: 'sune-mirror',
        },
      ],
    },
    {
      id: 'permute-corners',
      order: 6,
      algorithms: [cornerCycle],
      lessons: [
        {
          id: 'permute-corners-cycle',
          algorithmRefs: ['corner-cycle'],
          challengeAlgorithmId: 'corner-cycle',
        },
        {
          id: 'permute-corners-edges',
          algorithmRefs: [],
        },
      ],
    },
  ],
}
