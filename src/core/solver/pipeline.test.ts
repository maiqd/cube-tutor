import { describe, it, expect } from 'vitest'
import { runPipeline } from './pipeline'
import type { StageSolver } from './types'
import { engine3x3 } from '../cube/cube3'
import { parseNotation } from '../cube/moves'

const engine = engine3x3
const scrambled = engine.applyMoves(engine.solved, parseNotation("R U R' U'"))

function fake(id: string, notation: string): StageSolver & { moves: ReturnType<typeof parseNotation> } {
  const moves = parseNotation(notation)
  return { id, moves, solve: () => ({ moves, goal: { id: 'solver.goal.cross' } }) }
}
const a = fake('a', 'F R')
const b = fake('b', 'U2 L')

describe('runPipeline', () => {
  it('runs all stages when allowedStages is undefined', () => {
    const sol = runPipeline(scrambled, [a, b], undefined, engine)
    expect(sol.steps.length).toBe(2)
    expect(sol.solvedStages).toBe(2)
    const expected = engine.applyMoves(scrambled, [...a.moves, ...b.moves])
    const final = engine.applyMoves(scrambled, sol.steps.flatMap((s) => s.moves))
    expect(final).toBe(expected)
    expect(sol.solved).toBe(engine.isSolved(expected))
  })

  it('restricts to allowed stages and skips unknown ids', () => {
    const sol = runPipeline(scrambled, [a, b], ['a', 'notation'], engine)
    expect(sol.steps.length).toBe(1)
    expect(sol.solvedStages).toBe(1)
  })

  it('stops when a stage returns null, keeping prior steps', () => {
    const nul: StageSolver = { id: 'n', solve: () => null }
    const sol = runPipeline(scrambled, [a, nul, b], undefined, engine)
    expect(sol.steps.length).toBe(1)
    expect(sol.solvedStages).toBe(1)
  })

  it('returns an error and no steps for an invalid state', () => {
    const chars = engine.solved.split('')
    ;[chars[0], chars[9]] = [chars[9], chars[0]] // swap Y and O stickers
    const bad = chars.join('')
    expect(engine.validate(bad).ok).toBe(false)
    const sol = runPipeline(bad, [a], undefined, engine)
    expect(sol.solved).toBe(false)
    expect(sol.error).toBeTruthy()
    expect(sol.steps).toEqual([])
    expect(sol.solvedStages).toBe(0)
  })
})
