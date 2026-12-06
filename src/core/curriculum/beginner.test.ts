import { describe, expect, it } from 'vitest'
import { engine3x3, SOLVED_3x3 } from '../cube/cube3'
import { invertMoves, parseNotation } from '../cube/moves'
import { beginnerSolver } from '../solver/beginner'
import { cubeTypes, methods } from '../registry'
import { beginnerCurriculum } from './beginner'

describe('beginnerCurriculum', () => {
  it('has the seven stages in order', () => {
    expect(beginnerCurriculum.methodId).toBe('beginner')
    expect(beginnerCurriculum.stages.length).toBe(7)
    expect(beginnerCurriculum.stages.map((s) => s.id)).toEqual(['notation', 'cross', 'first-layer', 'second-layer', 'yellow-cross', 'orient-corners', 'permute-corners'])
    expect(beginnerCurriculum.stages.map((s) => s.order)).toEqual([0, 1, 2, 3, 4, 5, 6])
  })

  it('algorithm moves match their notation', () => {
    for (const stage of beginnerCurriculum.stages) {
      for (const alg of stage.algorithms) expect(parseNotation(alg.notation)).toEqual(alg.moves)
    }
  })

  it('has the exact algorithm notations', () => {
    const all = Object.fromEntries(beginnerCurriculum.stages.flatMap((s) => s.algorithms).map((a) => [a.id, a.notation]))
    expect(all).toEqual({
      'right-hook': "R U R' U'",
      'second-layer-right': "U R U' R' U' F' U F",
      'second-layer-left': "U' F' U F U R U' R'",
      'yellow-cross': "F R U R' U' F'",
      sune: "R U R' U R U2 R'",
      'sune-mirror': "L' U' L U' L' U2 L",
      'corner-cycle': "R' F R' B2 R F' R' B2 R2",
    })
  })

  it('lesson algorithmRefs and challenges exist in their own stage', () => {
    for (const stage of beginnerCurriculum.stages) {
      const ids = stage.algorithms.map((a) => a.id)
      for (const lesson of stage.lessons) {
        for (const ref of lesson.algorithmRefs) expect(ids).toContain(ref)
        if (lesson.challengeAlgorithmId) expect(ids).toContain(lesson.challengeAlgorithmId)
      }
    }
  })

  it('every stage has lessons; notation has no algorithms; algorithm stages have challenges', () => {
    for (const stage of beginnerCurriculum.stages) expect(stage.lessons.length).toBeGreaterThanOrEqual(1)
    expect(beginnerCurriculum.stages[0].algorithms).toEqual([])
    for (const stage of beginnerCurriculum.stages.slice(2)) {
      for (const lesson of stage.lessons) {
        if (lesson.algorithmRefs.length > 0) expect(lesson.challengeAlgorithmId).toBeDefined()
      }
      expect(stage.algorithms.length).toBeGreaterThan(0)
    }
  })

  it('lesson ids are unique', () => {
    const ids = beginnerCurriculum.stages.flatMap((s) => s.lessons.map((l) => l.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('every algorithmRef a solver emits exists in the curriculum', () => {
    const known = new Set(beginnerCurriculum.stages.flatMap((s) => s.algorithms.map((a) => a.id)))
    const seen = new Set<string>()
    for (let i = 0; i < 20; i++) {
      for (const step of beginnerSolver.solve(engine3x3.scramble(20)).steps) {
        if (step.algorithmRef) {
          seen.add(step.algorithmRef)
          expect(known.has(step.algorithmRef)).toBe(true)
        }
      }
    }
    expect(seen.size).toBeGreaterThan(0)
  })
})

describe('sune holds', () => {
  const lone = (state: string, idx: number) => [0, 2, 6, 8].filter((i) => state[i] === 'Y').join() === String(idx)
  it('sune from a lone yellow-up corner at front-left, mirror at front-right, orients and solves', () => {
    for (const [id, idx] of [['sune', 6], ['sune-mirror', 8]] as const) {
      const a = beginnerCurriculum.stages.flatMap((s) => s.algorithms).find((x) => x.id === id)!
      const start = engine3x3.applyMoves(SOLVED_3x3, invertMoves(a.moves))
      expect(lone(start.slice(0, 9), idx)).toBe(true)
      expect(engine3x3.isSolved(engine3x3.applyMoves(start, a.moves))).toBe(true)
    }
  })
})

describe('registry', () => {
  it('registers 3x3 and beginner', () => {
    expect(cubeTypes.get('3x3')).toBe(engine3x3)
    const m = methods.get('beginner')
    expect(m?.strategy.methodId).toBe('beginner')
    expect(m?.curriculum).toBe(beginnerCurriculum)
  })
})

describe('curriculum text', () => {
  it('beginner has English text', () => {
    expect(methods.get('beginner')!.text).toHaveProperty('en')
  })

  it('beginner has English and Vietnamese text', () => {
    expect(Object.keys(methods.get('beginner')!.text).sort()).toEqual(['en', 'vi'])
  })

  it('every stage, lesson and algorithm in the structure has text in every locale', () => {
    const { text } = methods.get('beginner')!
    for (const locale of ['en', 'vi'] as const) {
      for (const stage of beginnerCurriculum.stages) {
        expect(text[locale].stages[stage.id]?.title, `${locale} stage ${stage.id}`).toBeTruthy()
        for (const lesson of stage.lessons) expect(text[locale].lessons[lesson.id]?.title, `${locale} ${lesson.id}`).toBeTruthy()
        for (const alg of stage.algorithms) expect(text[locale].algorithms[alg.id]?.name, `${locale} ${alg.id}`).toBeTruthy()
      }
    }
  })

  it('vi bodies keep every algorithm notation the en body uses, unchanged', () => {
    const { text } = methods.get('beginner')!
    const notations = beginnerCurriculum.stages.flatMap((s) => s.algorithms.map((a) => a.notation))
    let checked = 0
    for (const [id, en] of Object.entries(text.en.lessons)) {
      for (const n of notations) {
        if (!en.body.includes(n)) continue
        checked++
        expect(text.vi.lessons[id].body, `${id}: ${n}`).toContain(n)
      }
    }
    expect(checked).toBeGreaterThan(0)
  })

  it('vi stage title or goal keeps the English key term', () => {
    const { text } = methods.get('beginner')!
    const terms: Record<string, string> = {
      notation: 'notation',
      cross: 'white cross',
      'first-layer': 'first layer',
      'second-layer': 'second layer',
      'yellow-cross': 'yellow cross',
      'orient-corners': 'Sune',
      'permute-corners': 'corner',
    }
    for (const [id, term] of Object.entries(terms)) {
      const { title, goal } = text.vi.stages[id]
      expect(`${title} ${goal}`, id).toContain(term)
    }
  })

  it('vi bodies are not copies of en', () => {
    const { text } = methods.get('beginner')!
    for (const [id, en] of Object.entries(text.en.lessons)) expect(text.vi.lessons[id].body, id).not.toBe(en.body)
  })

  for (const [methodId, method] of methods) {
    for (const [locale, text] of Object.entries(method.text)) {
      it(`${methodId}/${locale} covers exactly the structure ids with non-empty text`, () => {
        const stages = method.curriculum.stages
        const stageIds = stages.map((s) => s.id)
        const lessonIds = stages.flatMap((s) => s.lessons.map((l) => l.id))
        const algIds = stages.flatMap((s) => s.algorithms.map((a) => a.id))
        expect(Object.keys(text.stages).sort()).toEqual([...stageIds].sort())
        expect(Object.keys(text.lessons).sort()).toEqual([...lessonIds].sort())
        expect(Object.keys(text.algorithms).sort()).toEqual([...algIds].sort())
        for (const e of Object.values(text.stages)) expect([e.title, e.goal].every((v) => v.trim().length > 0)).toBe(true)
        for (const e of Object.values(text.lessons)) expect([e.title, e.body].every((v) => v.trim().length > 0)).toBe(true)
        for (const e of Object.values(text.algorithms)) expect([e.name, e.description].every((v) => v.trim().length > 0)).toBe(true)
      })
    }
  }
})
