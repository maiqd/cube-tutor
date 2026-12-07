import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { NotationError, parseNotation } from '../../core/cube/moves'
import type { CubeState, Move } from '../../core/cube/types'
import { msg, type Msg } from '../../core/messages'
import { BEGINNER_STAGES, beginnerSolver } from '../../core/solver/beginner'
import type { Solution } from '../../core/solver/types'

export type PracticeInput =
  | { mode: 'scramble' }
  | { mode: 'typed'; text: string }
  | { mode: 'twisted' }
  /** `state` is the painted cube, or null while the net is incomplete. */
  | { mode: 'painted'; state: CubeState | null }

/** `state` is the cube the solution starts from (the playback's starting point). */
export type SolveResult = { ok: true; solution: Solution; state: CubeState } | { ok: false; error: Msg }

export type TypedResult = { ok: true; moves: Move[] } | { ok: false; error: Msg; token?: string }

export const EMPTY_TYPED_ERROR: Msg = msg('practice.error.empty')

/** The solver's stage ids, in solving order. Curriculum-only stages (e.g. 'notation') are not here. */
export const SOLVER_STAGE_IDS: string[] = BEGINNER_STAGES.map((s) => s.id)

/** Learned ids that are actual solving stages, in solving order. Empty = nothing the solver may use yet. */
export function learnedSolverStages(learnedStageIds: readonly string[]): string[] {
  return SOLVER_STAGE_IDS.filter((id) => learnedStageIds.includes(id))
}

/**
 * Uppercase faces and turn typographic primes (’ ‘ ′ ´ `) into ASCII ' — parseNotation
 * only accepts uppercase faces and ASCII primes. Whitespace is preserved, so tokens line up.
 */
export function normalizeTyped(text: string): string {
  return text.toUpperCase().replace(/[’‘′´`]/g, "'")
}

/** Parse what the learner typed. Never throws: bad input becomes a friendly message naming the token. */
export function parseTyped(text: string): TypedResult {
  if (text.trim() === '') return { ok: false, error: EMPTY_TYPED_ERROR }
  const raw = text.split(/\s+/).filter(Boolean)
  const moves: Move[] = []
  for (const token of raw) {
    try {
      moves.push(...parseNotation(normalizeTyped(token)))
    } catch (e) {
      if (!(e instanceof NotationError)) throw e
      return {
        ok: false,
        token,
        error: msg('practice.error.badToken', { token }),
      }
    }
  }
  return { ok: true, moves }
}

/**
 * Solve a state with only the learned stages. Invariant-1 seam: an impossible state
 * (which legal twists can never reach) comes back as { ok: false, error: <friendly reason> }.
 */
export function solveState(state: CubeState, learnedStageIds: string[]): SolveResult {
  const solution = beginnerSolver.solve(state, { allowedStages: learnedStageIds })
  if (solution.error) return { ok: false, error: solution.error }
  return { ok: true, solution, state }
}

/**
 * The Practice "Solve it" flow. `current` is the cube on screen, used by 'twisted' mode
 * (and the seam tests use to feed impossible states).
 */
export function runSolve(input: PracticeInput, learnedStageIds: string[], current?: CubeState): SolveResult {
  switch (input.mode) {
    case 'scramble':
      return solveState(engine3x3.scramble(), learnedStageIds)
    case 'typed': {
      const parsed = parseTyped(input.text)
      if (!parsed.ok) return { ok: false, error: parsed.error }
      return solveState(engine3x3.applyMoves(SOLVED_3x3, parsed.moves), learnedStageIds)
    }
    case 'twisted':
      if (current === undefined) return { ok: false, error: msg('practice.error.twistFirst') }
      return solveState(current, learnedStageIds)
    case 'painted':
      if (input.state === null) return { ok: false, error: msg('practice.error.paintFirst') }
      return solveState(input.state, learnedStageIds)
  }
}

/**
 * Stage id behind each solution step. The pipeline runs the allowed stages in order and
 * stops at the first that cannot solve, so steps[i] belongs to learnedSolverStages(learned)[i].
 */
export function stageIdsForSteps(solution: Solution, learnedStageIds: readonly string[]): string[] {
  return learnedSolverStages(learnedStageIds).slice(0, solution.steps.length)
}

/**
 * What the cube shows once each stage is done. Each solver requires the earlier stages
 * to be solved, so after stage X every earlier milestone also holds.
 */
const CELEBRATIONS: Record<string, Msg> = {
  cross: msg('celebration.cross'),
  'first-layer': msg('celebration.first-layer'),
  'second-layer': msg('celebration.second-layer'),
  'yellow-cross': msg('celebration.yellow-cross'),
  'orient-corners': msg('celebration.orient-corners'),
}

/** The "You can … — keep going!" message for a partial solve; null when fully solved or nothing was solved. */
export function celebration(solution: Solution, learnedStageIds: readonly string[]): Msg | null {
  if (solution.solved || solution.solvedStages === 0) return null
  const last = stageIdsForSteps(solution, learnedStageIds).at(-1)
  return (last && CELEBRATIONS[last]) || null
}
