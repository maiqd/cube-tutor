import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { formatMoves } from '../../core/cube/moves'
import { emptyPaint, toCubeState, type Paint } from '../../core/cube/paint'
import type { CubeState, Move } from '../../core/cube/types'
import { validate } from '../../core/cube/validate'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Stage } from '../../core/curriculum/types'
import type { Msg } from '../../core/messages'
import type { Solution, SolutionStep } from '../../core/solver/types'
import { tm, useCurriculumText, useT, type MessageKey } from '../../i18n'
import { PlayerBar } from '../PlayerBar'
import { StickerPainter } from '../practice/StickerPainter'
import { createPlayback, currentMoveIndex, locateMove, type Playback } from '../practice/playback'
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
import { ReplayTourButton } from '../tour/ReplayTourButton'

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
type Mode = 'scramble' | 'typed' | 'twisted' | 'painted'

type Outcome =
  | { kind: 'error'; message: Msg }
  | { kind: 'journey' }
  | { kind: 'already-solved' }
  /** Some stages are learned, but none applies from here (e.g. corners learned before the cross). */
  | { kind: 'cannot-start'; next: Stage | undefined }
  | { kind: 'walkthrough'; state: CubeState; solution: Solution; stageIds: string[]; playback: Playback }

const MODES: { id: Mode; label: MessageKey }[] = [
  { id: 'scramble', label: 'practice.mode.scramble' },
  { id: 'typed', label: 'practice.mode.typed' },
  { id: 'twisted', label: 'practice.mode.twisted' },
  { id: 'painted', label: 'practice.mode.painted' },
]

const stages: Stage[] = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)

/** A view of a controller that ignores learner input: for cubes that are only shown. */
function readOnly(c: TwistController): TwistController {
  return {
    enqueue() {},
    tick: (dt) => c.tick(dt),
    jump() {},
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
  /** Paint-it mode: the learner's painted net (kept across mode switches). */
  const [paint, setPaint] = useState<Paint>(() => emptyPaint())
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const typedId = useId()

  /** The painted cube, only once every sticker is painted and the cube is a real, solvable one. */
  const paintedState = useMemo(() => {
    const s = toCubeState(paint)
    return s !== null && validate(s).ok ? s : null
  }, [paint])

  const parsed = useMemo(() => parseTyped(text), [text])

  // What the scene shows before a walkthrough. Only the Twist-it cube accepts learner input.
  const display = useMemo<TwistController>(() => {
    if (mode === 'twisted') return twistCube
    let initial: CubeState = SOLVED_3x3
    if (mode === 'scramble' && scramble) initial = scramble
    if (mode === 'typed' && parsed.ok) initial = engine3x3.applyMoves(SOLVED_3x3, parsed.moves)
    if (mode === 'painted' && paintedState) initial = paintedState
    return readOnly(createTwistController({ initial }))
  }, [mode, twistCube, scramble, parsed, paintedState])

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
      { instant: reducedMotion, speed: 0.5, gapMs: 350 },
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
    } else if (mode === 'painted') {
      if (!paintedState) return // Solve it is disabled; the painter explains what is missing
      result = runSolve({ mode: 'painted', state: paintedState }, learned)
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
  const solveDisabled = typedInvalid || (mode === 'painted' && !paintedState)

  return (
    <section className="ct-practice">
      <header>
        <h1>{t('practice.title')}</h1>
        <p className="ct-lesson-goal">{t('practice.goal')}</p>
        <ReplayTourButton tour="practice" />
      </header>

      <fieldset className="ct-picker" data-tour="practice-modes">
        <legend>{t('practice.setup')}</legend>
        {MODES.map((m) => (
          <label key={m.id}>
            <input type="radio" name="practice-mode" value={m.id} checked={mode === m.id} onChange={() => changeMode(m.id)} />
            <span>{t(m.label)}</span>
          </label>
        ))}
      </fieldset>

      <div className="ct-panel">
        {mode === 'scramble' && (
          <>
            <p>{t('practice.scramble.intro')}</p>
            <div className="ct-actions">
              <button
                type="button"
                className="ct-btn ct-btn-secondary"
                onClick={() => {
                  setScramble(engine3x3.scramble())
                  setOutcome(null)
                }}
              >
                {t('practice.scramble.button')}
              </button>
            </div>
          </>
        )}
        {mode === 'typed' && (
          <div className="ct-field">
            <label htmlFor={typedId}>{t('practice.typed.label')}</label>
            <input
              id={typedId}
              className="ct-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder={t('practice.typed.placeholder')}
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
                ? t(parsed.moves.length === 1 ? 'practice.typed.moves.one' : 'practice.typed.moves.many', { n: parsed.moves.length })
                : text.trim() === ''
                  ? t('practice.typed.empty')
                  : tm(t, parsed.error)}
            </p>
          </div>
        )}
        {mode === 'painted' && (
          <StickerPainter
            paint={paint}
            onChange={(next) => {
              setPaint(next)
              setOutcome(null)
            }}
          />
        )}
        {mode === 'twisted' && (
          <>
            <p>{t('practice.twisted.intro')}</p>
            <div className="ct-actions">
              <button
                type="button"
                className="ct-btn ct-btn-secondary"
                onClick={() => {
                  setTwistCube(createTwistController())
                  setOutcome(null)
                }}
              >
                {t('practice.twisted.reset')}
              </button>
            </div>
          </>
        )}
      </div>

      <div className="ct-lesson-scene">
        <CubeScene controller={sceneController} />
      </div>

      <div className="ct-actions">
        <button type="button" className="ct-btn" disabled={solveDisabled} onClick={solve}>
          {t('practice.solve')}
        </button>
      </div>

      {outcome?.kind === 'error' && (
        <div className="ct-error" role="alert">
          <h2>{t('practice.error.title')}</h2>
          <p>{tm(t, outcome.message)}</p>
          <p>{t('practice.error.body')}</p>
        </div>
      )}
      {outcome?.kind === 'journey' && (
        <div className="ct-notice">
          <p>{t('practice.journey.body')}</p>
          <p>
            <Link className="ct-btn" to="/path">
              {t('practice.journey.start')}
            </Link>
          </p>
        </div>
      )}
      {outcome?.kind === 'already-solved' && (
        <p className="ct-notice">{t('practice.alreadySolved')}</p>
      )}
      {outcome?.kind === 'cannot-start' && (
        <div className="ct-notice">
          <p>{t('practice.cannotStart')}</p>
          {outcome.next && (
            <p>
              <Link to={`/learn/${outcome.next.id}`}>{t('practice.nextUp', { title: curText.stages[outcome.next.id].title })}</Link>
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
  const current = currentMoveIndex(snap)
  const active = current >= 0 ? locateMove(moves, current) : null

  let statusText: string
  if (snap.status === 'finished') {
    statusText = t(solution.solved ? 'practice.status.solved' : 'practice.status.partial')
  } else if (snap.status === 'playing') statusText = t('practice.status.playing')
  else if (snap.status === 'paused') statusText = t('practice.status.paused')
  else statusText = t(reducedMotion ? 'practice.status.readyReduced' : 'practice.status.ready')

  return (
    <section className="ct-walkthrough" aria-label={t('practice.walkthrough.label')}>
      <h2>{t('practice.walkthrough.title')}</h2>
      {banner && (
        <p className="ct-celebrate" role="status">
          {tm(t, banner)}{' '}
          {next && <Link to={`/learn/${next.id}`}>{t('practice.nextUp', { title: curText.stages[next.id].title })}</Link>}
        </p>
      )}

      <div className="ct-playback">
        <PlayerBar playback={playback} reducedMotion={reducedMotion}>
          <button type="button" className="ct-btn ct-btn-secondary" disabled={snap.status === 'finished'} onClick={() => playback.step()}>
            {t('practice.playback.step')}
          </button>
          <button type="button" className="ct-btn ct-btn-secondary" onClick={onRestart}>
            {t('practice.playback.restart')}
          </button>
          <button type="button" className="ct-btn ct-btn-secondary" onClick={onChangeCube}>
            {t('practice.playback.change')}
          </button>
        </PlayerBar>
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
                    {t('practice.alreadyDone')}
                  </p>
                ) : (
                  <div key={index} className="ct-step-body">
                    <ol className="ct-moves" aria-label={t('practice.moves.label')}>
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
                  <Link to={`/learn/${g.stageId}`}>{t('practice.review')}</Link>
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
