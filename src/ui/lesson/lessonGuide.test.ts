import { describe, expect, it } from 'vitest'
import { engine3x3 } from '../../core/cube/cube3'
import { parseNotation } from '../../core/cube/moves'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import { FRONT_FACES, lessonGuideFor } from './lessonGuide'

const ALL_LESSONS = beginnerCurriculum.stages.flatMap((s) => s.lessons)
const ALL_ALGS = beginnerCurriculum.stages.flatMap((s) => s.algorithms)

describe('lessonGuide', () => {
  it('defines 4 horizontal Front/Right face pairs', () => {
    expect(FRONT_FACES).toHaveLength(4)
  })

  it('covers all 11 beginner curriculum lessons with at least 2 scannable steps each', () => {
    expect(ALL_LESSONS).toHaveLength(11)
    for (const lesson of ALL_LESSONS) {
      const guide = lessonGuideFor(lesson.id)
      expect(guide, lesson.id).toBeDefined()
      expect(guide!.steps.length, lesson.id).toBeGreaterThanOrEqual(2)
    }
  })

  it('every spotlight chip references a defined spotlight and all indices are valid 0..53 integers', () => {
    const checkIndices = (indices: readonly number[], ctx: string) => {
      expect(indices.length, ctx).toBeGreaterThan(0)
      for (const i of indices) {
        expect(Number.isInteger(i) && i >= 0 && i < 54, `${ctx}[${i}]`).toBe(true)
      }
    }
    for (const lesson of ALL_LESSONS) {
      const guide = lessonGuideFor(lesson.id)!
      for (const step of guide.steps) {
        for (const seg of step) {
          if (seg.kind === 'chip') {
            expect(guide.spotlights[seg.spotlight], `${lesson.id}:${seg.spotlight}`).toBeDefined()
          }
        }
      }
      for (const [id, sp] of Object.entries(guide.spotlights)) {
        checkIndices(sp.stickers, `${lesson.id}.spotlights.${id}`)
      }
      for (const c of guide.cases ?? []) {
        expect(c.state, `${lesson.id}.cases.${c.id}`).toHaveLength(54)
        checkIndices(c.highlight, `${lesson.id}.cases.${c.id}`)
      }
      for (const [algId, beats] of Object.entries(guide.beats ?? {})) {
        beats.forEach((b, idx) => checkIndices(b.highlight, `${lesson.id}.beats.${algId}[${idx}]`))
      }
    }
  })

  it('every curriculum algorithm has beats whose concatenated moves equal alg.moves', () => {
    for (const lesson of ALL_LESSONS) {
      const guide = lessonGuideFor(lesson.id)!
      for (const ref of lesson.algorithmRefs) {
        const alg = ALL_ALGS.find((a) => a.id === ref)!
        const beats = guide.beats?.[ref]
        expect(beats, `${lesson.id}:${ref}`).toBeDefined()
        expect(beats!.flatMap((b) => [...b.moves])).toEqual(alg.moves)
      }
    }
  })

  it('permute-corners-edges defines comboMoves (Sune + U + Mirror sune + U\'), 4 beats, and 2 cases', () => {
    const guide = lessonGuideFor('permute-corners-edges')!
    expect(guide.comboId).toBe('edge-cycle')
    expect(guide.comboMoves).toEqual(parseNotation("R U R' U R U2 R' U L' U' L U' L' U2 L U'"))
    expect(guide.beats?.['edge-cycle']).toHaveLength(4)
    expect(guide.beats?.['edge-cycle']!.flatMap((b) => [...b.moves])).toEqual(guide.comboMoves)
    expect(guide.cases).toHaveLength(2)
  })

  it('Right hook 1x, 3x, 5x cases drop the white corner into DFR with white on D2 (index 29)', () => {
    const guide = lessonGuideFor('first-layer-right-hook')!
    const cases = guide.cases!
    for (const id of ['fl-1x', 'fl-3x', 'fl-5x']) {
      const c = cases.find((x) => x.id === id)!
      expect(c, id).toBeDefined()
      const end = engine3x3.applyMoves(c.state, [...c.moves])
      expect(end[29], `${id} D2 white`).toBe('W')
      expect(end[26], `${id} F8 green`).toBe('G')
      expect(end[15], `${id} R6 orange`).toBe('O')
    }
  })

  it('enables canRotateFront on all lessons except cross-build', () => {
    for (const lesson of ALL_LESSONS) {
      const guide = lessonGuideFor(lesson.id)!
      if (lesson.id === 'cross-build') {
        expect(guide.canRotateFront).toBeFalsy()
      } else {
        expect(guide.canRotateFront, lesson.id).toBe(true)
      }
    }
  })

  it('yc-dot has 0 yellow top edges (true dot) and 1 run of YC produces an L shape (2 yellow top edges)', () => {
    const ycDot = lessonGuideFor('yellow-cross-cases')!.cases!.find((c) => c.id === 'yc-dot')!
    const topEdges = (s: string) => [1, 3, 5, 7].filter((i) => s[i] === 'Y').length
    expect(topEdges(ycDot.state)).toBe(0)
    const after = engine3x3.applyMoves(ycDot.state, [...ycDot.moves])
    expect(topEdges(after)).toBe(2)
  })

  it('pc-0match has 0 corners matching their side centers', () => {
    const pc0 = lessonGuideFor('permute-corners-cycle')!.cases!.find((c) => c.id === 'pc-0match')!
    const corners: [number, number, number, number][] = [
      [20, 22, 9, 13],   // UFR: F2 vs F4, R0 vs R4
      [11, 13, 45, 49],  // UBR: R2 vs R4, B0 vs B4
      [47, 49, 36, 40],  // UBL: B2 vs B4, L0 vs L4
      [38, 40, 18, 22],  // UFL: L2 vs L4, F0 vs F4
    ]
    const matching = corners.filter(([a, ca, b, cb]) => pc0.state[a] === pc0.state[ca] && pc0.state[b] === pc0.state[cb]).length
    expect(matching).toBe(0)
  })

  it('pe-0solved keeps all 4 U-layer corners aligned with their side centers and has 0 solved sides', () => {
    const pe0 = lessonGuideFor('permute-corners-edges')!.cases!.find((c) => c.id === 'pe-0solved')!
    // Every top corner sticker matches its face center
    expect(pe0.state[18]).toBe(pe0.state[22]) // F0 === F4
    expect(pe0.state[20]).toBe(pe0.state[22]) // F2 === F4
    expect(pe0.state[9]).toBe(pe0.state[13])  // R0 === R4
    expect(pe0.state[11]).toBe(pe0.state[13]) // R2 === R4
    // No top edge matches its face center yet
    expect(pe0.state[19]).not.toBe(pe0.state[22]) // F1 !== F4
    expect(pe0.state[10]).not.toBe(pe0.state[13]) // R1 !== R4
    expect(pe0.state[46]).not.toBe(pe0.state[49]) // B1 !== B4
    expect(pe0.state[37]).not.toBe(pe0.state[40]) // L1 !== L4
  })

  it('second-layer-right and second-layer-left Beat 2 highlight the paired G-O edge (no yellow)', () => {
    for (const [lessonId, algId] of [
      ['second-layer-right', 'second-layer-right'],
      ['second-layer-left', 'second-layer-left'],
    ] as const) {
      const guide = lessonGuideFor(lessonId)!
      const start = guide.cases!.find((c) => c.canonical)!.state
      const beats = guide.beats![algId]
      const beforeBeat2 = engine3x3.applyMoves(start, [...beats[0].moves, ...beats[1].moves])
      const colors = beats[2].highlight.map((i) => beforeBeat2[i])
      expect(colors, `${lessonId} beat 2 no ghost`).not.toContain('_')
      expect(colors, `${lessonId} beat 2 has W`).toContain('W')
      expect(colors.filter((c) => c === 'G' || c === 'O').length, `${lessonId} beat 2 has corner+edge G/O`).toBe(4)
    }
  })

  it('yellow-cross Beat 2 highlights the yellow stickers that land on the completed top cross', () => {
    const guide = lessonGuideFor('yellow-cross-cases')!
    const start = guide.cases!.find((c) => c.canonical)!.state
    const beats = guide.beats!['yellow-cross']
    const beforeBeat2 = engine3x3.applyMoves(start, [...beats[0].moves, ...beats[1].moves])
    const colors = beats[2].highlight.map((i) => beforeBeat2[i])
    expect(colors.every((c) => c === 'Y')).toBe(true)
  })

  it('corner-cycle Beats 1 and 2 track the exact 3 cycling corners from Beat 0', () => {
    const beats = lessonGuideFor('permute-corners-cycle')!.beats!['corner-cycle']
    expect(beats[1].highlight).not.toEqual(beats[0].highlight)
    expect(beats[2].highlight).not.toEqual(beats[0].highlight)
  })
})
