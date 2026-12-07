import type { Msg } from '../../core/messages'
import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { parseNotation } from '../../core/cube/moves'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import {
  celebration,
  learnedSolverStages,
  normalizeTyped,
  parseTyped,
  runSolve,
  solveState,
  SOLVER_STAGE_IDS,
} from './solveFlow'

const ALL = beginnerCurriculum.stages.map((s) => s.id) // includes 'notation', which is not a solver stage
const SCRAMBLE = "R U F' D2 L B' U2 R' F L2 D' B"
const scrambled = engine3x3.applyMoves(SOLVED_3x3, parseNotation(SCRAMBLE))
const finalState = (start: string, steps: { moves: Parameters<typeof engine3x3.applyMoves>[1] }[]) =>
  steps.reduce((s, st) => engine3x3.applyMoves(s, st.moves), start)

/** Swap two stickers of different colors on different pieces: no sequence of turns can reach this. */
function impossibleState(): string {
  const a = 9 // R face, top-left (a corner sticker, orange)
  const b = 19 // F face, top-middle (an edge sticker, green)
  const s = SOLVED_3x3.split('')
  ;[s[a], s[b]] = [s[b], s[a]]
  return s.join('')
}

describe('runSolve: scramble mode', () => {
  test('all stages learned → ok, fully solved; the returned state is a real scramble', () => {
    const r = runSolve({ mode: 'scramble' }, ALL)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.solution.solved).toBe(true)
    expect(r.solution.solvedStages).toBe(6)
    expect(r.state).not.toBe(SOLVED_3x3)
    expect(finalState(r.state, r.solution.steps)).toBe(SOLVED_3x3)
  })
})

describe('runSolve: typed mode', () => {
  test('valid text → ok, and the state is the text applied to a solved cube', () => {
    const r = runSolve({ mode: 'typed', text: 'R U R' }, ALL)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation('R U R')))
    expect(r.solution.solved).toBe(true)
  })

  test("bad token → ok:false with a friendly error naming the token, never a throw", () => {
    let r: ReturnType<typeof runSolve> | undefined
    expect(() => (r = runSolve({ mode: 'typed', text: 'zzz' }, ALL))).not.toThrow()
    expect(r!.ok).toBe(false)
    if (r!.ok) return
    expect(r!.error).toEqual({ id: 'practice.error.badToken', params: { token: 'zzz' } })
  })

  test('reports the first offending token as the learner typed it', () => {
    const r = parseTyped("R U x2 F q")
    expect(r).toEqual({ ok: false, error: { id: 'practice.error.badToken', params: { token: 'x2' } }, token: 'x2' })
    const q = parseTyped('r u Q')
    expect(q).toMatchObject({ ok: false, error: { id: 'practice.error.badToken', params: { token: 'Q' } } })
  })

  test("whitespace-only or empty → empty-scramble message", () => {
    expect(runSolve({ mode: 'typed', text: '   ' }, ALL)).toEqual({ ok: false, error: { id: 'practice.error.empty' } })
    expect(runSolve({ mode: 'typed', text: '' }, ALL)).toEqual({ ok: false, error: { id: 'practice.error.empty' } })
    expect(runSolve({ mode: 'typed', text: '\n\t ' }, ALL)).toEqual({ ok: false, error: { id: 'practice.error.empty' } })
  })

  test('case-insensitive: lowercase input is normalized before parsing', () => {
    const r = runSolve({ mode: 'typed', text: "r u r' f2" }, ALL)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U R' F2")))
  })

  test('typographic apostrophes (’ ′ ‘) are accepted as primes', () => {
    expect(normalizeTyped('r’ u′ f‘')).toBe("R' U' F'")
    const r = runSolve({ mode: 'typed', text: 'R’ U′' }, ALL)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R' U'")))
  })
})

describe('runSolve: twisted mode', () => {
  test('uses the current cube state', () => {
    const r = runSolve({ mode: 'twisted' }, ALL, scrambled)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state).toBe(scrambled)
    expect(r.solution.solved).toBe(true)
    expect(finalState(scrambled, r.solution.steps)).toBe(SOLVED_3x3)
  })

  test('without a current cube → friendly error, no throw', () => {
    const r = runSolve({ mode: 'twisted' }, ALL)
    expect(r.ok).toBe(false)
  })
})

describe('invariant 1: impossible states (test seam: twisted mode current state / solveState)', () => {
  test('two different-colored stickers swapped → ok:false with the friendly solver error', () => {
    const bad = impossibleState()
    const v = engine3x3.validate(bad)
    expect(v.ok).toBe(false)
    const reason = (v as { ok: false; reason: Msg }).reason
    expect(reason.id).toBe('validate.cornerColors') // two different-colored stickers swapped: not a real corner
    expect(runSolve({ mode: 'twisted' }, ALL, bad)).toEqual({ ok: false, error: reason })
    expect(solveState(bad, ALL)).toEqual({ ok: false, error: reason })
  })

  test("a single flipped edge (same piece, two stickers swapped) → can't be solved by turning", () => {
    const s = SOLVED_3x3.split('')
    ;[s[7], s[19]] = [s[19], s[7]] // U-F edge flipped in place
    const r = solveState(s.join(''), ALL)
    expect(r).toEqual({ ok: false, error: { id: 'validate.edgeFlip' } })
  })
})

describe('invariant 1: each validation reason reaches the learner through solveState', () => {
  test('a corner twisted in place → validate.cornerTwist', () => {
    const s = SOLVED_3x3.split('')
    ;[s[8], s[9], s[20]] = [s[9], s[20], s[8]] // URF corner rotated: U, R, F stickers cycled
    const bad = s.join('')
    expect(engine3x3.validate(bad)).toMatchObject({ ok: false, reason: { id: 'validate.cornerTwist' } })
    const r = solveState(bad, ALL)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.error.id).toBe('validate.cornerTwist')
  })

  test('two whole edge pieces swapped → validate.swap', () => {
    const s = SOLVED_3x3.split('')
    ;[s[7], s[5]] = [s[5], s[7]] // U-F and U-R edges swap places, keeping their orientation
    ;[s[19], s[10]] = [s[10], s[19]]
    const bad = s.join('')
    expect(engine3x3.validate(bad)).toMatchObject({ ok: false, reason: { id: 'validate.swap' } })
    const r = solveState(bad, ALL)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.error.id).toBe('validate.swap')
    expect(solveState(bad, [])).toEqual(r) // even before anything is learned
  })
})

describe('partial learning (invariant 3)', () => {
  test("learned ['cross'] → ok, solvedStages 1, exactly one step", () => {
    const r = runSolve({ mode: 'twisted' }, ['cross'], scrambled)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.solution.solvedStages).toBe(1)
    expect(r.solution.steps).toHaveLength(1)
    expect(r.solution.solved).toBe(false)
  })

  test('learnedSolverStages drops non-solver ids (notation) and keeps solving order', () => {
    expect(learnedSolverStages(['notation'])).toEqual([])
    expect(learnedSolverStages(['second-layer', 'notation', 'cross', 'first-layer'])).toEqual(['cross', 'first-layer', 'second-layer'])
    expect(learnedSolverStages(ALL)).toEqual(SOLVER_STAGE_IDS)
    expect(SOLVER_STAGE_IDS).toHaveLength(6)
  })

  test('celebration wording follows the last stage actually solved', () => {
    const at = (learned: string[]) => {
      const r = runSolve({ mode: 'twisted' }, learned, scrambled)
      if (!r.ok) throw new Error(r.error.id)
      return celebration(r.solution, learned)
    }
    expect(at(['cross'])).toEqual({ id: 'celebration.cross' })
    expect(at(['notation', 'cross', 'first-layer'])).toEqual({ id: 'celebration.first-layer' })
    expect(at(['cross', 'first-layer', 'second-layer'])).toEqual({ id: 'celebration.second-layer' })
    expect(at(SOLVER_STAGE_IDS.slice(0, 4))).toEqual({ id: 'celebration.yellow-cross' })
    expect(at(SOLVER_STAGE_IDS.slice(0, 5))).toEqual({ id: 'celebration.orient-corners' })
    expect(at(ALL)).toBeNull() // fully solved: no "keep going" banner
  })

  test('no celebration when nothing was solved', () => {
    expect(celebration({ solved: false, steps: [], solvedStages: 0 }, ['first-layer'])).toBeNull()
  })
})

describe('runSolve: painted mode', () => {
  test('a painted scramble solves', () => {
    const r = runSolve({ mode: 'painted', state: scrambled }, ALL)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.solution.solved).toBe(true)
    expect(finalState(r.state, r.solution.steps)).toBe(SOLVED_3x3)
  })

  test('no complete state yet → paintFirst error', () => {
    const r = runSolve({ mode: 'painted', state: null }, ALL)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.id).toBe('practice.error.paintFirst')
  })

  test('an impossible painted state is refused', () => {
    expect(runSolve({ mode: 'painted', state: impossibleState() }, ALL).ok).toBe(false)
  })
})
