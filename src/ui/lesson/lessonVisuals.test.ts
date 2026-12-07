import { STICKER_COLORS } from '../scene/cubeGeometry'
import { GHOST } from '../StickerDiagram'
import { DAISY_STEPS, lessonVisuals } from './lessonVisuals'

const VALID_CHARS = new Set([GHOST, ...Object.keys(STICKER_COLORS)])

const LESSONS_WITH_SETUP = [
  'first-layer-right-hook',
  'second-layer-right',
  'second-layer-left',
  'yellow-cross-cases',
  'orient-corners-sune',
  'orient-corners-mirror',
  'permute-corners-cycle',
] as const

const ALL_GUIDED_LESSONS = [...LESSONS_WITH_SETUP, 'permute-corners-edges'] as const

describe('DAISY_STEPS', () => {
  test('has 3 visual steps with valid 54-char states and non-ghost highlights', () => {
    expect(DAISY_STEPS.map((s) => s.id)).toEqual(['daisy-top', 'daisy-match', 'daisy-drop'])
    for (const step of DAISY_STEPS) {
      expect(step.state).toHaveLength(54)
      for (const ch of step.state) expect(VALID_CHARS.has(ch), `${step.id} char ${ch}`).toBe(true)
      expect(step.highlight?.length).toBeGreaterThan(0)
      for (const idx of step.highlight ?? []) {
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(idx).toBeLessThan(54)
        expect(step.state[idx], `${step.id}[${idx}]`).not.toBe(GHOST)
      }
    }
  })

  test('step 1 shows 4 white edges on U around the yellow center', () => {
    const top = DAISY_STEPS[0].state
    expect(top[4]).toBe('Y')
    for (const i of [1, 3, 5, 7]) expect(top[i]).toBe('W')
  })

  test('step 2 shows a top white edge matching the front green center', () => {
    const match = DAISY_STEPS[1].state
    expect(match[7]).toBe('W') // U7
    expect(match[18 + 1]).toBe('G') // F1
    expect(match[18 + 4]).toBe('G') // F4
  })

  test('step 3 shows the white-green edge dropped to the bottom face', () => {
    const drop = DAISY_STEPS[2].state
    expect(drop[27 + 1]).toBe('W') // D1
    expect(drop[18 + 7]).toBe('G') // F7
    expect(drop[18 + 4]).toBe('G') // F4
  })
})

describe('lessonVisuals', () => {
  test('every lesson from first-layer onward has valid diagrams and an expected-result goal card', () => {
    for (const lessonId of ALL_GUIDED_LESSONS) {
      const cards = lessonVisuals(lessonId)
      expect(cards.length, lessonId).toBeGreaterThan(0)
      expect(cards.some((c) => c.kind === 'goal'), `${lessonId} goal`).toBe(true)
      for (const card of cards) {
        expect(card.state, `${lessonId}/${card.id}`).toHaveLength(54)
        for (const ch of card.state) expect(VALID_CHARS.has(ch), `${lessonId}/${card.id} char ${ch}`).toBe(true)
        for (const idx of card.highlight ?? []) {
          expect(idx).toBeGreaterThanOrEqual(0)
          expect(idx).toBeLessThan(54)
          expect(card.state[idx], `${lessonId}/${card.id}[${idx}]`).not.toBe(GHOST)
        }
      }
    }
  })

  test('every algorithm lesson has at least one setup step card', () => {
    for (const lessonId of LESSONS_WITH_SETUP) {
      const cards = lessonVisuals(lessonId)
      expect(cards.some((c) => c.kind === 'step'), `${lessonId} step`).toBe(true)
    }
  })

  test('second-layer-right setup shows front green matching front center and top orange matching right center', () => {
    const step = lessonVisuals('second-layer-right').find((c) => c.kind === 'step')!
    expect(step.state[18 + 1]).toBe('G') // F1
    expect(step.state[18 + 4]).toBe('G') // F4
    expect(step.state[7]).toBe('O') // U7
    expect(step.state[9 + 4]).toBe('O') // R4
  })

  test('yellow-cross-cases shows dot, L, line, and goal cross', () => {
    const cards = lessonVisuals('yellow-cross-cases')
    expect(cards.map((c) => c.id)).toEqual(['yc-dot', 'yc-l', 'yc-line', 'yc-goal'])
    expect(cards[0].state.slice(0, 9)).toBe('____Y____')
    expect(cards[1].state.slice(0, 9)).toBe('_Y_YY____')
    expect(cards[2].state.slice(0, 9)).toBe('___YYY___')
  })
})
