import { describe, expect, it } from 'vitest'
import { engine3x3, SOLVED_3x3 } from './cube3'
import { invertMoves, parseNotation } from './moves'
import type { Move } from './types'

const FACES = ['U', 'D', 'L', 'R', 'F', 'B'] as const
const ALL_MOVES: Move[] = FACES.flatMap((face) =>
  (['', "'", '2'] as const).map((turn) => ({ face, turn })),
)

describe('engine3x3', () => {
  it('has a 54-facelet solved state', () => {
    expect(SOLVED_3x3.length).toBe(54)
    expect(engine3x3.solved).toBe(SOLVED_3x3)
    expect(engine3x3.typeId).toBe('3x3')
  })

  it('empty move list is identity', () => {
    expect(engine3x3.applyMoves(SOLVED_3x3, [])).toBe(SOLVED_3x3)
  })

  it('every move followed by its inverse is identity', () => {
    for (const m of ALL_MOVES) {
      const once = engine3x3.applyMoves(SOLVED_3x3, [m])
      expect(engine3x3.applyMoves(once, invertMoves([m]))).toBe(SOLVED_3x3)
    }
  })

  it('four quarter turns of any face is identity', () => {
    for (const face of FACES) {
      const m: Move = { face, turn: '' }
      expect(engine3x3.applyMoves(SOLVED_3x3, [m, m, m, m])).toBe(SOLVED_3x3)
    }
  })

  it('X2 equals X X', () => {
    for (const face of FACES) {
      expect(engine3x3.applyMoves(SOLVED_3x3, [{ face, turn: '2' }])).toBe(
        engine3x3.applyMoves(SOLVED_3x3, [{ face, turn: '' }, { face, turn: '' }]),
      )
    }
  })

  it("R U R' U' has order 6", () => {
    const sexy = parseNotation("R U R' U'")
    let s = SOLVED_3x3
    for (let i = 0; i < 6; i++) {
      expect(engine3x3.isSolved(s)).toBe(i === 0)
      s = engine3x3.applyMoves(s, sexy)
    }
    expect(s).toBe(SOLVED_3x3)
  })

  it('U turns the front top row to the right-face colors', () => {
    const s = engine3x3.applyMoves(SOLVED_3x3, parseNotation('U'))
    expect(s.slice(18, 21)).toBe('OOO') // F top row (takes R-face orange)
    expect(s.slice(9, 12)).toBe('BBB') // R top row
  })

  it('isSolved', () => {
    expect(engine3x3.isSolved(SOLVED_3x3)).toBe(true)
    expect(engine3x3.isSolved(engine3x3.applyMoves(SOLVED_3x3, parseNotation('R')))).toBe(false)
  })

  it('scramble is 54 long, never solved, default 20', () => {
    const s = engine3x3.scramble(20)
    expect(s.length).toBe(54)
    expect(engine3x3.isSolved(s)).toBe(false)
    expect(engine3x3.scramble().length).toBe(54)
    for (let i = 0; i < 50; i++) expect(engine3x3.isSolved(engine3x3.scramble())).toBe(false)
  })

  it('scramble of length 1 is still not solved', () => {
    for (let i = 0; i < 20; i++) expect(engine3x3.isSolved(engine3x3.scramble(1))).toBe(false)
  })
})
