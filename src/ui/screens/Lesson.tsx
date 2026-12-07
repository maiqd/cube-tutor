import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from 'zustand'
import { formatMoves } from '../../core/cube/moves'
import type { CubeState } from '../../core/cube/types'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Algorithm, Lesson as LessonData, Stage } from '../../core/curriculum/types'
import { Icon } from '../icons'
import { PlayerBar } from '../PlayerBar'
import { createPlayback, currentMoveIndex, type Playback } from '../practice/playback'
import { useReducedMotion } from '../scene/reducedMotion'
import { LessonPlayground } from '../lesson/LessonPlayground'
import { LessonVisualGuide } from '../lesson/LessonVisualGuide'
import { goalStateFor, lessonVisuals } from '../lesson/lessonVisuals'
import { describeMove } from '../lesson/moveCaption'
import { checkTryIt, setupStateFor } from '../lesson/tryIt'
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
            <LessonPlayground lessonId={lesson.id} copy={copy} />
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

const PLAY_SPEED = 0.5 // learners need time to see each turn; the player bar can go slower or faster
const PLAY_GAP_MS = 350

const makePlayback = (alg: Algorithm, goal: CubeState, instant: boolean): Playback =>
  createPlayback(createTwistController({ initial: setupStateFor(alg, goal) }), [alg.moves], {
    instant,
    speed: PLAY_SPEED,
    gapMs: PLAY_GAP_MS,
  })

const noSubscribe = () => () => {}
const noSnapshot = () => null

/**
 * The scene plus the player bars / Try-it. Keyed by lesson, so each lesson gets its own
 * controllers. Every algorithm has its own playback (its own cube, always starting from
 * solved); the scene shows the one the learner touched last. Controllers hold no timers or
 * global listeners (CubeScene owns those and unsubscribes on controller change/unmount), so
 * replacing one is the reset and an abandoned one is simply garbage — StrictMode
 * double-inits are harmless.
 */
function LessonDemo({ stage, lesson, store, copy }: { stage: Stage; lesson: LessonData; store: Store; copy: ReactNode }) {
  const t = useT()
  const text = useCurriculumText()
  const reducedMotion = useReducedMotion()
  const algorithms = lesson.algorithmRefs.map((id) => findAlgorithm(stage, id)).filter((a): a is Algorithm => !!a)
  const challenge = lesson.challengeAlgorithmId ? findAlgorithm(stage, lesson.challengeAlgorithmId) : undefined

  /** The learner's own cube, used before playback starts and during Try-it. */
  const goal = goalStateFor(lesson.id)
  const initialCube = algorithms[0] ? setupStateFor(algorithms[0], goal) : goal
  const tryInitial = challenge ? setupStateFor(challenge, goal) : goal
  const [controller, setController] = useState<TwistController>(() => createTwistController({ initial: initialCube }))
  const [mode, setMode] = useState<'watch' | 'try'>('watch')
  const [playbacks, setPlaybacks] = useState<Record<string, Playback>>(() =>
    Object.fromEntries(algorithms.map((a) => [a.id, makePlayback(a, goal, reducedMotion)])),
  )
  const [shownId, setShownId] = useState<string | undefined>(algorithms[0]?.id)
  const [verdict, setVerdict] = useState<Verdict>(null)

  const cube = useSyncExternalStore(controller.subscribe, () => controller.cube)
  const queue = useSyncExternalStore(controller.subscribe, () => controller.queue)
  const phase = useSyncExternalStore(controller.subscribe, () => controller.phase)
  const drained = queue.length === 0 && phase === 'idle'

  const shown = shownId ? playbacks[shownId] : undefined
  const shownSnap = useSyncExternalStore(shown ? shown.subscribe : noSubscribe, shown ? shown.getSnapshot : noSnapshot)

  // Try-it evaluation runs only once the learner's moves have all landed. It
  // auto-succeeds (a prefix of a half-typed sequence can't match unless the rest
  // is a no-op), but only fails on an explicit "Check my answer" — so a learner
  // mid-sequence is never told they are wrong.
  useEffect(() => {
    if (mode !== 'try' || !challenge || !drained || verdict?.kind === 'success') return
    if (cube !== tryInitial && checkTryIt(cube, challenge, tryInitial)) {
      store.getState().completeLesson(lesson.id) // idempotent in the store
      setVerdict({ kind: 'success' })
    } else if (verdict?.kind === 'checking') {
      setVerdict({ kind: cube === tryInitial ? 'no-moves' : 'retry', at: cube })
    }
  }, [mode, challenge, drained, cube, tryInitial, verdict, store, lesson.id])

  if (algorithms.length === 0) return null

  /** Make `alg`'s player the one on screen; anything else that was playing is paused. */
  const activate = (alg: Algorithm) => {
    for (const [id, p] of Object.entries(playbacks)) if (id !== alg.id) p.pause()
    setShownId(alg.id)
    setMode('watch')
    setVerdict(null)
  }

  /** Fresh cube + playback for `alg` (the old one is dropped). */
  const restart = (alg: Algorithm, autoplay: boolean) => {
    const fresh = makePlayback(alg, goal, reducedMotion)
    if (autoplay) fresh.play()
    setPlaybacks((prev) => ({ ...prev, [alg.id]: fresh }))
    setController(createTwistController({ initial: setupStateFor(alg, goal) })) // an unstarted algorithm shows the learner's own cube
    activate(alg)
  }

  const startTry = () => {
    for (const p of Object.values(playbacks)) p.pause()
    setController(createTwistController({ initial: tryInitial }))
    setMode('try')
    setVerdict(null)
  }

  const check = () => {
    if (verdict?.kind !== 'success') setVerdict({ kind: 'checking' })
  }

  const stale = verdict && 'at' in verdict && verdict.at !== cube
  const shownVerdict = stale ? null : verdict

  // Until an algorithm is started the learner's own cube is on screen (free to twist);
  // once it is, the scene shows that algorithm's playback instead (which ignores twists).
  const engaged = mode === 'watch' && shown && shownSnap && shownSnap.status !== 'idle'
  const sceneController = engaged ? shown.view : controller
  const shownAlg = algorithms.find((a) => a.id === shownId)
  const shownIndex = mode === 'watch' && shownSnap ? currentMoveIndex(shownSnap) : -1
  const nowMove = shownAlg && shownIndex >= 0 ? shownAlg.moves[shownIndex] : undefined
  const caption = nowMove ? describeMove(nowMove, t) : null

  return (
    <div className="ct-demo">
      <div className="ct-lesson-scene">
        <CubeScene controller={sceneController} />
        {nowMove && caption && (
          <p className="ct-caption">
            <b>{formatMoves([nowMove])}</b>
            <span className="ct-caption-long">{caption.long}</span>
            <span className="ct-caption-short">{caption.short}</span>
          </p>
        )}
      </div>
      {copy}
      <LessonVisualGuide cards={lessonVisuals(lesson.id)} />
      {algorithms.map((alg) => {
        const step = alg.id === shownId ? shownIndex : -1
        const landed = alg.id === shownId && mode === 'watch' && shownSnap?.status === 'finished'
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
                <li key={i} className={`ct-move${i < step || landed ? ' ct-move-past' : ''}`} aria-current={i === step ? 'step' : undefined}>
                  {formatMoves([m])}
                </li>
              ))}
            </ol>
            <PlayerBar
              playback={playbacks[alg.id]}
              reducedMotion={reducedMotion}
              playLabel={t('lesson.play')}
              onInteract={() => activate(alg)}
              onReplay={() => restart(alg, true)}>
              <button type="button" className="ct-btn ct-btn-secondary" onClick={() => restart(alg, false)}>
                {t('practice.playback.restart')}
              </button>
              {challenge?.id === alg.id && mode === 'watch' && (
                <button type="button" className="ct-btn ct-btn-secondary" onClick={startTry}>
                  <Icon name="hand" />
                  {t('lesson.tryIt')}
                </button>
              )}
            </PlayerBar>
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
          <p className={`ct-feedback${shownVerdict ? ` ct-feedback-${shownVerdict.kind}` : ''}`} role="status" aria-live="polite">
            {shownVerdict?.kind === 'checking' && t('tryit.checking')}
            {shownVerdict?.kind === 'success' && t('tryit.success', { name: text.algorithms[challenge.id].name })}
            {shownVerdict?.kind === 'retry' && t('tryit.retry')}
            {shownVerdict?.kind === 'no-moves' && t('tryit.noMoves')}
          </p>
        </div>
      )}
    </div>
  )
}
