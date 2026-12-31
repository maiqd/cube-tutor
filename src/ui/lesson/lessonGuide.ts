import { engine3x3, permuteIndices, SOLVED_3x3 } from '../../core/cube/cube3'
import { invertMoves, parseNotation } from '../../core/cube/moves'
import type { CubeState, Move } from '../../core/cube/types'
import type { MessageKey } from '../../i18n'
import { goalStateFor } from './lessonVisuals'

export type GuideSegment =
  | { kind: 'text'; key: MessageKey }
  | { kind: 'chip'; spotlight: string; labelKey: MessageKey }

export interface GuideSpotlight {
  labelKey: MessageKey
  stickers: readonly number[]
}

export interface GuideCase {
  id: string
  labelKey: MessageKey
  noteKey: MessageKey
  state: CubeState
  highlight: readonly number[]
  moves: readonly Move[]
  /** Number of algorithm repetitions for multi-repeat cases (e.g. Right hook 3× / 5×). */
  repeatCount?: number
  /** Canonical 1× case that algorithm beats explain. */
  canonical?: boolean
}

export interface GuideBeat {
  moves: readonly Move[]
  titleKey: MessageKey
  descKey: MessageKey
  highlight: readonly number[]
}

export interface LessonGuide {
  canRotateFront?: boolean
  steps: readonly (readonly GuideSegment[])[]
  spotlights: Record<string, GuideSpotlight>
  cases?: readonly GuideCase[]
  beats?: Record<string, readonly GuideBeat[]>
  /** Guide-driven combo playback for lessons without curriculum `algorithmRefs` (permute-corners-edges). */
  comboId?: string
  comboMoves?: readonly Move[]
}

/** 4 horizontal rotations of (F, R) centers for `frontRot = 0..3` (Green/Orange → Orange/Blue → Blue/Red → Red/Green). */
export const FRONT_FACES: readonly { colorKey: MessageKey; rightColorKey: MessageKey }[] = [
  { colorKey: 'practice.painted.color.G', rightColorKey: 'practice.painted.color.O' },
  { colorKey: 'practice.painted.color.O', rightColorKey: 'practice.painted.color.B' },
  { colorKey: 'practice.painted.color.B', rightColorKey: 'practice.painted.color.R' },
  { colorKey: 'practice.painted.color.R', rightColorKey: 'practice.painted.color.G' },
]

const FACE_OFFSET = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 } as const
type FaceName = keyof typeof FACE_OFFSET
const idx = (face: FaceName, i: number) => FACE_OFFSET[face] + i
const faceAll = (face: FaceName) => Array.from({ length: 9 }, (_, i) => idx(face, i))

const txt = (key: MessageKey): GuideSegment => ({ kind: 'text', key })
const chip = (spotlight: string, labelKey: MessageKey): GuideSegment => ({ kind: 'chip', spotlight, labelKey })

const repeat = (moves: readonly Move[], n: number): Move[] => Array.from({ length: n }, () => moves).flat()

// Canonical move sequences
const HOOK = parseNotation("R U R' U'")
const SL_R = parseNotation("U R U' R' U' F' U F")
const SL_L = parseNotation("U' F' U F U R U' R'")
const YC = parseNotation("F R U R' U' F'")
const SUNE = parseNotation("R U R' U R U2 R'")
const MSUNE = parseNotation("L' U' L U' L' U2 L")
const CC = parseNotation("R' F R' B2 R F' R' B2 R2")
const EDGE_COMBO = [...SUNE, ...parseNotation('U'), ...MSUNE, ...parseNotation("U'")]

// Common cubie facelet groups (canonical indices 0..53)
const UFR = [idx('U', 8), idx('F', 2), idx('R', 0)]
const DFR = [idx('D', 2), idx('F', 8), idx('R', 6)]
const UFL = [idx('U', 6), idx('F', 0), idx('L', 2)]
const UBR = [idx('U', 2), idx('R', 2), idx('B', 0)]
const UBL = [idx('U', 0), idx('L', 0), idx('B', 2)]
const UF = [idx('U', 7), idx('F', 1)]
const UR = [idx('U', 5), idx('R', 1)]
const FR = [idx('F', 5), idx('R', 3)]
const FL = [idx('F', 3), idx('L', 5)]
const TOP_EDGES = [idx('U', 1), idx('U', 3), idx('U', 5), idx('U', 7)]

// Precomputed lesson goal & case states
const flGoal = goalStateFor('first-layer-right-hook')
const slrGoal = goalStateFor('second-layer-right')
const sllGoal = goalStateFor('second-layer-left')
const ycGoal = goalStateFor('yellow-cross-cases')
const suneGoal = goalStateFor('orient-corners-sune')
const msuneGoal = goalStateFor('orient-corners-mirror')
const pcGoal = goalStateFor('permute-corners-cycle')

const fl1x = engine3x3.applyMoves(flGoal, invertMoves(HOOK))
const fl3x = engine3x3.applyMoves(flGoal, invertMoves(repeat(HOOK, 3)))
const fl5x = engine3x3.applyMoves(flGoal, invertMoves(repeat(HOOK, 5)))
const flStuck = engine3x3.applyMoves(flGoal, invertMoves(repeat(HOOK, 2)))

const slrMain = engine3x3.applyMoves(slrGoal, invertMoves(SL_R))
const slrStuck = engine3x3.applyMoves(slrGoal, [...SL_R, ...parseNotation('U2'), ...SL_R])
const sllMain = engine3x3.applyMoves(sllGoal, invertMoves(SL_L))
const sllStuck = engine3x3.applyMoves(sllGoal, [...SL_L, ...parseNotation('U2'), ...SL_L])

const ycLine = engine3x3.applyMoves(ycGoal, invertMoves(YC))
const ycL = engine3x3.applyMoves(ycGoal, invertMoves(repeat(YC, 2)))
// Dot (0 yellow top edges): rotate L by U2 so YC⁻¹ flips the remaining 2 yellow edges off U, and 1× YC makes an L.
const ycDot = engine3x3.applyMoves(ycL, [...parseNotation('U2'), ...invertMoves(YC)])

const suneFish = engine3x3.applyMoves(suneGoal, invertMoves(SUNE))
const suneOther = engine3x3.applyMoves(suneGoal, invertMoves([...SUNE, ...parseNotation('U'), ...SUNE]))
const msuneFish = engine3x3.applyMoves(msuneGoal, invertMoves(MSUNE))

const pc1Match = engine3x3.applyMoves(pcGoal, invertMoves(CC))
// U' shifts the 3-cycled corners so 0 corners match their side centers.
const pc0Match = engine3x3.applyMoves(pcGoal, [...invertMoves(CC), ...parseNotation("U'")])

const pe1Solved = engine3x3.applyMoves(SOLVED_3x3, invertMoves(EDGE_COMBO))
// Conjugate the second inverse by U ... U' so all 4 U corners stay aligned with centers while 0 sides are solved.
const pe0Solved = engine3x3.applyMoves(SOLVED_3x3, [
  ...invertMoves(EDGE_COMBO),
  ...parseNotation('U'),
  ...invertMoves(EDGE_COMBO),
  ...parseNotation("U'"),
])

const CC_CORNERS = [...UFR, ...UBR, ...UBL]
const CC_BEAT1_HL = permuteIndices(CC_CORNERS, parseNotation("R' F R' B2"))
const CC_BEAT2_HL = permuteIndices(CC_CORNERS, parseNotation("R' F R' B2 R F' R' B2"))
// Track the exact 5 stickers that form the completed yellow cross (U1, U3, U4, U5, U7) backwards to Beat 2's start:
const YC_BEAT2_HL = permuteIndices([idx('U', 1), idx('U', 3), idx('U', 4), idx('U', 5), idx('U', 7)], parseNotation('F'))

const GUIDES: Record<string, LessonGuide> = {
  'notation-hold': {
    canRotateFront: true,
    spotlights: {
      top: { labelKey: 'guide.hold.s1.chip1', stickers: faceAll('U') },
      bottom: { labelKey: 'guide.hold.s1.chip2', stickers: faceAll('D') },
      centers: { labelKey: 'guide.hold.s2.chip1', stickers: [idx('U', 4), idx('R', 4), idx('F', 4), idx('D', 4), idx('L', 4), idx('B', 4)] },
      front: { labelKey: 'guide.hold.s3.chip1', stickers: faceAll('F') },
    },
    steps: [
      [txt('guide.hold.s1.a'), chip('top', 'guide.hold.s1.chip1'), txt('guide.hold.s1.b'), chip('bottom', 'guide.hold.s1.chip2'), txt('guide.hold.s1.c')],
      [txt('guide.hold.s2.a'), chip('centers', 'guide.hold.s2.chip1'), txt('guide.hold.s2.b')],
      [txt('guide.hold.s3.a'), chip('front', 'guide.hold.s3.chip1'), txt('guide.hold.s3.b')],
    ],
  },

  'notation-moves': {
    canRotateFront: true,
    spotlights: {
      f: { labelKey: 'guide.moves.s1.chip1', stickers: faceAll('F') },
      r: { labelKey: 'guide.moves.s1.chip2', stickers: faceAll('R') },
      u: { labelKey: 'guide.moves.s1.chip3', stickers: faceAll('U') },
    },
    steps: [
      [
        txt('guide.moves.s1.a'),
        chip('f', 'guide.moves.s1.chip1'),
        txt('guide.moves.s1.b'),
        chip('r', 'guide.moves.s1.chip2'),
        txt('guide.moves.s1.c'),
        chip('u', 'guide.moves.s1.chip3'),
        txt('guide.moves.s1.d'),
      ],
      [txt('guide.moves.s2.a'), txt('guide.moves.s2.b')],
    ],
  },

  'cross-build': {
    canRotateFront: false,
    spotlights: {
      whiteCenter: { labelKey: 'guide.cross.s1.chip1', stickers: [idx('D', 4), idx('D', 1), idx('D', 3), idx('D', 5), idx('D', 7)] },
      sideCenters: { labelKey: 'guide.cross.s1.chip2', stickers: [idx('F', 4), idx('R', 4), idx('B', 4), idx('L', 4)] },
      yellowTop: { labelKey: 'guide.cross.s2.chip1', stickers: [idx('U', 4), ...TOP_EDGES] },
    },
    steps: [
      [txt('guide.cross.s1.a'), chip('whiteCenter', 'guide.cross.s1.chip1'), txt('guide.cross.s1.b'), chip('sideCenters', 'guide.cross.s1.chip2'), txt('guide.cross.s1.c')],
      [txt('guide.cross.s2.a'), chip('yellowTop', 'guide.cross.s2.chip1'), txt('guide.cross.s2.b')],
    ],
  },

  'first-layer-right-hook': {
    canRotateFront: true,
    spotlights: {
      corner: { labelKey: 'guide.fl.s1.chip1', stickers: UFR },
      centers: { labelKey: 'guide.fl.s2.chip1', stickers: [idx('F', 4), idx('R', 4)] },
      slot: { labelKey: 'guide.fl.s2.chip2', stickers: DFR },
    },
    steps: [
      [txt('guide.fl.s1.a'), chip('corner', 'guide.fl.s1.chip1'), txt('guide.fl.s1.b')],
      [txt('guide.fl.s2.a'), chip('centers', 'guide.fl.s2.chip1'), txt('guide.fl.s2.b'), chip('slot', 'guide.fl.s2.chip2'), txt('guide.fl.s2.c')],
      [txt('guide.fl.s3.a')],
    ],
    cases: [
      { id: 'fl-1x', labelKey: 'guide.fl.case.1x', noteKey: 'guide.fl.case.1x.note', state: fl1x, highlight: UFR, moves: HOOK, repeatCount: 1, canonical: true },
      { id: 'fl-3x', labelKey: 'guide.fl.case.3x', noteKey: 'guide.fl.case.3x.note', state: fl3x, highlight: UFR, moves: repeat(HOOK, 3), repeatCount: 3 },
      { id: 'fl-5x', labelKey: 'guide.fl.case.5x', noteKey: 'guide.fl.case.5x.note', state: fl5x, highlight: UFR, moves: repeat(HOOK, 5), repeatCount: 5 },
      { id: 'fl-stuck', labelKey: 'guide.fl.case.stuck', noteKey: 'guide.fl.case.stuck.note', state: flStuck, highlight: DFR, moves: HOOK, repeatCount: 1 },
    ],
    beats: {
      'right-hook': [
        { moves: parseNotation('R'), titleKey: 'guide.fl.beat.1.title', descKey: 'guide.fl.beat.1.desc', highlight: UFR },
        { moves: parseNotation('U'), titleKey: 'guide.fl.beat.2.title', descKey: 'guide.fl.beat.2.desc', highlight: UBR },
        { moves: parseNotation("R'"), titleKey: 'guide.fl.beat.3.title', descKey: 'guide.fl.beat.3.desc', highlight: UFR },
        { moves: parseNotation("U'"), titleKey: 'guide.fl.beat.4.title', descKey: 'guide.fl.beat.4.desc', highlight: DFR },
      ],
    },
  },

  'second-layer-right': {
    canRotateFront: true,
    spotlights: {
      edge: { labelKey: 'guide.slr.s1.chip1', stickers: UF },
      frontCenter: { labelKey: 'guide.slr.s1.chip2', stickers: [idx('F', 1), idx('F', 4)] },
      rightCenter: { labelKey: 'guide.slr.s2.chip1', stickers: [idx('U', 7), idx('R', 4)] },
      slot: { labelKey: 'guide.slr.s2.chip2', stickers: FR },
      whiteCorner: { labelKey: 'guide.slr.s3.chip1', stickers: DFR },
    },
    steps: [
      [txt('guide.slr.s1.a'), chip('edge', 'guide.slr.s1.chip1'), txt('guide.slr.s1.b'), chip('frontCenter', 'guide.slr.s1.chip2'), txt('guide.slr.s1.c')],
      [txt('guide.slr.s2.a'), chip('rightCenter', 'guide.slr.s2.chip1'), txt('guide.slr.s2.b'), chip('slot', 'guide.slr.s2.chip2'), txt('guide.slr.s2.c')],
      [txt('guide.slr.s3.a'), chip('whiteCorner', 'guide.slr.s3.chip1'), txt('guide.slr.s3.b')],
    ],
    cases: [
      { id: 'slr-main', labelKey: 'guide.slr.case.main', noteKey: 'guide.slr.case.main.note', state: slrMain, highlight: [...UF, idx('F', 4), idx('R', 4)], moves: SL_R, canonical: true },
      { id: 'slr-stuck', labelKey: 'guide.slr.case.stuck', noteKey: 'guide.slr.case.stuck.note', state: slrStuck, highlight: FR, moves: SL_R },
    ],
    beats: {
      'second-layer-right': [
        { moves: parseNotation('U'), titleKey: 'guide.slr.beat.1.title', descKey: 'guide.slr.beat.1.desc', highlight: UF },
        { moves: parseNotation("R U' R'"), titleKey: 'guide.slr.beat.2.title', descKey: 'guide.slr.beat.2.desc', highlight: [...DFR, idx('U', 3), idx('L', 1)] },
        { moves: parseNotation("U' F' U F"), titleKey: 'guide.slr.beat.3.title', descKey: 'guide.slr.beat.3.desc', highlight: [...UFR, ...UF] },
      ],
    },
  },

  'second-layer-left': {
    canRotateFront: true,
    spotlights: {
      edge: { labelKey: 'guide.sll.s1.chip1', stickers: UR },
      rightCenter: { labelKey: 'guide.sll.s1.chip2', stickers: [idx('R', 1), idx('R', 4)] },
      frontCenter: { labelKey: 'guide.sll.s2.chip1', stickers: [idx('U', 5), idx('F', 4)] },
      slot: { labelKey: 'guide.sll.s2.chip2', stickers: FR },
    },
    steps: [
      [txt('guide.sll.s1.a'), chip('edge', 'guide.sll.s1.chip1'), txt('guide.sll.s1.b'), chip('rightCenter', 'guide.sll.s1.chip2'), txt('guide.sll.s1.c')],
      [txt('guide.sll.s2.a'), chip('frontCenter', 'guide.sll.s2.chip1'), txt('guide.sll.s2.b'), chip('slot', 'guide.sll.s2.chip2'), txt('guide.sll.s2.c')],
    ],
    cases: [
      { id: 'sll-main', labelKey: 'guide.sll.case.main', noteKey: 'guide.sll.case.main.note', state: sllMain, highlight: [...UR, idx('R', 4), idx('F', 4)], moves: SL_L, canonical: true },
      { id: 'sll-stuck', labelKey: 'guide.sll.case.stuck', noteKey: 'guide.sll.case.stuck.note', state: sllStuck, highlight: FR, moves: SL_L },
    ],
    beats: {
      'second-layer-left': [
        { moves: parseNotation("U'"), titleKey: 'guide.sll.beat.1.title', descKey: 'guide.sll.beat.1.desc', highlight: UR },
        { moves: parseNotation("F' U F"), titleKey: 'guide.sll.beat.2.title', descKey: 'guide.sll.beat.2.desc', highlight: [...DFR, idx('U', 1), idx('B', 1)] },
        { moves: parseNotation("U R U' R'"), titleKey: 'guide.sll.beat.3.title', descKey: 'guide.sll.beat.3.desc', highlight: [...UFR, ...UR] },
      ],
    },
  },

  'yellow-cross-cases': {
    canRotateFront: true,
    spotlights: {
      topEdges: { labelKey: 'guide.yc.s1.chip1', stickers: [idx('U', 4), ...TOP_EDGES] },
      frontDoor: { labelKey: 'guide.yc.s2.chip1', stickers: faceAll('F') },
    },
    steps: [
      [txt('guide.yc.s1.a'), chip('topEdges', 'guide.yc.s1.chip1'), txt('guide.yc.s1.b')],
      [txt('guide.yc.s2.a'), chip('frontDoor', 'guide.yc.s2.chip1'), txt('guide.yc.s2.b')],
    ],
    cases: [
      { id: 'yc-line', labelKey: 'guide.yc.case.line', noteKey: 'guide.yc.case.line.note', state: ycLine, highlight: [idx('U', 3), idx('U', 4), idx('U', 5)], moves: YC, canonical: true },
      { id: 'yc-l', labelKey: 'guide.yc.case.l', noteKey: 'guide.yc.case.l.note', state: ycL, highlight: [idx('U', 1), idx('U', 3), idx('U', 4)], moves: YC },
      { id: 'yc-dot', labelKey: 'guide.yc.case.dot', noteKey: 'guide.yc.case.dot.note', state: ycDot, highlight: [idx('U', 4)], moves: YC },
    ],
    beats: {
      'yellow-cross': [
        { moves: parseNotation('F'), titleKey: 'guide.yc.beat.1.title', descKey: 'guide.yc.beat.1.desc', highlight: [idx('U', 4), ...TOP_EDGES] },
        { moves: HOOK, titleKey: 'guide.yc.beat.2.title', descKey: 'guide.yc.beat.2.desc', highlight: [idx('U', 1), idx('U', 3), idx('U', 5), idx('R', 3)] },
        { moves: parseNotation("F'"), titleKey: 'guide.yc.beat.3.title', descKey: 'guide.yc.beat.3.desc', highlight: YC_BEAT2_HL },
      ],
    },
  },

  'orient-corners-sune': {
    canRotateFront: true,
    spotlights: {
      locked: { labelKey: 'guide.sune.s1.chip1', stickers: UFL },
      frontYellow: { labelKey: 'guide.sune.s2.chip1', stickers: [idx('F', 2), idx('U', 6)] },
      pair: { labelKey: 'guide.sune.s3.chip1', stickers: [...DFR, ...FR] },
    },
    steps: [
      [txt('guide.sune.s1.a'), chip('locked', 'guide.sune.s1.chip1'), txt('guide.sune.s1.b')],
      [txt('guide.sune.s2.a'), chip('frontYellow', 'guide.sune.s2.chip1'), txt('guide.sune.s2.b')],
      [txt('guide.sune.s3.a'), chip('pair', 'guide.sune.s3.chip1'), txt('guide.sune.s3.b')],
    ],
    cases: [
      { id: 'sune-fish', labelKey: 'guide.sune.case.fish', noteKey: 'guide.sune.case.fish.note', state: suneFish, highlight: [idx('U', 6), idx('F', 2)], moves: SUNE, canonical: true },
      { id: 'sune-other', labelKey: 'guide.sune.case.other', noteKey: 'guide.sune.case.other.note', state: suneOther, highlight: [idx('U', 0), idx('U', 2), idx('U', 6), idx('U', 8)], moves: SUNE },
    ],
    beats: {
      sune: [
        { moves: parseNotation("R U R'"), titleKey: 'guide.sune.beat.1.title', descKey: 'guide.sune.beat.1.desc', highlight: [...DFR, ...FR] },
        { moves: parseNotation('U'), titleKey: 'guide.sune.beat.2.title', descKey: 'guide.sune.beat.2.desc', highlight: [...UFL, ...UF] },
        { moves: parseNotation("R U2 R'"), titleKey: 'guide.sune.beat.3.title', descKey: 'guide.sune.beat.3.desc', highlight: [...UBL, idx('U', 3), idx('L', 1)] },
      ],
    },
  },

  'orient-corners-mirror': {
    canRotateFront: true,
    spotlights: {
      locked: { labelKey: 'guide.msune.s1.chip1', stickers: UFR },
      frontYellow: { labelKey: 'guide.msune.s2.chip1', stickers: [idx('F', 0), idx('U', 8)] },
    },
    steps: [
      [txt('guide.msune.s1.a'), chip('locked', 'guide.msune.s1.chip1'), txt('guide.msune.s1.b')],
      [txt('guide.msune.s2.a'), chip('frontYellow', 'guide.msune.s2.chip1'), txt('guide.msune.s2.b')],
    ],
    cases: [
      { id: 'msune-fish', labelKey: 'guide.msune.case.fish', noteKey: 'guide.msune.case.fish.note', state: msuneFish, highlight: [idx('U', 8), idx('F', 0)], moves: MSUNE, canonical: true },
    ],
    beats: {
      'sune-mirror': [
        { moves: parseNotation("L' U' L"), titleKey: 'guide.msune.beat.1.title', descKey: 'guide.msune.beat.1.desc', highlight: [idx('D', 0), idx('F', 6), idx('L', 8), ...FL] },
        { moves: parseNotation("U'"), titleKey: 'guide.msune.beat.2.title', descKey: 'guide.msune.beat.2.desc', highlight: [...UFR, ...UF] },
        { moves: parseNotation("L' U2 L"), titleKey: 'guide.msune.beat.3.title', descKey: 'guide.msune.beat.3.desc', highlight: [...UBR, ...UR] },
      ],
    },
  },

  'permute-corners-cycle': {
    canRotateFront: true,
    spotlights: {
      locked: { labelKey: 'guide.pc.s1.chip1', stickers: UFL },
      cycled: { labelKey: 'guide.pc.s1.chip2', stickers: [...UFR, ...UBR, ...UBL] },
    },
    steps: [
      [txt('guide.pc.s1.a'), chip('locked', 'guide.pc.s1.chip1'), txt('guide.pc.s1.b'), chip('cycled', 'guide.pc.s1.chip2'), txt('guide.pc.s1.c')],
      [txt('guide.pc.s2.a')],
    ],
    cases: [
      { id: 'pc-1match', labelKey: 'guide.pc.case.1match', noteKey: 'guide.pc.case.1match.note', state: pc1Match, highlight: UFL, moves: CC, canonical: true },
      { id: 'pc-0match', labelKey: 'guide.pc.case.0match', noteKey: 'guide.pc.case.0match.note', state: pc0Match, highlight: [...UFR, ...UBR, ...UBL], moves: CC },
    ],
    beats: {
      'corner-cycle': [
        { moves: parseNotation("R' F R' B2"), titleKey: 'guide.pc.beat.1.title', descKey: 'guide.pc.beat.1.desc', highlight: CC_CORNERS },
        { moves: parseNotation("R F' R' B2"), titleKey: 'guide.pc.beat.2.title', descKey: 'guide.pc.beat.2.desc', highlight: CC_BEAT1_HL },
        { moves: parseNotation('R2'), titleKey: 'guide.pc.beat.3.title', descKey: 'guide.pc.beat.3.desc', highlight: CC_BEAT2_HL },
      ],
    },
  },

  'permute-corners-edges': {
    canRotateFront: true,
    comboId: 'edge-cycle',
    comboMoves: EDGE_COMBO,
    spotlights: {
      cycledEdges: { labelKey: 'guide.pe.s1.chip1', stickers: [...UF, ...UR, idx('U', 3), idx('L', 1)] },
      backSolved: { labelKey: 'guide.pe.s2.chip1', stickers: [idx('U', 1), idx('B', 1), idx('B', 4)] },
    },
    steps: [
      [txt('guide.pe.s1.a'), chip('cycledEdges', 'guide.pe.s1.chip1'), txt('guide.pe.s1.b')],
      [txt('guide.pe.s2.a'), chip('backSolved', 'guide.pe.s2.chip1'), txt('guide.pe.s2.b')],
    ],
    cases: [
      { id: 'pe-1solved', labelKey: 'guide.pe.case.1solved', noteKey: 'guide.pe.case.1solved.note', state: pe1Solved, highlight: [...UF, ...UR, idx('U', 3), idx('L', 1)], moves: EDGE_COMBO, canonical: true },
      { id: 'pe-0solved', labelKey: 'guide.pe.case.0solved', noteKey: 'guide.pe.case.0solved.note', state: pe0Solved, highlight: [...UF, ...UR, idx('U', 3), idx('L', 1)], moves: EDGE_COMBO },
    ],
    beats: {
      'edge-cycle': [
        { moves: SUNE, titleKey: 'guide.pe.beat.1.title', descKey: 'guide.pe.beat.1.desc', highlight: [...UF, ...UR, idx('U', 3), idx('L', 1)] },
        { moves: parseNotation('U'), titleKey: 'guide.pe.beat.2.title', descKey: 'guide.pe.beat.2.desc', highlight: TOP_EDGES },
        { moves: MSUNE, titleKey: 'guide.pe.beat.3.title', descKey: 'guide.pe.beat.3.desc', highlight: [...UF, ...UR, idx('U', 3), idx('L', 1)] },
        { moves: parseNotation("U'"), titleKey: 'guide.pe.beat.4.title', descKey: 'guide.pe.beat.4.desc', highlight: TOP_EDGES },
      ],
    },
  },
}

export function lessonGuideFor(lessonId: string): LessonGuide | undefined {
  return GUIDES[lessonId]
}
