import { describe, expect, it } from 'vitest'
import { engine3x3, permuteIndices, recolorCubeY, rotateCubeY, SOLVED_3x3 } from './cube3'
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

describe('rotateCubeY', () => {
  it('0 and 4 quarter turns are identity', () => {
    expect(rotateCubeY(SOLVED_3x3, 0)).toBe(SOLVED_3x3)
    expect(rotateCubeY(SOLVED_3x3, 4)).toBe(SOLVED_3x3)
  })

  it('1 quarter turn brings R(orange) to F, B(blue) to R, L(red) to B, F(green) to L while keeping U/D fixed', () => {
    const r = rotateCubeY(SOLVED_3x3, 1)
    expect(r[4]).toBe('Y')   // U center stays yellow
    expect(r[31]).toBe('W')  // D center stays white
    expect(r[22]).toBe('O')  // F center becomes orange
    expect(r[13]).toBe('B')  // R center becomes blue
    expect(r[49]).toBe('R')  // B center becomes red
    expect(r[40]).toBe('G')  // L center becomes green
  })

  it('handles negative quarter turns and masked states with _', () => {
    const masked = '_'.repeat(18) + 'G'.repeat(9) + '_'.repeat(27)
    const r = rotateCubeY(masked, -1)
    expect(r.length).toBe(54)
    expect(r.slice(9, 18)).toBe('G'.repeat(9)) // F rotated counter-clockwise to R
  })
})

describe('recolorCubeY', () => {
  it('cycles side colors G→O→B→R→G in place without moving masked sticker positions', () => {
    const masked = '_'.repeat(7) + 'O' + '_'.repeat(11) + 'G' + '_'.repeat(34)
    const r = recolorCubeY(masked, 1)
    expect(r[7]).toBe('B')  // U7 stays at U7, O → B
    expect(r[19]).toBe('O') // F1 stays at F1, G → O
    expect(r[0]).toBe('_')  // ghosts stay ghost
  })

  it('commutes with applyMoves so algorithms solve recolored setups cleanly', () => {
    const moves = parseNotation("U R U' R' U' F' U F")
    const setup = engine3x3.applyMoves(SOLVED_3x3, invertMoves(moves))
    const solved = engine3x3.applyMoves(recolorCubeY(setup, 1), moves)
    expect(solved).toBe(recolorCubeY(SOLVED_3x3, 1))
  })
})

describe('permuteIndices', () => {
  it('tracks F2 (index 20) through R to U2 (index 2) and back via R\'', () => {
    expect(permuteIndices([20], parseNotation('R'))).toEqual([2])
    expect(permuteIndices([20], parseNotation("R R'"))).toEqual([20])
  })

  it('tracks multiple indices through R U R\' U\' and its inverse back to start', () => {
    const moves = parseNotation("R U R' U'")
    const after = permuteIndices([8, 20, 9], moves)
    expect(permuteIndices(after, invertMoves(moves))).toEqual([8, 20, 9])
  })
})
