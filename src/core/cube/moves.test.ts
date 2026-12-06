import { describe, expect, test } from 'vitest'
import {
  NotationError,
  formatMoves,
  invertMove,
  invertMoves,
  parseNotation,
} from './moves'

describe('parseNotation', () => {
  test('parses a multi-move sequence', () => {
    expect(parseNotation("R U R' F2")).toEqual([
      { face: 'R', turn: '' },
      { face: 'U', turn: '' },
      { face: 'R', turn: "'" },
      { face: 'F', turn: '2' },
    ])
  })

  test('empty input yields an empty array', () => {
    expect(parseNotation('')).toEqual([])
  })

  test('an unknown face throws NotationError', () => {
    expect(() => parseNotation('X')).toThrow(NotationError)
    expect.assertions(2)
    try {
      parseNotation('X')
    } catch (e) {
      expect(e).toMatchObject({ id: 'notation.invalid', params: { token: 'X' } })
    }
  })

  test("a double modifier throws NotationError (\"R''\")", () => {
    expect(() => parseNotation("R''")).toThrow(NotationError)
  })

  test('parses a single half turn', () => {
    expect(parseNotation('U2')).toEqual([{ face: 'U', turn: '2' }])
  })
})

describe('formatMoves', () => {
  test('formats a round trip back to the original notation', () => {
    expect(formatMoves(parseNotation("R U' F2"))).toBe("R U' F2")
  })
})

describe('invertMoves', () => {
  test('reverses order and inverts each move', () => {
    expect(invertMoves(parseNotation('R U'))).toEqual(parseNotation("U' R'"))
  })
})

describe('invertMove', () => {
  test('a half turn is unchanged', () => {
    expect(invertMove({ face: 'R', turn: '2' })).toEqual({ face: 'R', turn: '2' })
  })
})
