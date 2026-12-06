import { describe, expect, it } from 'vitest'
import { engine3x3, SOLVED_3x3 } from '../cube/cube3'
import { parseNotation } from '../cube/moves'
import { crossSolver } from './cross'
import { firstLayerSolver, isFirstLayerSolved } from './firstLayer'
import { isSecondLayerSolved, secondLayerSolver, SECOND_LAYER_ALGS } from './secondLayer'

const toFirstLayer = (s: string) => {
  const a = engine3x3.applyMoves(s, crossSolver.solve(s)!.moves)
  return engine3x3.applyMoves(a, firstLayerSolver.solve(a)!.moves)
}

describe('secondLayerSolver', () => {
  it('has id, goal, note and a known algorithmRef', () => {
    const s = toFirstLayer(engine3x3.scramble())
    const step = secondLayerSolver.solve(s)!
    expect(secondLayerSolver.id).toBe('second-layer')
    expect(['second-layer-right', 'second-layer-left']).toContain(step.algorithmRef)
    expect(step.goal.id).toBe('solver.goal.second-layer')
    expect(step.note?.id).toBe(step.moves.length === 0 ? 'solver.note.second-layer.done' : 'solver.note.second-layer')
  })

  it('solved cube: already done, empty moves', () => {
    expect(isSecondLayerSolved(SOLVED_3x3)).toBe(true)
    expect(secondLayerSolver.solve(SOLVED_3x3)!.moves).toEqual([])
  })

  it('isSecondLayerSolved is false when a middle edge is swapped out', () => {
    const s = engine3x3.applyMoves(SOLVED_3x3, parseNotation("U R U' R' U' F' U F"))
    expect(isFirstLayerSolved(s)).toBe(true)
    expect(isSecondLayerSolved(s)).toBe(false)
  })

  it('every insert algorithm preserves the first layer', () => {
    for (const alg of SECOND_LAYER_ALGS) {
      expect(isFirstLayerSolved(engine3x3.applyMoves(SOLVED_3x3, alg))).toBe(true)
    }
  })

  it('handles a flipped edge in its slot', () => {
    const s = engine3x3.applyMoves(SOLVED_3x3, parseNotation("U R U' R' U' F' U F U R U' R' U' F' U F U R U' R' U' F' U F"))
    const step = secondLayerSolver.solve(s)!
    expect(isSecondLayerSolved(engine3x3.applyMoves(s, step.moves))).toBe(true)
  })

  it('returns null when the first layer is not solved (precondition)', () => {
    const s = engine3x3.applyMoves(SOLVED_3x3, parseNotation('F R'))
    expect(secondLayerSolver.solve(s)).toBeNull()
  })

  it('solves the bottom two layers for 100 random scrambles', () => {
    for (let i = 0; i < 100; i++) {
      const afterFirst = toFirstLayer(engine3x3.scramble(20))
      const step = secondLayerSolver.solve(afterFirst)
      expect(step).not.toBeNull()
      const done = engine3x3.applyMoves(afterFirst, step!.moves)
      expect(isSecondLayerSolved(done)).toBe(true)
      expect(engine3x3.validate(done).ok).toBe(true)
    }
  })
})
