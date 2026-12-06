import { describe, expect, it } from 'vitest'
import { engine3x3, SOLVED_3x3 } from '../cube/cube3'
import { beginnerSolver } from './beginner'
import { isCrossSolved } from './cross'
import { isFirstLayerSolved } from './firstLayer'

describe('beginnerSolver', () => {
  it('has methodId "beginner"', () => {
    expect(beginnerSolver.methodId).toBe('beginner')
  })

  it('fully solves 100 random scrambles in six steps', () => {
    for (let i = 0; i < 100; i++) {
      const scramble = engine3x3.scramble(20)
      const sol = beginnerSolver.solve(scramble)
      expect(sol.error).toBeUndefined()
      expect(sol.solved).toBe(true)
      expect(sol.solvedStages).toBe(6)
      expect(sol.steps.length).toBe(6)
      const stageIds = ['cross', 'first-layer', 'second-layer', 'yellow-cross', 'orient-corners', 'permute-corners']
      sol.steps.forEach((step, i) => {
        expect(step.goal.id).toBe(`solver.goal.${stageIds[i]}`)
        expect(step.note?.id).toMatch(new RegExp(`^solver\\.note\\.${stageIds[i]}(\\.done)?$`))
      })
      expect(engine3x3.applyMoves(scramble, sol.steps.flatMap((s) => s.moves))).toBe(SOLVED_3x3)
    }
  })

  it('solved cube: six empty steps, solved', () => {
    const sol = beginnerSolver.solve(SOLVED_3x3)
    expect(sol.solved).toBe(true)
    expect(sol.solvedStages).toBe(6)
    expect(sol.steps.every((s) => s.moves.length === 0)).toBe(true)
  })

  it('partial: only the learned stages are solved, never a full spoiler', () => {
    for (let i = 0; i < 10; i++) {
      const scramble = engine3x3.scramble(20)
      const sol = beginnerSolver.solve(scramble, { allowedStages: ['cross', 'first-layer'] })
      expect(sol.error).toBeUndefined()
      expect(sol.solved).toBe(false)
      expect(sol.solvedStages).toBe(2)
      expect(sol.steps.length).toBe(2)
      const end = engine3x3.applyMoves(scramble, sol.steps.flatMap((s) => s.moves))
      expect(isCrossSolved(end)).toBe(true)
      expect(isFirstLayerSolved(end)).toBe(true)
    }
  })

  it('partial: a skipped middle stage stops the pipeline instead of erroring', () => {
    const scramble = engine3x3.scramble(20)
    const sol = beginnerSolver.solve(scramble, { allowedStages: ['cross', 'yellow-cross'] })
    expect(sol.error).toBeUndefined()
    expect(sol.solvedStages).toBe(1)
  })

  it('invalid: two stickers swapped gives an error and no steps', () => {
    const chars = SOLVED_3x3.split('')
    ;[chars[1], chars[10]] = [chars[10], chars[1]] // flip the UR edge in place
    const bad = chars.join('')
    const sol = beginnerSolver.solve(bad)
    expect(sol.solved).toBe(false)
    expect(sol.error).toBeTruthy()
    expect(sol.steps).toEqual([])
    expect(sol.solvedStages).toBe(0)
  })
})
