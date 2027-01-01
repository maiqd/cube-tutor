import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from 'zustand'
import { engine3x3, permuteIndices, recolorCubeY } from '../../core/cube/cube3'
import { formatMoves } from '../../core/cube/moves'
import type { CubeState, Move } from '../../core/cube/types'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Algorithm, Lesson as LessonData, Stage } from '../../core/curriculum/types'
import { Icon } from '../icons'
import { PlayerBar } from '../PlayerBar'
import { createPlayback, currentMoveIndex, locateMove, type Playback } from '../practice/playback'
import { useReducedMotion } from '../scene/reducedMotion'
import { AlgorithmBeats } from '../lesson/AlgorithmBeats'
import { FrontFaceToggle } from '../lesson/FrontFaceToggle'
import { LessonCaseBar } from '../lesson/LessonCaseBar'
import { lessonGuideFor, type GuideBeat, type GuideCase } from '../lesson/lessonGuide'
import { LessonGuideSteps } from '../lesson/LessonGuideSteps'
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

const makePlayback = (
  initial: CubeState,
  steps: readonly (readonly Move[])[],
  instant: boolean,
): Playback =>
  createPlayback(createTwistController({ initial }), steps, {
    instant,
    speed: PLAY_SPEED,
    gapMs: PLAY_GAP_MS,
  })

function stepsForAlgorithm(alg: Algorithm, beats: readonly GuideBeat[] | undefined, repeatCount = 1): (readonly Move[])[] {
  if (!beats || beats.length === 0) return Array.from({ length: repeatCount }, () => alg.moves)
  return Array.from({ length: repeatCount }, () => beats.map((b) => b.moves)).flat()
}

type SpotlightSource = { kind: 'none' } | { kind: 'chip'; id: string } | { kind: 'case' }

interface BeatPlayback {
  algId: string
  beatIndex: number
  playback: Playback
}

const noSubscribe = () => () => {}
const noSnapshot = () => null

/**
 * The scene plus the player bars / Try-it. Keyed by lesson, so each lesson gets its own
 * controllers. Every algorithm has its own playback (its own cube, always starting from
 * setup); the scene shows the one the learner touched last. Controllers hold no timers or
 * global listeners (CubeScene owns those and unsubscribes on controller change/unmount), so
 * replacing one is the reset and an abandoned one is simply garbage — StrictMode
 * double-inits are harmless.
 */
function LessonDemo({ stage, lesson, store, copy }: { stage: Stage; lesson: LessonData; store: Store; copy: ReactNode }) {
  const t = useT()
  const text = useCurriculumText()
  const reducedMotion = useReducedMotion()
  const guide = lessonGuideFor(lesson.id)
  const algorithms = lesson.algorithmRefs.map((id) => findAlgorithm(stage, id)).filter((a): a is Algorithm => !!a)
  const challenge = lesson.challengeAlgorithmId ? findAlgorithm(stage, lesson.challengeAlgorithmId) : undefined

  const cases = guide?.cases ?? []
  const canonicalCase: GuideCase | undefined = cases.find((c) => c.canonical) ?? cases[0]

  const [frontRot, setFrontRot] = useState(0)
  const [activeCaseId, setActiveCaseId] = useState<string | null>(cases[0]?.id ?? null)
  const [spotlightSource, setSpotlightSource] = useState<SpotlightSource>(cases.length > 0 ? { kind: 'case' } : { kind: 'none' })
  const [beatPlayback, setBeatPlayback] = useState<BeatPlayback | null>(null)

  const activeCase = cases.find((c) => c.id === activeCaseId) ?? cases[0]

  /** The learner's own cube, used before playback starts and during Try-it. */
  const goal = goalStateFor(lesson.id)
  const startStateFor = (alg: Algorithm, c: GuideCase | undefined, rot: number) =>
    recolorCubeY(c ? c.state : setupStateFor(alg, goal), rot)
  const tryInitial = challenge ? setupStateFor(challenge, goal) : goal

  const buildPlaybacks = (c: GuideCase | undefined, rot: number) =>
    Object.fromEntries(
      algorithms.map((a) => [
        a.id,
        makePlayback(startStateFor(a, c, rot), stepsForAlgorithm(a, guide?.beats?.[a.id], c?.repeatCount ?? 1), reducedMotion),
      ]),
    )

  const [controller, setController] = useState<TwistController>(() =>
    createTwistController({ initial: algorithms[0] ? startStateFor(algorithms[0], activeCase, 0) : goal }),
  )
  const [mode, setMode] = useState<'watch' | 'try'>('watch')
  const [playbacks, setPlaybacks] = useState<Record<string, Playback>>(() => buildPlaybacks(activeCase, 0))
  const [shownId, setShownId] = useState<string | undefined>(algorithms[0]?.id)
  const [verdict, setVerdict] = useState<Verdict>(null)

  const cube = useSyncExternalStore(controller.subscribe, () => controller.cube)
  const queue = useSyncExternalStore(controller.subscribe, () => controller.queue)
  const phase = useSyncExternalStore(controller.subscribe, () => controller.phase)
  const drained = queue.length === 0 && phase === 'idle'

  const shown = shownId ? playbacks[shownId] : undefined
  const shownSnap = useSyncExternalStore(shown ? shown.subscribe : noSubscribe, shown ? shown.getSnapshot : noSnapshot)
  const beatSnap = useSyncExternalStore(
    beatPlayback ? beatPlayback.playback.subscribe : noSubscribe,
    beatPlayback ? beatPlayback.playback.getSnapshot : noSnapshot,
  )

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

  const pauseAll = () => {
    for (const p of Object.values(playbacks)) p.pause()
    beatPlayback?.playback.pause()
  }

  /** Make `alg`'s player the one on screen; anything else that was playing is paused. */
  const activate = (alg: Algorithm) => {
    for (const [id, p] of Object.entries(playbacks)) if (id !== alg.id) p.pause()
    beatPlayback?.playback.pause()
    setBeatPlayback(null)
    setShownId(alg.id)
    setMode('watch')
    setVerdict(null)
  }

  /** Fresh cube + playback for `alg` (the old one is dropped). */
  const restart = (alg: Algorithm, autoplay: boolean) => {
    const fresh = makePlayback(
      startStateFor(alg, activeCase, frontRot),
      stepsForAlgorithm(alg, guide?.beats?.[alg.id], activeCase?.repeatCount ?? 1),
      reducedMotion,
    )
    if (autoplay) fresh.play()
    setPlaybacks((prev) => ({ ...prev, [alg.id]: fresh }))
    setController(createTwistController({ initial: startStateFor(alg, activeCase, frontRot) }))
    activate(alg)
  }

  const selectCase = (caseId: string) => {
    const nextCase = cases.find((c) => c.id === caseId)
    if (!nextCase) return
    pauseAll()
    setBeatPlayback(null)
    setActiveCaseId(nextCase.id)
    setSpotlightSource({ kind: 'case' })
    setMode('watch')
    setVerdict(null)
    setPlaybacks(buildPlaybacks(nextCase, frontRot))
    setController(createTwistController({ initial: startStateFor(algorithms[0], nextCase, frontRot) }))
  }

  const rotateFront = () => {
    const nextRot = (frontRot + 1) % 4
    pauseAll()
    setBeatPlayback(null)
    setFrontRot(nextRot)
    setMode('watch')
    setVerdict(null)
    setPlaybacks(buildPlaybacks(activeCase, nextRot))
    setController(createTwistController({ initial: startStateFor(algorithms[0], activeCase, nextRot) }))
  }

  const selectBeat = (alg: Algorithm, beatIndex: number) => {
    const algBeats = guide?.beats?.[alg.id]
    if (!algBeats || !algBeats[beatIndex]) return
    pauseAll()
    const targetCase = canonicalCase
    if (targetCase && activeCase?.id !== targetCase.id) {
      setActiveCaseId(targetCase.id)
    }
    // Always rebuild main playbacks cleanly so Play/Next never resumes a stale paused index.
    setPlaybacks(buildPlaybacks(targetCase, frontRot))
    const base = startStateFor(alg, targetCase, frontRot)
    const beforeMoves = algBeats.slice(0, beatIndex).flatMap((b) => [...b.moves])
    const beatStart = engine3x3.applyMoves(base, beforeMoves)
    const p = makePlayback(beatStart, [algBeats[beatIndex].moves], reducedMotion)
    p.play()
    setController(createTwistController({ initial: beatStart }))
    setBeatPlayback({ algId: alg.id, beatIndex, playback: p })
    setShownId(alg.id)
    setMode('watch')
    setVerdict(null)
  }

  const toggleSpotlight = (id: string) => {
    if (mode === 'try') return
    beatPlayback?.playback.pause()
    setBeatPlayback(null)
    setSpotlightSource((cur) => (cur.kind === 'chip' && cur.id === id ? { kind: 'none' } : { kind: 'chip', id }))
  }

  const clearSpotlight = () => {
    beatPlayback?.playback.pause()
    setBeatPlayback(null)
    setSpotlightSource({ kind: 'none' })
  }

  const startTry = () => {
    pauseAll()
    setBeatPlayback(null)
    setFrontRot(0)
    setSpotlightSource({ kind: 'none' })
    // Rebuild playbacks at frontRot = 0 so returning to watch mode via Play matches Green-front.
    setPlaybacks(buildPlaybacks(activeCase, 0))
    setController(createTwistController({ initial: tryInitial }))
    setMode('try')
    setVerdict(null)
  }

  const check = () => {
    if (verdict?.kind !== 'success') setVerdict({ kind: 'checking' })
  }

  const stale = verdict && 'at' in verdict && verdict.at !== cube
  const shownVerdict = stale ? null : verdict

  // Until an algorithm or beat is started the learner's own cube is on screen (free to twist).
  const engaged = mode === 'watch' && !beatPlayback && shown && shownSnap && shownSnap.status !== 'idle'
  const isPlaying = engaged && shownSnap.status === 'playing'
  const sceneController = beatPlayback ? beatPlayback.playback.view : engaged ? shown.view : controller
  const shownAlg = algorithms.find((a) => a.id === shownId)
  const shownBeats = shownAlg ? guide?.beats?.[shownAlg.id] : undefined
  const shownSteps = shownAlg ? stepsForAlgorithm(shownAlg, shownBeats, activeCase?.repeatCount ?? 1) : []
  const shownFlatMoves = shownSteps.flat()
  const shownIndex = mode === 'watch' && !beatPlayback && shownSnap ? currentMoveIndex(shownSnap) : -1
  const beatMoveIndex = beatPlayback && beatSnap ? currentMoveIndex(beatSnap) : -1
  const nowMove = beatPlayback
    ? (guide?.beats?.[beatPlayback.algId]?.[beatPlayback.beatIndex]?.moves[beatMoveIndex] ?? undefined)
    : shownIndex >= 0
      ? shownFlatMoves[shownIndex]
      : undefined
  const caption = nowMove ? describeMove(nowMove, t) : null

  // Compute live 3D highlight (tracking moving stickers through multi-move beats).
  // When paused/idle, an explicit spotlight chip overrides the paused beat highlight.
  let highlight: readonly number[] | undefined
  if (mode === 'try') {
    highlight = undefined
  } else if (beatPlayback) {
    const b = guide?.beats?.[beatPlayback.algId]?.[beatPlayback.beatIndex]
    if (b) {
      const landed = beatSnap ? (beatSnap.status === 'finished' ? b.moves.length : beatSnap.done) : 0
      highlight = permuteIndices(b.highlight, b.moves.slice(0, landed))
    }
  } else if (!isPlaying && spotlightSource.kind === 'chip') {
    highlight = guide?.spotlights[spotlightSource.id]?.stickers ?? []
  } else if (engaged && shownIndex >= 0 && shownBeats) {
    const loc = locateMove(shownSteps, shownIndex)
    if (loc) {
      const b = shownBeats[loc.step % shownBeats.length]
      const landedInBeat = shownSnap && !shownSnap.busy ? loc.move + 1 : loc.move
      highlight = permuteIndices(b.highlight, b.moves.slice(0, landedInBeat))
    }
  } else if (spotlightSource.kind === 'case') {
    highlight = activeCase?.highlight ?? []
  } else {
    highlight = []
  }

  const activeChipId = mode !== 'try' && !beatPlayback && !isPlaying && spotlightSource.kind === 'chip' ? spotlightSource.id : null
  const visualCards = cases.length > 0 ? lessonVisuals(lesson.id).filter((c) => c.kind === 'goal') : lessonVisuals(lesson.id)

  return (
    <div className="ct-demo">
      <div className="ct-lesson-stage">
        <div className="ct-lesson-scene">
          <CubeScene controller={sceneController} highlight={highlight} />
          {nowMove && caption && (
            <p className="ct-caption">
              <b>{formatMoves([nowMove])}</b>
              <span className="ct-caption-long">{caption.long}</span>
              <span className="ct-caption-short">{caption.short}</span>
            </p>
          )}
        </div>
        {guide?.canRotateFront && mode === 'watch' && <FrontFaceToggle frontRot={frontRot} onRotate={rotateFront} />}
        {cases.length > 0 && mode === 'watch' && (
          <LessonCaseBar cases={cases} activeCaseId={activeCase?.id ?? cases[0].id} onSelectCase={selectCase} />
        )}
      </div>
      {copy}
      {guide && (
        <LessonGuideSteps
          guide={guide}
          activeSpotlight={activeChipId}
          onToggleSpotlight={toggleSpotlight}
          onClearSpotlight={clearSpotlight}
        />
      )}
      {algorithms.map((alg) => {
        const algBeats = guide?.beats?.[alg.id]
        const repeatTotal = activeCase?.repeatCount ?? 1
        const totalMoves = alg.moves.length * repeatTotal
        const isShown = alg.id === shownId && !beatPlayback
        const step = isShown ? shownIndex : -1
        const landed = isShown && mode === 'watch' && shownSnap?.status === 'finished'
        const tokenStep = step >= 0 ? step % alg.moves.length : -1
        const loc = isShown && step >= 0 && algBeats ? locateMove(stepsForAlgorithm(alg, algBeats, repeatTotal), step) : null
        const activeBeatIndex =
          beatPlayback && beatPlayback.algId === alg.id
            ? beatPlayback.beatIndex
            : loc && algBeats
              ? loc.step % algBeats.length
              : -1
        const repeatInfo =
          repeatTotal > 1
            ? { current: step >= 0 ? Math.min(repeatTotal, Math.floor(step / alg.moves.length) + 1) : 1, total: repeatTotal }
            : null
        return (
          <section key={alg.id} className="ct-algorithm" aria-label={text.algorithms[alg.id].name}>
            <div className="ct-alg-head">
              <h3>{text.algorithms[alg.id].name}</h3>
              <span>{step >= 0
                  ? t('lesson.moveOf', { n: Math.min(step + 1, totalMoves), total: totalMoves })
                  : t('lesson.moveCount', { n: totalMoves })}</span>
            </div>
            <p>{text.algorithms[alg.id].description}</p>
            <ol className="ct-moves" aria-label={t('lesson.movesLabel', { name: text.algorithms[alg.id].name })}>
              {alg.moves.map((m, i) => (
                <li
                  key={i}
                  className={`ct-move${i < tokenStep || landed ? ' ct-move-past' : ''}`}
                  aria-current={i === tokenStep ? 'step' : undefined}
                >
                  {formatMoves([m])}
                </li>
              ))}
            </ol>
            {algBeats && (
              <AlgorithmBeats
                beats={algBeats}
                activeBeatIndex={activeBeatIndex}
                repeatInfo={repeatInfo}
                onSelectBeat={(idx) => selectBeat(alg, idx)}
              />
            )}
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
      <LessonVisualGuide cards={visualCards} />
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
