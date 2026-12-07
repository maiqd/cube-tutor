import { SOLVED_3x3 } from '../../core/cube/cube3'
import type { CubeState } from '../../core/cube/types'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Algorithm } from '../../core/curriculum/types'
import type { MessageKey } from '../../i18n'
import { stageDiagram } from '../path/stageDiagrams'
import { GHOST } from '../StickerDiagram'
import { setupStateFor } from './tryIt'

export interface VisualCard {
  id: string
  kind: 'step' | 'goal'
  titleKey: MessageKey
  captionKey: MessageKey
  labelKey: MessageKey
  state: string
  highlight?: readonly number[]
}

const FACE_OFFSET = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 } as const
type FaceName = keyof typeof FACE_OFFSET

const WHOLE = [0, 1, 2, 3, 4, 5, 6, 7, 8]
const CROSS = [1, 3, 4, 5, 7]
const BOTTOM_ROW = [6, 7, 8]
const BOTTOM_TWO_ROWS = [3, 4, 5, 6, 7, 8]
const SIDES = ['R', 'F', 'L', 'B'] as const

const idx = (face: FaceName, i: number) => FACE_OFFSET[face] + i
const sides = (idxs: number[]) => Object.fromEntries(SIDES.map((f) => [f, idxs])) as Record<(typeof SIDES)[number], number[]>

/** Keep only the listed facelet indices from a real cube state; ghost the rest. */
function mask(state: CubeState, cells: Partial<Record<FaceName, number[]>>): string {
  const out = Array.from({ length: 54 }, () => GHOST)
  for (const [face, idxs] of Object.entries(cells) as [FaceName, number[]][]) {
    for (const i of idxs) out[FACE_OFFSET[face] + i] = state[FACE_OFFSET[face] + i]
  }
  return out.join('')
}

/** Start from a masked state and override specific facelets (for abstract pattern cases like Daisy or Dot/L/Line). */
function paint(base: string, overrides: Partial<Record<FaceName, Record<number, string>>>): string {
  const out = [...base]
  for (const [face, map] of Object.entries(overrides) as [FaceName, Record<number, string>][]) {
    for (const [i, ch] of Object.entries(map)) out[FACE_OFFSET[face] + Number(i)] = ch
  }
  return out.join('')
}

const allAlgorithms: Algorithm[] = beginnerCurriculum.stages.flatMap((s) => s.algorithms)
const algById = (id: string): Algorithm => allAlgorithms.find((a) => a.id === id)!

const F2L_BASE = mask(SOLVED_3x3, { D: WHOLE, ...sides(BOTTOM_TWO_ROWS) })

export const DAISY_STEPS: readonly VisualCard[] = [
  {
    id: 'daisy-top',
    kind: 'step',
    titleKey: 'lesson.visual.daisyTop.title',
    captionKey: 'lesson.visual.daisyTop.caption',
    labelKey: 'lesson.visual.daisyTop.label',
    state: paint(GHOST.repeat(54), { U: { 1: 'W', 3: 'W', 4: 'Y', 5: 'W', 7: 'W' } }),
    highlight: [idx('U', 1), idx('U', 3), idx('U', 5), idx('U', 7)],
  },
  {
    id: 'daisy-match',
    kind: 'step',
    titleKey: 'lesson.visual.daisyMatch.title',
    captionKey: 'lesson.visual.daisyMatch.caption',
    labelKey: 'lesson.visual.daisyMatch.label',
    state: paint(GHOST.repeat(54), {
      U: { 1: 'W', 3: 'W', 4: 'Y', 5: 'W', 7: 'W' },
      F: { 1: 'G', 4: 'G' },
    }),
    highlight: [idx('U', 7), idx('F', 1), idx('F', 4)],
  },
  {
    id: 'daisy-drop',
    kind: 'step',
    titleKey: 'lesson.visual.daisyDrop.title',
    captionKey: 'lesson.visual.daisyDrop.caption',
    labelKey: 'lesson.visual.daisyDrop.label',
    state: paint(GHOST.repeat(54), {
      U: { 1: 'W', 3: 'W', 4: 'Y', 5: 'W' },
      F: { 4: 'G', 7: 'G' },
      D: { 1: 'W', 4: 'W' },
    }),
    highlight: [idx('F', 7), idx('D', 1)],
  },
]

const rightHookSetup = setupStateFor(algById('right-hook'))
const secondRightSetup = setupStateFor(algById('second-layer-right'))
const secondLeftSetup = setupStateFor(algById('second-layer-left'))
const suneSetup = setupStateFor(algById('sune'))
const suneMirrorSetup = setupStateFor(algById('sune-mirror'))
const cornerCycleSetup = setupStateFor(algById('corner-cycle'))

const LESSON_VISUALS: Record<string, readonly VisualCard[]> = {
  'first-layer-right-hook': [
    {
      id: 'fl-setup',
      kind: 'step',
      titleKey: 'lesson.visual.flSetup.title',
      captionKey: 'lesson.visual.flSetup.caption',
      labelKey: 'lesson.visual.flSetup.label',
      state: mask(rightHookSetup, {
        D: CROSS,
        ...sides([4, 7]),
        U: [8],
        F: [2, 4, 7],
        R: [0, 4, 7],
      }),
      highlight: [idx('U', 8), idx('F', 2), idx('R', 0)],
    },
    {
      id: 'fl-goal',
      kind: 'goal',
      titleKey: 'lesson.visual.flGoal.title',
      captionKey: 'lesson.visual.flGoal.caption',
      labelKey: 'lesson.visual.flGoal.label',
      state: stageDiagram('first-layer')!.state,
    },
  ],
  'second-layer-right': [
    {
      id: 'sl-right-setup',
      kind: 'step',
      titleKey: 'lesson.visual.slRightSetup.title',
      captionKey: 'lesson.visual.slRightSetup.caption',
      labelKey: 'lesson.visual.slRightSetup.label',
      state: mask(secondRightSetup, {
        D: WHOLE,
        ...sides([...BOTTOM_ROW, 4]),
        U: [7],
        F: [1, 4, 6, 7, 8],
      }),
      highlight: [idx('U', 7), idx('F', 1), idx('F', 4), idx('R', 4)],
    },
    {
      id: 'sl-right-goal',
      kind: 'goal',
      titleKey: 'lesson.visual.slGoal.title',
      captionKey: 'lesson.visual.slGoal.caption',
      labelKey: 'lesson.visual.slGoal.label',
      state: stageDiagram('second-layer')!.state,
    },
  ],
  'second-layer-left': [
    {
      id: 'sl-left-setup',
      kind: 'step',
      titleKey: 'lesson.visual.slLeftSetup.title',
      captionKey: 'lesson.visual.slLeftSetup.caption',
      labelKey: 'lesson.visual.slLeftSetup.label',
      state: mask(secondLeftSetup, {
        D: WHOLE,
        ...sides([...BOTTOM_ROW, 4]),
        U: [5],
        R: [1, 4, 6, 7, 8],
      }),
      highlight: [idx('U', 5), idx('R', 1), idx('R', 4), idx('F', 4)],
    },
    {
      id: 'sl-left-goal',
      kind: 'goal',
      titleKey: 'lesson.visual.slGoal.title',
      captionKey: 'lesson.visual.slGoal.caption',
      labelKey: 'lesson.visual.slGoal.label',
      state: stageDiagram('second-layer')!.state,
    },
  ],
  'yellow-cross-cases': [
    {
      id: 'yc-dot',
      kind: 'step',
      titleKey: 'lesson.visual.ycDot.title',
      captionKey: 'lesson.visual.ycDot.caption',
      labelKey: 'lesson.visual.ycDot.label',
      state: paint(F2L_BASE, { U: { 4: 'Y' } }),
      highlight: [idx('U', 4)],
    },
    {
      id: 'yc-l',
      kind: 'step',
      titleKey: 'lesson.visual.ycL.title',
      captionKey: 'lesson.visual.ycL.caption',
      labelKey: 'lesson.visual.ycL.label',
      state: paint(F2L_BASE, { U: { 1: 'Y', 3: 'Y', 4: 'Y' } }),
      highlight: [idx('U', 1), idx('U', 3), idx('U', 4)],
    },
    {
      id: 'yc-line',
      kind: 'step',
      titleKey: 'lesson.visual.ycLine.title',
      captionKey: 'lesson.visual.ycLine.caption',
      labelKey: 'lesson.visual.ycLine.label',
      state: paint(F2L_BASE, { U: { 3: 'Y', 4: 'Y', 5: 'Y' } }),
      highlight: [idx('U', 3), idx('U', 4), idx('U', 5)],
    },
    {
      id: 'yc-goal',
      kind: 'goal',
      titleKey: 'lesson.visual.ycGoal.title',
      captionKey: 'lesson.visual.ycGoal.caption',
      labelKey: 'lesson.visual.ycGoal.label',
      state: stageDiagram('yellow-cross')!.state,
      highlight: CROSS.map((i) => idx('U', i)),
    },
  ],
  'orient-corners-sune': [
    {
      id: 'sune-setup',
      kind: 'step',
      titleKey: 'lesson.visual.suneSetup.title',
      captionKey: 'lesson.visual.suneSetup.caption',
      labelKey: 'lesson.visual.suneSetup.label',
      state: mask(suneSetup, {
        D: WHOLE,
        ...sides(BOTTOM_TWO_ROWS),
        U: [...CROSS, 6],
      }),
      highlight: [idx('U', 6)],
    },
    {
      id: 'sune-goal',
      kind: 'goal',
      titleKey: 'lesson.visual.ocGoal.title',
      captionKey: 'lesson.visual.ocGoal.caption',
      labelKey: 'lesson.visual.ocGoal.label',
      state: stageDiagram('orient-corners')!.state,
    },
  ],
  'orient-corners-mirror': [
    {
      id: 'sune-mirror-setup',
      kind: 'step',
      titleKey: 'lesson.visual.suneMirrorSetup.title',
      captionKey: 'lesson.visual.suneMirrorSetup.caption',
      labelKey: 'lesson.visual.suneMirrorSetup.label',
      state: mask(suneMirrorSetup, {
        D: WHOLE,
        ...sides(BOTTOM_TWO_ROWS),
        U: [...CROSS, 8],
      }),
      highlight: [idx('U', 8)],
    },
    {
      id: 'sune-mirror-goal',
      kind: 'goal',
      titleKey: 'lesson.visual.ocGoal.title',
      captionKey: 'lesson.visual.ocGoal.caption',
      labelKey: 'lesson.visual.ocGoal.label',
      state: stageDiagram('orient-corners')!.state,
    },
  ],
  'permute-corners-cycle': [
    {
      id: 'pc-setup',
      kind: 'step',
      titleKey: 'lesson.visual.pcSetup.title',
      captionKey: 'lesson.visual.pcSetup.caption',
      labelKey: 'lesson.visual.pcSetup.label',
      state: mask(cornerCycleSetup, {
        D: WHOLE,
        U: WHOLE,
        ...sides([0, 2, ...BOTTOM_TWO_ROWS]),
      }),
      highlight: [idx('F', 0), idx('F', 2), idx('R', 0), idx('R', 2), idx('L', 0), idx('L', 2), idx('B', 0), idx('B', 2)],
    },
    {
      id: 'pc-goal',
      kind: 'goal',
      titleKey: 'lesson.visual.pcGoal.title',
      captionKey: 'lesson.visual.pcGoal.caption',
      labelKey: 'lesson.visual.pcGoal.label',
      state: mask(SOLVED_3x3, {
        D: WHOLE,
        U: WHOLE,
        ...sides([0, 2, ...BOTTOM_TWO_ROWS]),
      }),
    },
  ],
  'permute-corners-edges': [
    {
      id: 'solved-goal',
      kind: 'goal',
      titleKey: 'lesson.visual.solvedGoal.title',
      captionKey: 'lesson.visual.solvedGoal.caption',
      labelKey: 'lesson.visual.solvedGoal.label',
      state: SOLVED_3x3,
    },
  ],
}

export function lessonVisuals(lessonId: string): readonly VisualCard[] {
  return LESSON_VISUALS[lessonId] ?? []
}

/**
 * The 3D expected-result state for a lesson: relevant stickers use uppercase colors,
 * while not-yet-solved stickers use lowercase colors so they render greyed out in
 * CubeMesh (matching the 2D Expected Result diagram) while still tracking exact
 * piece positions during moves and Try-it checks.
 */
export function goalStateFor(lessonId: string): CubeState {
  const diagram = LESSON_VISUALS[lessonId]?.find((c) => c.kind === 'goal')?.state
  if (!diagram) return SOLVED_3x3
  return [...diagram].map((ch, i) => (ch === GHOST ? SOLVED_3x3[i].toLowerCase() : ch)).join('')
}
