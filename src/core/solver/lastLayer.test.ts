import { describe, expect, it } from 'vitest'
import { engine3x3, SOLVED_3x3 } from '../cube/cube3'
import { parseNotation } from '../cube/moves'
import type { CubeState, Move } from '../cube/types'
import { crossSolver } from './cross'
import { firstLayerSolver } from './firstLayer'
import { isSecondLayerSolved, secondLayerSolver } from './secondLayer'
import { isYellowCrossSolved, YELLOW_CROSS_MOVES, yellowCrossSolver } from './yellowCross'
import { isLastLayerOriented, orientCornersSolver, SUNE, SUNE_MIRROR } from './orientCorners'
import { CORNER_CYCLE, EDGE_CYCLE, permuteCornersSolver, TAUGHT_CORNER_CYCLE } from './permuteCorners'

const apply = (s: CubeState, moves: Move[]) => engine3x3.applyMoves(s, moves)

/** Scramble, then run cross + first layer + second layer: the first two layers are solved. */
const toF2L = (s: CubeState) => {
  for (const stage of [crossSolver, firstLayerSolver, secondLayerSolver]) s = apply(s, stage.solve(s)!.moves)
  return s
}

/** Indices of every facelet outside the top (U) layer: D face plus rows 2-3 of each side face. */
const BOTTOM_TWO_LAYERS = Array.from({ length: 54 }, (_, i) => i).filter((i) => {
  const face = Math.floor(i / 9)
  if (face === 0) return false // U
  if (face === 3) return true // D
  return i % 9 >= 3
})
const sameBottom = (a: CubeState, b: CubeState) => BOTTOM_TWO_LAYERS.every((i) => a[i] === b[i])

const U_EDGES = [1, 3, 5, 7]
const yellowEdgesUp = (s: CubeState) => U_EDGES.filter((i) => s[i] === 'Y')
const edgeCase = (s: CubeState) => {
  const up = yellowEdgesUp(s)
  if (up.length === 4) return 'cross'
  if (up.length === 0) return 'dot'
  // opposite pairs: 1/7 (back/front), 3/5 (left/right)
  return (up[0] === 1 && up[1] === 7) || (up[0] === 3 && up[1] === 5) ? 'line' : 'L'
}

/** Random last-layer states: F2L solved, top layer mixed with F2L-preserving algorithms and U turns. */
const LL_OPS = [parseNotation('U'), parseNotation("F R U R' U' F'"), parseNotation("R U R' U R U2 R'"), parseNotation("R U' R U R U R U' R' U' R2")]
function randomLastLayer(): CubeState {
  let s = SOLVED_3x3
  for (let i = 0; i < 12; i++) s = apply(s, LL_OPS[Math.floor(Math.random() * LL_OPS.length)])
  return s
}

describe('Step 1 de-risk: F R U R\' U\' F\'', () => {
  it('leaves the first two layers untouched on F2L-solved states', () => {
    for (let i = 0; i < 20; i++) {
      const f2l = toF2L(engine3x3.scramble(20))
      expect(isSecondLayerSolved(f2l)).toBe(true)
      const after = apply(f2l, parseNotation("F R U R' U' F'"))
      expect(sameBottom(f2l, after)).toBe(true)
      expect(isSecondLayerSolved(after)).toBe(true)
    }
  })
})

describe('yellowCrossSolver', () => {
  it('uses the taught algorithm', () => {
    expect(yellowCrossSolver.id).toBe('yellow-cross')
    expect(YELLOW_CROSS_MOVES).toEqual(parseNotation("F R U R' U' F'"))
  })

  it('solved cube: already done, empty moves, still a teaching step', () => {
    expect(isYellowCrossSolved(SOLVED_3x3)).toBe(true)
    const step = yellowCrossSolver.solve(SOLVED_3x3)!
    expect(step.moves).toEqual([])
    expect(step.algorithmRef).toBe('yellow-cross')
    expect(step.goal.id).toBe('solver.goal.yellow-cross')
    expect(step.note?.id).toBe(step.moves.length === 0 ? 'solver.note.yellow-cross.done' : 'solver.note.yellow-cross')
  })

  it('returns null when the first two layers are not solved (precondition)', () => {
    expect(yellowCrossSolver.solve(apply(SOLVED_3x3, parseNotation('F R')))).toBeNull()
  })

  it('solves every case (dot, L, line, cross) without disturbing the first two layers', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const s = randomLastLayer()
      seen.add(edgeCase(s))
      const step = yellowCrossSolver.solve(s)!
      expect(step).not.toBeNull()
      expect(step.algorithmRef).toBe('yellow-cross')
      const done = apply(s, step.moves)
      expect(isYellowCrossSolved(done)).toBe(true)
      expect(sameBottom(s, done)).toBe(true)
    }
    expect([...seen].sort()).toEqual(['L', 'cross', 'dot', 'line'])
  })

  it('the note is accurate: dot -> L or line, back-left L -> line, left-right line -> cross', () => {
    const backLeftL = (s: CubeState) => yellowEdgesUp(s).join() === '1,3'
    const leftRightLine = (s: CubeState) => yellowEdgesUp(s).join() === '3,5'
    for (let i = 0; i < 200; i++) {
      const s = randomLastLayer()
      const after = apply(s, YELLOW_CROSS_MOVES)
      if (edgeCase(s) === 'dot') expect(['L', 'line']).toContain(edgeCase(after))
      if (backLeftL(s)) expect(leftRightLine(after)).toBe(true)
      if (leftRightLine(s)) expect(edgeCase(after)).toBe('cross')
    }
  })

  it('solves the yellow cross after real scrambles', () => {
    for (let i = 0; i < 20; i++) {
      const s = toF2L(engine3x3.scramble(20))
      expect(isYellowCrossSolved(apply(s, yellowCrossSolver.solve(s)!.moves))).toBe(true)
    }
  })
})

describe('orientCornersSolver', () => {
  it('sune and sune-mirror keep the first two layers and the yellow cross', () => {
    for (const alg of [SUNE, SUNE_MIRROR]) {
      const s = apply(SOLVED_3x3, alg)
      expect(sameBottom(SOLVED_3x3, s)).toBe(true)
      expect(isYellowCrossSolved(s)).toBe(true)
    }
    expect(SUNE).toEqual(parseNotation("R U R' U R U2 R'"))
  })

  it('solved cube: already done, empty moves', () => {
    expect(orientCornersSolver.id).toBe('orient-corners')
    expect(isLastLayerOriented(SOLVED_3x3)).toBe(true)
    const step = orientCornersSolver.solve(SOLVED_3x3)!
    expect(step.moves).toEqual([])
    expect(['sune', 'sune-mirror']).toContain(step.algorithmRef)
  })

  it('returns null when the yellow cross is not made (precondition)', () => {
    const s = apply(SOLVED_3x3, parseNotation("F R U R' U' F'"))
    expect(isYellowCrossSolved(s)).toBe(false)
    expect(orientCornersSolver.solve(s)).toBeNull()
  })

  it('the note is accurate: one corner up is one sune (front left) or mirror (front right) away; none or two reach one', () => {
    const cornersUp = (s: CubeState) => [0, 2, 6, 8].filter((i) => s[i] === 'Y')
    const turns = ['', 'U', 'U2', "U'"].map((t) => parseNotation(t))
    for (let i = 0; i < 200; i++) {
      let s = randomLastLayer()
      s = apply(s, yellowCrossSolver.solve(s)!.moves)
      const up = cornersUp(s).length
      if (up === 1) {
        const fixed = turns.some((t) => {
          const held = apply(s, t)
          return (held[6] === 'Y' && isLastLayerOriented(apply(held, SUNE))) || (held[8] === 'Y' && isLastLayerOriented(apply(held, SUNE_MIRROR)))
        })
        expect(fixed).toBe(true)
      } else if (up !== 4) {
        const reachesOne = turns.some((t) => [SUNE, SUNE_MIRROR].some((alg) => cornersUp(apply(apply(s, t), alg)).length === 1))
        expect(reachesOne).toBe(true)
      }
    }
  })

  it('turns the whole top face yellow from any yellow-cross state', () => {
    for (let i = 0; i < 200; i++) {
      let s = randomLastLayer()
      s = apply(s, yellowCrossSolver.solve(s)!.moves)
      const step = orientCornersSolver.solve(s)!
      expect(step).not.toBeNull()
      expect(['sune', 'sune-mirror']).toContain(step.algorithmRef)
      expect(step.goal.id).toBe('solver.goal.orient-corners')
      expect(step.note?.id).toBe(step.moves.length === 0 ? 'solver.note.orient-corners.done' : 'solver.note.orient-corners')
      const done = apply(s, step.moves)
      expect(isLastLayerOriented(done)).toBe(true)
      expect(sameBottom(s, done)).toBe(true)
    }
  })
})

describe('permuteCornersSolver', () => {
  it('corner-cycle is a pure corner 3-cycle that preserves corner orientation', () => {
    for (let i = 0; i < 50; i++) {
      let s = randomLastLayer()
      s = apply(s, yellowCrossSolver.solve(s)!.moves)
      s = apply(s, orientCornersSolver.solve(s)!.moves)
      const after = apply(s, CORNER_CYCLE)
      expect(isLastLayerOriented(after)).toBe(true) // every yellow sticker still faces up
      expect(sameBottom(s, after)).toBe(true)
    }
    // pure corner 3-cycle: from solved exactly three top corners move and no edge moves
    const after = apply(SOLVED_3x3, CORNER_CYCLE)
    const changedEdges = [1, 3, 5, 7, 10, 19, 37, 46].filter((i) => after[i] !== SOLVED_3x3[i])
    expect(changedEdges).toEqual([])
    const sideCorners = [[9, 20], [11, 45], [18, 38], [36, 47]] // URF, UBR, UFL, ULB side stickers (R/F, R/B, F/L, L/B)
    expect(sideCorners.filter(([a, b]) => after[a] !== SOLVED_3x3[a] || after[b] !== SOLVED_3x3[b]).length).toBe(3)
  })

  it("the taught spelling U R U' L' U R' U' L twists corners, so the stage uses a variant (R3)", () => {
    expect(TAUGHT_CORNER_CYCLE).toEqual(parseNotation("U R U' L' U R' U' L"))
    expect(isLastLayerOriented(apply(SOLVED_3x3, TAUGHT_CORNER_CYCLE))).toBe(false)
    expect(isLastLayerOriented(apply(SOLVED_3x3, CORNER_CYCLE))).toBe(true)
  })

  it('edge-cycle (sune, U, mirror sune, U\') moves exactly three top edges and nothing else', () => {
    const after = apply(SOLVED_3x3, EDGE_CYCLE)
    const changed = Array.from({ length: 54 }, (_, i) => i).filter((i) => after[i] !== SOLVED_3x3[i])
    expect(changed).toEqual([10, 19, 37]) // R, F, L top edge side stickers; yellow stays up
  })

  it('solved cube: already done, empty moves', () => {
    expect(permuteCornersSolver.id).toBe('permute-corners')
    const step = permuteCornersSolver.solve(SOLVED_3x3)!
    expect(step.moves).toEqual([])
    expect(step.algorithmRef).toBe('corner-cycle')
  })

  it('returns null when the top face is not all yellow (precondition)', () => {
    expect(permuteCornersSolver.solve(apply(SOLVED_3x3, parseNotation("R U R' U R U2 R'")))).toBeNull()
  })

  it('finishes the cube from any oriented last layer', () => {
    for (let i = 0; i < 200; i++) {
      let s = randomLastLayer()
      s = apply(s, yellowCrossSolver.solve(s)!.moves)
      s = apply(s, orientCornersSolver.solve(s)!.moves)
      const step = permuteCornersSolver.solve(s)!
      expect(step).not.toBeNull()
      expect(step.algorithmRef).toBe('corner-cycle')
      expect(step.goal.id).toBe('solver.goal.permute-corners')
      expect(step.note?.id).toBe(step.moves.length === 0 ? 'solver.note.permute-corners.done' : 'solver.note.permute-corners')
      expect(apply(s, step.moves)).toBe(SOLVED_3x3)
    }
  })
})
