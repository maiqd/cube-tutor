import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { parseNotation } from '../../core/cube/moves'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Algorithm } from '../../core/curriculum/types'
import { checkTryIt, expectedStateAfter, setupStateFor } from './tryIt'
import { goalStateFor } from './lessonVisuals'
import { stageDiagram } from '../path/stageDiagrams'

const allAlgorithms = beginnerCurriculum.stages.flatMap((s) => s.algorithms)
const rightHook = allAlgorithms.find((a) => a.id === 'right-hook')!

test('expectedStateAfter applies the algorithm moves to the start state', () => {
  expect(expectedStateAfter(rightHook, SOLVED_3x3)).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U R' U'")))
})

test('expectedStateAfter honours a non-solved start state', () => {
  const from = engine3x3.applyMoves(SOLVED_3x3, parseNotation('F2 D'))
  expect(expectedStateAfter(rightHook, from)).toBe(engine3x3.applyMoves(from, rightHook.moves))
})

test.each(allAlgorithms.map((a) => [a.id, a] as const))('checkTryIt(%s) passes for the exact sequence', (_id, algo) => {
  expect(checkTryIt(engine3x3.applyMoves(SOLVED_3x3, algo.moves), algo)).toBe(true)
})

test.each(allAlgorithms.map((a) => [a.id, a] as const))('checkTryIt(%s) fails on an untouched solved cube', (_id, algo) => {
  expect(checkTryIt(SOLVED_3x3, algo)).toBe(false)
})

test('checkTryIt uses state equality: an equivalent sequence passes', () => {
  // R U R' U' done as R U R' U U U, and with a cancelling pair inserted.
  expect(checkTryIt(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U R' U U U")), rightHook)).toBe(true)
  expect(checkTryIt(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U R' F F' U'")), rightHook)).toBe(true)
})

test('checkTryIt fails for a wrong sequence', () => {
  expect(checkTryIt(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U R' U")), rightHook)).toBe(false)
})

test('checkTryIt handles an identity algorithm', () => {
  const identity: Algorithm = { id: 'id', notation: "R R'", moves: parseNotation("R R'") }
  expect(checkTryIt(SOLVED_3x3, identity)).toBe(true)
})

test.each(allAlgorithms.map((a) => [a.id, a] as const))('setupStateFor(%s) is solved by applying the algorithm', (_id, algo) => {
  const setup = setupStateFor(algo)
  expect(setup).not.toBe(SOLVED_3x3)
  expect(engine3x3.applyMoves(setup, algo.moves)).toBe(SOLVED_3x3)
  expect(checkTryIt(SOLVED_3x3, algo, setup)).toBe(true)
  expect(checkTryIt(setup, algo, setup)).toBe(false)
})

test('setupStateFor respects a stage-masked goal state so Play lands on the expected stage result', () => {
  const yellowCross = allAlgorithms.find((a) => a.id === 'yellow-cross')!
  const goal = stageDiagram('yellow-cross')!.state
  const setup = setupStateFor(yellowCross, goal)
  expect(setup).not.toBe(goal)
  expect(engine3x3.applyMoves(setup, yellowCross.moves)).toBe(goal)
  expect(checkTryIt(goal, yellowCross, setup)).toBe(true)
})

test('checkTryIt matches visible stickers so invisible turns on greyed-out layers never fail a solved stage', () => {
  const goal = goalStateFor('first-layer-right-hook')
  const setup = setupStateFor(rightHook, goal)
  // Both R U R' and R U R' U look 100% identical to R U R' U' when the top layer is greyed out.
  expect(checkTryIt(engine3x3.applyMoves(setup, parseNotation("R U R'")), rightHook, setup)).toBe(true)
  expect(checkTryIt(engine3x3.applyMoves(setup, parseNotation("R U R' U")), rightHook, setup)).toBe(true)
  // A genuinely incomplete sequence still fails.
  expect(checkTryIt(engine3x3.applyMoves(setup, parseNotation('R U')), rightHook, setup)).toBe(false)
})
