import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from 'zustand'
import { SOLVED_3x3 } from '../../core/cube/cube3'
import { formatMoves } from '../../core/cube/moves'
import type { CubeState } from '../../core/cube/types'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Algorithm, Lesson as LessonData, Stage } from '../../core/curriculum/types'
import { Icon } from '../icons'
import { describeMove } from '../lesson/moveCaption'
import { checkTryIt } from '../lesson/tryIt'
import { CubeScene } from '../scene/CubeScene'
import { createTwistController, type TwistController } from '../scene/twistController'
import { progressStore, selectStageStatus, selectStageStatuses } from '../state/progressStore'
import { useCurriculumText, useT } from '../../i18n'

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
  const t = useT()
  const { stageId } = useParams()
  const stage = stages.find((s) => s.id === stageId)
  if (!stage) {
    return (
      <section>
        <h1>{t('lesson.notFound.title')}</h1>
        <p>{t('lesson.notFound.body')}</p>
        <p>
          <Link to="/path">{t('lesson.notFound.back')}</Link>
        </p>
      </section>
    )
  }
  // Keyed by stage: switching stages starts fresh at lesson 1 with a fresh cube.
  return <StageView key={stage.id} stage={stage} store={store} />
}

function StageView({ stage, store }: { stage: Stage; store: Store }) {
  const t = useT()
  const text = useCurriculumText()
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

  const stageNumber = stages.findIndex((s) => s.id === stage.id) + 1
  const statuses = useMemo(
    () => selectStageStatuses({ completedLessons, soundOn: false }, beginnerCurriculum),
    [completedLessons],
  )
  const nextLesson = stage.lessons[index + 1]
  const copy = lesson && (
    <div className="ct-lesson-copy">
      <h2>
        {text.lessons[lesson.id].title}
        {completedLessons.includes(lesson.id) && <span className="ct-badge">{t('lesson.completed')}</span>}
      </h2>
      {paragraphs(text.lessons[lesson.id].body).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  )

  return (
    <section className="ct-lesson">
      <div className="ct-trail">
        <ol aria-label={t('lesson.trail.label')}>
          {stages.map((st, i) => {
            const here = st.id === stage.id
            const state = statuses[st.id]
            const cls = here ? 'now' : state === 'done' ? 'done' : state === 'locked' ? 'locked' : 'open'
            return (
              <li key={st.id} className={`ct-trail-${cls}`} aria-current={here ? 'step' : undefined}>
                {here || cls === 'open' ? (
                  <span>{i + 1}</span>
                ) : (
                  <>
                    <Icon name={cls === 'done' ? 'check' : 'lock'} />
                    <span className="ct-sr-only">{t(cls === 'done' ? 'lesson.trail.done' : 'lesson.trail.locked', { n: i + 1 })}</span>
                  </>
                )}
              </li>
            )
          })}
        </ol>
        <span className="ct-trail-count">
          {stageNumber} / {stages.length}
        </span>
      </div>
      <header className="ct-lesson-head">
        {lesson && (
          <p className="ct-eyebrow">
            {t('lesson.eyebrow', { stage: stageNumber, n: index + 1, count })}
          </p>
        )}
        <h1>{text.stages[stage.id].title}</h1>
        <p className="ct-lesson-goal">
          <span className="ct-goal-tag">{t('lesson.goal')}</span>
          <span>{text.stages[stage.id].goal}</span>
        </p>
      </header>
      {status === 'locked' && (
        // Deep links to a locked stage are allowed (no hard block): reading ahead is harmless.
        <p className="ct-notice" role="note">
          {t('lesson.lockedNotice')}
        </p>
      )}
      {lesson ? (
        <article className="ct-lesson-body">
          {lesson.algorithmRefs.length > 0 ? (
            <LessonDemo key={lesson.id} stage={stage} lesson={lesson} store={store} copy={copy} />
          ) : (
            copy
          )}
        </article>
      ) : (
        <p>{t('lesson.empty')}</p>
      )}
      <nav className="ct-lesson-nav" aria-label={t('lesson.nav.label')}>
        <button type="button" className="ct-btn ct-btn-secondary" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
          <Icon name="left" />
          {t('lesson.prev')}
        </button>
        {isLast ? (
          <Link className="ct-btn" to="/path" onClick={markRead}>
            {t(readOnlyLesson ? 'lesson.gotItBackToPath' : 'lesson.backToPath')}
            <Icon name="right" />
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
            {nextLesson
              ? t(readOnlyLesson ? 'lesson.gotItNextTitled' : 'lesson.nextTitled', { title: text.lessons[nextLesson.id].title })
              : t(readOnlyLesson ? 'lesson.gotItNext' : 'lesson.next')}
            <Icon name="right" />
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
function LessonDemo({ stage, lesson, store, copy }: { stage: Stage; lesson: LessonData; store: Store; copy: ReactNode }) {
  const t = useT()
  const text = useCurriculumText()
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

  const playing = algorithms.find((a) => a.id === playingId)
  const stepOf = (alg: Algorithm) => (playingId === alg.id ? alg.moves.length - queue.length : -1)
  const nowMove = playing ? playing.moves[stepOf(playing)] : undefined
  const caption = nowMove ? describeMove(nowMove, t) : null

  return (
    <div className="ct-demo">
      <div className="ct-lesson-scene">
        <CubeScene controller={controller} />
        {nowMove && caption && (
          <p className="ct-caption">
            <b>{formatMoves([nowMove])}</b>
            <span className="ct-caption-long">{caption.long}</span>
            <span className="ct-caption-short">{caption.short}</span>
          </p>
        )}
      </div>
      {copy}
      {algorithms.map((alg) => {
        const step = stepOf(alg)
        return (
          <section key={alg.id} className="ct-algorithm" aria-label={text.algorithms[alg.id].name}>
            <div className="ct-alg-head">
              <h3>{text.algorithms[alg.id].name}</h3>
              <span>{step >= 0
                  ? t('lesson.moveOf', { n: Math.min(step + 1, alg.moves.length), total: alg.moves.length })
                  : t('lesson.moveCount', { n: alg.moves.length })}</span>
            </div>
            <p>{text.algorithms[alg.id].description}</p>
            <ol className="ct-moves" aria-label={t('lesson.movesLabel', { name: text.algorithms[alg.id].name })}>
              {alg.moves.map((m, i) => (
                <li key={i} className={`ct-move${i < step ? ' ct-move-past' : ''}`} aria-current={i === step ? 'step' : undefined}>
                  {formatMoves([m])}
                </li>
              ))}
            </ol>
            <div className="ct-actions">
              <button type="button" className="ct-btn" disabled={!drained} onClick={() => play(alg)}>
                <Icon name="play" />
                {t('lesson.play')}
              </button>
              {challenge?.id === alg.id && mode === 'watch' && (
                <button type="button" className="ct-btn ct-btn-secondary" onClick={startTry}>
                  <Icon name="hand" />
                  {t('lesson.tryIt')}
                </button>
              )}
            </div>
          </section>
        )
      })}
      {challenge && mode === 'try' && (
        <div className="ct-tryit">
          <h3>{t('tryit.title')}</h3>
          <p>{t('tryit.intro', { notation: challenge.notation })}</p>
          <div className="ct-actions">
            <button type="button" className="ct-btn" onClick={check}>
              {t('tryit.check')}
            </button>
            <button type="button" className="ct-btn ct-btn-secondary" onClick={startTry}>
              {t('tryit.reset')}
            </button>
          </div>
          <p className={`ct-feedback${shown ? ` ct-feedback-${shown.kind}` : ''}`} role="status" aria-live="polite">
            {shown?.kind === 'checking' && t('tryit.checking')}
            {shown?.kind === 'success' && t('tryit.success', { name: text.algorithms[challenge.id].name })}
            {shown?.kind === 'retry' && t('tryit.retry')}
            {shown?.kind === 'no-moves' && t('tryit.noMoves')}
          </p>
        </div>
      )}
    </div>
  )
}
