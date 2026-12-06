import { SOLVED_3x3 } from '../../core/cube/cube3'
import { GHOST } from '../StickerDiagram'

/**
 * What each stage of the beginner method is about, as a picture: the part of a solved cube
 * that is in place when the stage is done, everything else greyed out. Lives in the UI, not
 * the core: it is presentation, and language-neutral (the stage text sits beside it).
 *
 * Facelets are 9 per face in order U R F D L B, row-major as seen from that face, so on
 * every face index 4 is the centre, 1/3/5/7 are edges and 0/2/6/8 are corners.
 */
const FACE_OFFSET = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 } as const
type FaceName = keyof typeof FACE_OFFSET

const CROSS = [1, 3, 4, 5, 7]
const WHOLE = [0, 1, 2, 3, 4, 5, 6, 7, 8]
const SIDES = ['R', 'F', 'L', 'B'] as const

/** Keep the listed solved stickers; grey out the rest. */
function show(cells: Partial<Record<FaceName, number[]>>): string {
  const out = Array.from({ length: 54 }, () => GHOST)
  for (const [face, idxs] of Object.entries(cells) as [FaceName, number[]][]) {
    for (const i of idxs) out[FACE_OFFSET[face] + i] = SOLVED_3x3[FACE_OFFSET[face] + i]
  }
  return out.join('')
}

const sides = (idxs: number[]) => Object.fromEntries(SIDES.map((f) => [f, idxs])) as Record<(typeof SIDES)[number], number[]>
const BOTTOM_ROW = [6, 7, 8]
const BOTTOM_TWO_ROWS = [3, 4, 5, 6, 7, 8]

export interface StageDiagram {
  state: string
  /** Print the face letters (U R F D L B) on the picture: for the stage that teaches them. */
  showFaceLetters?: boolean
}

export const STAGE_DIAGRAMS: Record<string, StageDiagram> = {
  notation: { state: SOLVED_3x3, showFaceLetters: true },
  cross: { state: show({ D: CROSS, ...sides([4, 7]) }) },
  'first-layer': { state: show({ D: WHOLE, ...sides([...BOTTOM_ROW, 4]) }) },
  'second-layer': { state: show({ D: WHOLE, ...sides([...BOTTOM_TWO_ROWS]) }) },
  'yellow-cross': { state: show({ D: WHOLE, U: CROSS, ...sides([...BOTTOM_TWO_ROWS]) }) },
  'orient-corners': { state: show({ D: WHOLE, U: WHOLE, ...sides([...BOTTOM_TWO_ROWS]) }) },
  'permute-corners': { state: SOLVED_3x3 },
}

export function stageDiagram(stageId: string): StageDiagram | undefined {
  return STAGE_DIAGRAMS[stageId]
}
