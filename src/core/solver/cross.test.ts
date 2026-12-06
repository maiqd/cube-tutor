import { describe, expect, it } from 'vitest'
import { engine3x3, SOLVED_3x3 } from '../cube/cube3'
import { parseNotation } from '../cube/moves'
import { crossSolver, isCrossSolved } from './cross'

describe('crossSolver', () => {
  it('has id "cross", no algorithmRef, and a learner-facing goal', () => {
    const step = crossSolver.solve(engine3x3.scramble())!
    expect(crossSolver.id).toBe('cross')
    expect(step.algorithmRef).toBeUndefined()
    expect(step.goal.id).toBe('solver.goal.cross')
    expect(step.note?.id).toBe(step.moves.length === 0 ? 'solver.note.cross.done' : 'solver.note.cross')
  })

  it('solved cube is a cross already: step with empty moves', () => {
    expect(isCrossSolved(SOLVED_3x3)).toBe(true)
    const step = crossSolver.solve(SOLVED_3x3)
    expect(step).not.toBeNull()
    expect(step!.moves).toEqual([])
  })

  it('isCrossSolved is false after a single face turn that breaks it', () => {
    expect(isCrossSolved(engine3x3.applyMoves(SOLVED_3x3, parseNotation('F')))).toBe(false)
    expect(isCrossSolved(engine3x3.applyMoves(SOLVED_3x3, parseNotation('U')))).toBe(true)
  })

  it('solves the cross on 100 random scrambles, quickly and in bounded moves', () => {
    for (let i = 0; i < 100; i++) {
      const state = engine3x3.scramble(20)
      const step = crossSolver.solve(state)
      expect(step).not.toBeNull()
      expect(step!.moves.length).toBeLessThanOrEqual(30)
      expect(isCrossSolved(engine3x3.applyMoves(state, step!.moves))).toBe(true)
    }
  })
})
