import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from 'zustand'
import { SOLVED_3x3 } from '../../core/cube/cube3'
import { formatMoves } from '../../core/cube/moves'
import type { CubeState } from '../../core/cube/types'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Algorithm, Lesson as LessonData, Stage } from '../../core/curriculum/types'
import { checkTryIt } from '../lesson/tryIt'
import { CubeScene } from '../scene/CubeScene'
import { createTwistController, type TwistController } from '../scene/twistController'
import { progressStore, selectStageStatus } from '../state/progressStore'

type Store = typeof progressStore

const stages: Stage[] = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)
const allAlgorithms: Algorithm[] = stages.flatMap((s) => s.algorithms)

function findAlgorithm(stage: Stage, id: string): Algorithm | undefined {
  return stage.algorithms.find((a) => a.id === id) ?? allAlgorithms.find((a) => a.id === id)
}

function paragraphs(body: string): string[] {
  return body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
}

/** Route `/learn/:stageId`. Unknown ids get a friendly not-found instead of a crash. */
export function Lesson({ store = progressStore }: { store?: Store }) {
  const { stageId } = useParams()
  const stage = stages.find((s) => s.id === stageId)
  if (!stage) {
    return (
      <section>
        <h1>Stage not found</h1>
        <p>We couldn't find that stage. It may have been renamed.</p>
        <p>
          <Link to="/path">Back to your path</Link>
        </p>
      </section>
    )
  }
  // Keyed by stage: switching stages starts fresh at lesson 1 with a fresh cube.
  return <StageView key={stage.id} stage={stage} store={store} />
}

function StageView({ stage, store }: { stage: Stage; store: Store }) {
  const completedLessons = useStore(store, (s) => s.completedLessons)
  const status = useMemo(
    () => selectStageStatus({ completedLessons, soundOn: false }, beginnerCurriculum, stage.id),
    [completedLessons, stage.id],
  )
  const [index, setIndex] = useState(0)
  const lesson: LessonData | undefined = stage.lessons[index]
  const count = stage.lessons.length
  const isLast = index >= count - 1
  // A lesson with no Try-it challenge is complete once the learner has read it and moves on.
  const markRead = () => {
    if (lesson && !lesson.challengeAlgorithmId) store.getState().completeLesson(lesson.id)
  }
  const readOnlyLesson = !!lesson && !lesson.challengeAlgorithmId

  return (
    <section className="ct-lesson">
      <header>
        <h1>{stage.title}</h1>
        <p className="ct-lesson-goal">{stage.goal}</p>
      </header>
      {status === 'locked' && (
        // Deep links to a locked stage are allowed (no hard block): reading ahead is harmless.
        <p className="ct-notice" role="note">
          This stage builds on the one before it. You can look around, but we suggest you finish the previous stage first.
        </p>
      )}
      {lesson ? (
        <article className="ct-lesson-body">
          <p className="ct-lesson-count">
            Lesson {index + 1} of {count}
            {completedLessons.includes(lesson.id) && <span className="ct-badge">completed</span>}
          </p>
          <h2>{lesson.title}</h2>
          {paragraphs(lesson.body).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {lesson.algorithmRefs.length > 0 && <LessonDemo key={lesson.id} stage={stage} lesson={lesson} store={store} />}
        </article>
      ) : (
        <p>There are no lessons in this stage yet.</p>
      )}
      <nav className="ct-lesson-nav" aria-label="Lessons">
        <button type="button" className="ct-btn ct-btn-secondary" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
          Previous lesson
        </button>
        {isLast ? (
          <Link className="ct-btn" to="/path" onClick={markRead}>
            {readOnlyLesson ? 'Got it, back to your path' : 'Back to your path'}
          </Link>
        ) : (
          <button
            type="button"
            className="ct-btn"
            onClick={() => {
              markRead()
              setIndex((i) => i + 1)
            }}
          >
            {readOnlyLesson ? 'Got it, next lesson' : 'Next lesson'}
          </button>
        )}
      </nav>
    </section>
  )
}

type Verdict =
  | { kind: 'checking' }
  | { kind: 'success' }
  /** `at` is the cube the verdict was about: once the learner turns again, it no longer applies. */
  | { kind: 'retry' | 'no-moves'; at: CubeState }
  | null

/**
 * The scene plus Play / Try-it. Keyed by lesson, so each lesson gets its own
 * controller. Controllers hold no timers or global listeners (CubeScene owns
 * those and unsubscribes on controller change/unmount), so replacing one is the
 * reset and an abandoned one is simply garbage — StrictMode double-inits are harmless.
 */
function LessonDemo({ stage, lesson, store }: { stage: Stage; lesson: LessonData; store: Store }) {
  const algorithms = lesson.algorithmRefs.map((id) => findAlgorithm(stage, id)).filter((a): a is Algorithm => !!a)
  const challenge = lesson.challengeAlgorithmId ? findAlgorithm(stage, lesson.challengeAlgorithmId) : undefined

  const [controller, setController] = useState<TwistController>(() => createTwistController())
  const [mode, setMode] = useState<'watch' | 'try'>('watch')
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [verdict, setVerdict] = useState<Verdict>(null)

  const cube = useSyncExternalStore(controller.subscribe, () => controller.cube)
  const queue = useSyncExternalStore(controller.subscribe, () => controller.queue)
  const phase = useSyncExternalStore(controller.subscribe, () => controller.phase)
  const drained = queue.length === 0 && phase === 'idle'

  useEffect(() => {
    if (drained && playingId !== null) setPlayingId(null)
  }, [drained, playingId])

  // Try-it evaluation runs only once the learner's moves have all landed. It
  // auto-succeeds (a prefix of a half-typed sequence can't match unless the rest
  // is a no-op), but only fails on an explicit "Check my answer" — so a learner
  // mid-sequence is never told they are wrong.
  useEffect(() => {
    if (mode !== 'try' || !challenge || !drained || verdict?.kind === 'success') return
    if (cube !== SOLVED_3x3 && checkTryIt(cube, challenge)) {
      store.getState().completeLesson(lesson.id) // idempotent in the store
      setVerdict({ kind: 'success' })
    } else if (verdict?.kind === 'checking') {
      setVerdict({ kind: cube === SOLVED_3x3 ? 'no-moves' : 'retry', at: cube })
    }
  }, [mode, challenge, drained, cube, verdict, store, lesson.id])

  if (algorithms.length === 0) return null

  const fresh = () => createTwistController()

  const play = (alg: Algorithm) => {
    const c = fresh()
    c.enqueue(alg.moves)
    setController(c)
    setPlayingId(alg.id)
    setMode('watch')
    setVerdict(null)
  }

  const startTry = () => {
    setController(fresh())
    setPlayingId(null)
    setMode('try')
    setVerdict(null)
  }

  const check = () => {
    if (verdict?.kind !== 'success') setVerdict({ kind: 'checking' })
  }

  const stale = verdict && 'at' in verdict && verdict.at !== cube
  const shown = stale ? null : verdict

  return (
    <div className="ct-demo">
      <div className="ct-lesson-scene">
        <CubeScene controller={controller} />
      </div>
      {algorithms.map((alg) => {
        const step = playingId === alg.id ? alg.moves.length - queue.length : -1
        return (
          <section key={alg.id} className="ct-algorithm" aria-label={alg.name}>
            <h3>{alg.name}</h3>
            <p>{alg.description}</p>
            <ol className="ct-moves" aria-label={`${alg.name} moves`}>
              {alg.moves.map((m, i) => (
                <li key={i} className="ct-move" aria-current={i === step ? 'step' : undefined}>
                  {formatMoves([m])}
                </li>
              ))}
            </ol>
            <div className="ct-actions">
              <button type="button" className="ct-btn" disabled={!drained} onClick={() => play(alg)}>
                Play
              </button>
              {challenge?.id === alg.id && mode === 'watch' && (
                <button type="button" className="ct-btn ct-btn-secondary" onClick={startTry}>
                  Try it yourself
                </button>
              )}
            </div>
          </section>
        )
      })}
      {challenge && mode === 'try' && (
        <div className="ct-tryit">
          <h3>Your turn</h3>
          <p>
            Your cube is solved and ready. Perform {challenge.notation} yourself: type the letters (add ' for counter-clockwise
            or 2 for a half turn) or drag a face. Any sequence that ends in the same position counts.
          </p>
          <div className="ct-actions">
            <button type="button" className="ct-btn" onClick={check}>
              Check my answer
            </button>
            <button type="button" className="ct-btn ct-btn-secondary" onClick={startTry}>
              Reset cube
            </button>
          </div>
          <p className={`ct-feedback${shown ? ` ct-feedback-${shown.kind}` : ''}`} role="status" aria-live="polite">
            {shown?.kind === 'checking' && 'Checking your cube...'}
            {shown?.kind === 'success' && `You did it! That is exactly what the ${challenge.name} does. Lesson complete.`}
            {shown?.kind === 'retry' &&
              'Not quite. Compare your cube with the moves above, press Reset cube, and try again. Every attempt teaches you something.'}
            {shown?.kind === 'no-moves' && 'Your cube is still solved. Make the moves first, then check.'}
          </p>
        </div>
      )}
    </div>
  )
}
