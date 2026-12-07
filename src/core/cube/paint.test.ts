import { engine3x3, SOLVED_3x3 } from './cube3'
import { colorCounts, emptyPaint, isCenter, paintFromState, paintSticker, toCubeState, unpainted } from './paint'

describe('paint model', () => {
  test('emptyPaint has only the six centers filled', () => {
    const p = emptyPaint()
    expect(p).toHaveLength(54)
    expect([4, 13, 22, 31, 40, 49].map((i) => p[i])).toEqual(['Y', 'O', 'G', 'W', 'R', 'B'])
    expect(unpainted(p)).toBe(48)
    expect([4, 13, 22, 31, 40, 49].every(isCenter)).toBe(true)
    expect(isCenter(0)).toBe(false)
  })

  test('centers are locked', () => {
    const p = emptyPaint()
    expect(paintSticker(p, 4, 'W')).toEqual(p)
  })

  test('paintSticker is immutable and repainting updates counts', () => {
    const p = emptyPaint()
    const a = paintSticker(p, 0, 'R')
    expect(p[0]).toBeNull()
    expect(a[0]).toBe('R')
    expect(colorCounts(a).R).toBe(2)
    const b = paintSticker(a, 0, 'G')
    expect(colorCounts(b).R).toBe(1)
    expect(colorCounts(b).G).toBe(2)
    expect(unpainted(b)).toBe(47)
  })

  test('toCubeState is null while incomplete', () => {
    expect(toCubeState(emptyPaint())).toBeNull()
  })

  test('round-trips solved and scrambled states', () => {
    expect(toCubeState(paintFromState(SOLVED_3x3))).toBe(SOLVED_3x3)
    const s = engine3x3.scramble()
    expect(toCubeState(paintFromState(s))).toBe(s)
  })
})
