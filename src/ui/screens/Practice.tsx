import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { formatMoves } from '../../core/cube/moves'
import type { CubeState, Move } from '../../core/cube/types'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Stage } from '../../core/curriculum/types'
import type { Msg } from '../../core/messages'
import type { Solution, SolutionStep } from '../../core/solver/types'
import { tm, useCurriculumText, useT } from '../../i18n'
import { createPlayback, locateMove, SPEEDS, type Playback } from '../practice/playback'
import {
  celebration,
  learnedSolverStages,
  parseTyped,
  runSolve,
  solveState,
  stageIdsForSteps,
  type SolveResult,
} from '../practice/solveFlow'
import { CubeScene } from '../scene/CubeScene'
import { useReducedMotion } from '../scene/reducedMotion'
import { createTwistController, type TwistController } from '../scene/twistController'
import { progressStore, selectLearnedStageIds } from '../state/progressStore'

declare global {
  interface Window {
    /**
     * Dev-only test hook (e2e pins acceptance invariant 1 with it): load any 54-sticker
     * state into the "Twist it" cube. Legal twists can never reach an impossible state, so
     * this is the only way to exercise that path in the browser. Compiled out of
     * production builds (import.meta.env.DEV is false there).
     */
    __cubeTutorPractice?: { loadCube(state: CubeState): void }
  }
}

type Store = typeof progressStore
type Mode = 'scramble' | 'typed' | 'twisted'

type Outcome =
  | { kind: 'error'; message: Msg }
  | { kind: 'journey' }
  | { kind: 'already-solved' }
  /** Some stages are learned, but none applies from here (e.g. corners learned before the cross). */
  | { kind: 'cannot-start'; next: Stage | undefined }
  | { kind: 'walkthrough'; state: CubeState; solution: Solution; stageIds: string[]; playback: Playback }

const MODES: { id: Mode; label: string }[] = [
  { id: 'scramble', label: 'Scramble' },
  { id: 'typed', label: 'Type moves' },
  { id: 'twisted', label: 'Twist it' },
]

const stages: Stage[] = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)

/** A view of a controller that ignores learner input: for cubes that are only shown. */
function readOnly(c: TwistController): TwistController {
  return {
    enqueue() {},
    tick: (dt) => c.tick(dt),
    subscribe: (l) => c.subscribe(l),
    get cube() {
      return c.cube
    },
    get queue() {
      return c.queue
    },
    get phase() {
      return c.phase
    },
    get current() {
      return c.current
    },
    get progress() {
      return c.progress
    },
  }
}

export function Practice({ store = progressStore }: { store?: Store }) {
  const t = useT()
  const curText = useCurriculumText()
  const completedLessons = useStore(store, (s) => s.completedLessons)
  const learned = useMemo(
    () => selectLearnedStageIds({ completedLessons, soundOn: false }, beginnerCurriculum),
    [completedLessons],
  )

  const reducedMotion = useReducedMotion()
  const [mode, setMode] = useState<Mode>('scramble')
  const [text, setText] = useState('')
  /** Scramble mode: the scramble on screen, if one has been made. */
  const [scramble, setScramble] = useState<CubeState | null>(null)
  /** Twist-it mode: the learner's own cube (kept across mode switches). */
  const [twistCube, setTwistCube] = useState<TwistController>(() => createTwistController())
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const typedId = useId()

  const parsed = useMemo(() => parseTyped(text), [text])

  // What the scene shows before a walkthrough. Only the Twist-it cube accepts learner input.
  const display = useMemo<TwistController>(() => {
    if (mode === 'twisted') return twistCube
    let initial: CubeState = SOLVED_3x3
    if (mode === 'scramble' && scramble) initial = scramble
    if (mode === 'typed' && parsed.ok) initial = engine3x3.applyMoves(SOLVED_3x3, parsed.moves)
    return readOnly(createTwistController({ initial }))
  }, [mode, twistCube, scramble, parsed])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    const hook = {
      loadCube(state: CubeState) {
        setMode('twisted')
        setTwistCube(createTwistController({ initial: state }))
        setOutcome(null)
      },
    }
    window.__cubeTutorPractice = hook
    return () => {
      if (window.__cubeTutorPractice === hook) delete window.__cubeTutorPractice
    }
  }, [])

  const startWalkthrough = (state: CubeState, solution: Solution, stageIds: string[]): Outcome => ({
    kind: 'walkthrough',
    state,
    solution,
    stageIds,
    playback: createPlayback(
      createTwistController({ initial: state }),
      solution.steps.map((s) => s.moves),
      { instant: reducedMotion },
    ),
  })

  const solve = () => {
    let result: SolveResult
    if (mode === 'scramble') {
      result = scramble ? solveState(scramble, learned) : runSolve({ mode: 'scramble' }, learned)
      if (result.ok) setScramble(result.state) // keep the solved-from scramble on screen
    } else if (mode === 'typed') {
      if (!parsed.ok) return // Solve it is disabled; the inline error explains why
      result = runSolve({ mode: 'typed', text }, learned)
    } else {
      result = runSolve({ mode: 'twisted' }, learned, engine3x3.applyMoves(twistCube.cube, [...twistCube.queue]))
    }

    if (!result.ok) setOutcome({ kind: 'error', message: result.error })
    else if (learnedSolverStages(learned).length === 0) setOutcome({ kind: 'journey' })
    else if (result.state === SOLVED_3x3) setOutcome({ kind: 'already-solved' })
    else if (result.solution.steps.length === 0)
      setOutcome({ kind: 'cannot-start', next: stages.find((s) => s.id !== 'notation' && !learned.includes(s.id)) })
    else setOutcome(startWalkthrough(result.state, result.solution, stageIdsForSteps(result.solution, learned)))
  }

  const changeMode = (m: Mode) => {
    setMode(m)
    setOutcome(null)
  }

  const walkthrough = outcome?.kind === 'walkthrough' ? outcome : null
  const sceneController = walkthrough ? walkthrough.playback.view : display
  const typedInvalid = mode === 'typed' && !parsed.ok

  return (
    <section className="ct-practice">
      <header>
        <h1>Practice</h1>
        <p className="ct-lesson-goal">Set up a cube, then let the tutor walk you through solving it with the stages you have learned.</p>
      </header>

      <fieldset className="ct-picker">
        <legend>Set up a cube</legend>
        {MODES.map((m) => (
          <label key={m.id}>
            <input type="radio" name="practice-mode" value={m.id} checked={mode === m.id} onChange={() => changeMode(m.id)} />
            <span>{m.label}</span>
          </label>
        ))}
      </fieldset>

      <div className="ct-panel">
        {mode === 'scramble' && (
          <>
            <p>Get a random 20-move scramble, just like a real competition scramble.</p>
            <div className="ct-actions">
              <button
                type="button"
                className="ct-btn ct-btn-secondary"
                onClick={() => {
                  setScramble(engine3x3.scramble())
                  setOutcome(null)
                }}
              >
                Scramble
              </button>
            </div>
          </>
        )}
        {mode === 'typed' && (
          <div className="ct-field">
            <label htmlFor={typedId}>Your scramble</label>
            <input
              id={typedId}
              className="ct-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="R U R' U'"
              value={text}
              aria-invalid={text.trim() !== '' && !parsed.ok}
              aria-describedby={`${typedId}-help`}
              onChange={(e) => {
                setText(e.target.value)
                setOutcome(null)
              }}
            />
            <p id={`${typedId}-help`} className={parsed.ok ? 'ct-field-hint' : 'ct-field-error'} aria-live="polite">
              {parsed.ok
                ? `${parsed.moves.length} ${parsed.moves.length === 1 ? 'move' : 'moves'}. Lowercase is fine.`
                : text.trim() === ''
                  ? "Type a scramble first, for example R U R' U'."
                  : tm(t, parsed.error)}
            </p>
          </div>
        )}
        {mode === 'twisted' && (
          <>
            <p>Twist the cube yourself: drag a face, or type letters like R U F (add ' for counter-clockwise, 2 for a half turn).</p>
            <div className="ct-actions">
              <button
                type="button"
                className="ct-btn ct-btn-secondary"
                onClick={() => {
                  setTwistCube(createTwistController())
                  setOutcome(null)
                }}
              >
                Reset to solved
              </button>
            </div>
          </>
        )}
      </div>

      <div className="ct-lesson-scene">
        <CubeScene controller={sceneController} />
      </div>

      <div className="ct-actions">
        <button type="button" className="ct-btn" disabled={typedInvalid} onClick={solve}>
          Solve it
        </button>
      </div>

      {outcome?.kind === 'error' && (
        <div className="ct-error" role="alert">
          <h2>This cube can't be solved by turning</h2>
          <p>{tm(t, outcome.message)}</p>
          <p>A real cube only reaches positions you get by turning it. Try a fresh scramble instead.</p>
        </div>
      )}
      {outcome?.kind === 'journey' && (
        <div className="ct-notice">
          <p>
            Practice solves with the stages you have learned, and you haven't finished one yet. Learn the white cross on your
            journey first, then come back and solve this cube together.
          </p>
          <p>
            <Link className="ct-btn" to="/path">
              Start the journey
            </Link>
          </p>
        </div>
      )}
      {outcome?.kind === 'already-solved' && (
        <p className="ct-notice">This cube is already solved. Scramble it first, then ask for a walkthrough.</p>
      )}
      {outcome?.kind === 'cannot-start' && (
        <div className="ct-notice">
          <p>The stages you have learned can't start on this cube yet: each stage builds on the one before it.</p>
          {outcome.next && (
            <p>
              <Link to={`/learn/${outcome.next.id}`}>Next up: {curText.stages[outcome.next.id].title}</Link>
            </p>
          )}
        </div>
      )}
      {walkthrough && (
        <Walkthrough
          outcome={walkthrough}
          learned={learned}
          reducedMotion={reducedMotion}
          onRestart={() => setOutcome(startWalkthrough(walkthrough.state, walkthrough.solution, walkthrough.stageIds))}
          onChangeCube={() => setOutcome(null)}
        />
      )}
    </section>
  )
}

interface WalkthroughProps {
  outcome: Extract<Outcome, { kind: 'walkthrough' }>
  learned: string[]
  reducedMotion: boolean
  onRestart(): void
  onChangeCube(): void
}

interface Group {
  goal: Msg
  stageId: string | undefined
  steps: { step: SolutionStep; index: number }[]
}

/** Consecutive steps with the same goal form one group (in the beginner method: one per stage). */
function groupByGoal(steps: SolutionStep[], stageIds: string[]): Group[] {
  const groups: Group[] = []
  steps.forEach((step, index) => {
    const last = groups.at(-1)
    if (last && last.goal.id === step.goal.id) last.steps.push({ step, index })
    else groups.push({ goal: step.goal, stageId: stageIds[index], steps: [{ step, index }] })
  })
  return groups
}

function Walkthrough({ outcome, learned, reducedMotion, onRestart, onChangeCube }: WalkthroughProps) {
  const t = useT()
  const curText = useCurriculumText()
  const { solution, stageIds, playback } = outcome
  const snap = useSyncExternalStore(playback.subscribe, playback.getSnapshot)
  const moves = useMemo(() => solution.steps.map((s) => s.moves), [solution])
  const groups = useMemo(() => groupByGoal(solution.steps, stageIds), [solution, stageIds])
  const banner = celebration(solution, learned)
  const next = stages.find((s) => !learned.includes(s.id))
  const active = snap.status === 'playing' || snap.status === 'paused' ? locateMove(moves, snap.done) : null

  let statusText: string
  if (snap.status === 'finished') {
    statusText = solution.solved
      ? 'Solved! Every move came from a stage you have learned.'
      : 'That is as far as your learned stages go. Great work!'
  } else if (snap.status === 'playing') statusText = 'Playing…'
  else if (snap.status === 'paused') statusText = 'Paused. Press Play to continue, or Step for the next goal.'
  else statusText = reducedMotion ? 'Press Play to jump to the end, or Step through one goal at a time.' : 'Press Play to watch, or Step through one goal at a time.'

  return (
    <section className="ct-walkthrough" aria-label="Walkthrough">
      <h2>Your walkthrough</h2>
      {banner && (
        <p className="ct-celebrate" role="status">
          {tm(t, banner)}{' '}
          {next && <Link to={`/learn/${next.id}`}>Next up: {curText.stages[next.id].title}</Link>}
        </p>
      )}

      <div className="ct-playback">
        <div className="ct-actions" role="group" aria-label="Playback">
          {snap.status === 'playing' ? (
            <button type="button" className="ct-btn" onClick={() => playback.pause()}>
              Pause
            </button>
          ) : (
            <button type="button" className="ct-btn" disabled={snap.status === 'finished'} onClick={() => playback.play()}>
              Play
            </button>
          )}
          <button type="button" className="ct-btn ct-btn-secondary" disabled={snap.status === 'finished'} onClick={() => playback.step()}>
            Step
          </button>
          {!reducedMotion && (
            <label className="ct-speed">
              Speed
              <select className="ct-select" value={snap.speed} onChange={(e) => playback.setSpeed(Number(e.target.value))}>
                {SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" className="ct-btn ct-btn-secondary" onClick={onRestart}>
            Start over
          </button>
          <button type="button" className="ct-btn ct-btn-secondary" onClick={onChangeCube}>
            Change the cube
          </button>
        </div>
        <p className="ct-playback-status" aria-live="polite">
          {statusText}
        </p>
      </div>

      <ol className="ct-steps">
        {groups.map((g) => {
          const isActive = active !== null && g.steps.some((s) => s.index === active.step)
          return (
            <li key={g.steps[0].index} className={`ct-step${isActive ? ' ct-step-active' : ''}`}>
              <h3>{tm(t, g.goal)}</h3>
              {g.steps.map(({ step, index }) =>
                step.moves.length === 0 ? (
                  <p key={index} className="ct-already">
                    Already done: nothing to do for this goal.
                  </p>
                ) : (
                  <div key={index} className="ct-step-body">
                    <ol className="ct-moves" aria-label="Moves">
                      {step.moves.map((m: Move, i) => (
                        <li key={i} className="ct-move" aria-current={active?.step === index && active.move === i ? 'step' : undefined}>
                          {formatMoves([m])}
                        </li>
                      ))}
                    </ol>
                    {step.note && <p className="ct-note">{tm(t, step.note)}</p>}
                  </div>
                ),
              )}
              {g.stageId && (
                <p>
                  <Link to={`/learn/${g.stageId}`}>Review this stage</Link>
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
