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
})
