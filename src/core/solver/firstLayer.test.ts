import { describe, expect, it } from 'vitest'
import { engine3x3, SOLVED_3x3 } from '../cube/cube3'
import { parseNotation } from '../cube/moves'
import { crossSolver, isCrossSolved } from './cross'
import { homeAt } from './pieces'
import { firstLayerSolver, isFirstLayerSolved, RIGHT_HOOKS } from './firstLayer'

describe('firstLayerSolver', () => {
  it('has id "first-layer", algorithmRef "right-hook", goal and note', () => {
    const s = engine3x3.scramble()
    const afterCross = engine3x3.applyMoves(s, crossSolver.solve(s)!.moves)
    const step = firstLayerSolver.solve(afterCross)!
    expect(firstLayerSolver.id).toBe('first-layer')
    expect(step.algorithmRef).toBe('right-hook')
    expect(step.goal.id).toBe('solver.goal.first-layer')
    expect(step.note?.id).toBe(step.moves.length === 0 ? 'solver.note.first-layer.done' : 'solver.note.first-layer')
  })

  it('solved cube: first layer already done, empty moves', () => {
    expect(isFirstLayerSolved(SOLVED_3x3)).toBe(true)
    expect(firstLayerSolver.solve(SOLVED_3x3)!.moves).toEqual([])
  })

  it('isFirstLayerSolved is false when a corner is twisted via the right-hook', () => {
    const s = engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U R' U'"))
    expect(isFirstLayerSolved(s)).toBe(false)
  })

  it('every slot right-hook preserves the cross and the other three bottom corners', () => {
    RIGHT_HOOKS.forEach((hook, slot) => {
      const s = engine3x3.applyMoves(SOLVED_3x3, hook)
      expect(isCrossSolved(s)).toBe(true)
      const others = [[1, 1], [-1, 1], [-1, -1], [1, -1]].filter((_, c) => c !== slot)
      for (const [x, z] of others) {
        expect(homeAt([x, -1, z]).every((i) => s[i] === SOLVED_3x3[i])).toBe(true)
      }
    })
  })

  it('returns null when the cross is not solved (precondition)', () => {
    const s = engine3x3.applyMoves(SOLVED_3x3, parseNotation('F R'))
    expect(firstLayerSolver.solve(s)).toBeNull()
  })

  it('cross then first layer solves 100 random scrambles and preserves the cross', () => {
    for (let i = 0; i < 100; i++) {
      const state = engine3x3.scramble(20)
      const c = crossSolver.solve(state)!
      const afterCross = engine3x3.applyMoves(state, c.moves)
      expect(isCrossSolved(afterCross)).toBe(true)
      const f = firstLayerSolver.solve(afterCross)
      expect(f).not.toBeNull()
      const done = engine3x3.applyMoves(afterCross, f!.moves)
      expect(isFirstLayerSolved(done)).toBe(true)
      expect(isCrossSolved(done)).toBe(true)
      expect(engine3x3.validate(done).ok).toBe(true)
    }
  })
})
