import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { engine3x3, permuteIndices, recolorCubeY, SOLVED_3x3 } from '../../core/cube/cube3'
import { formatMoves, parseNotation } from '../../core/cube/moves'
import type { CubeState, Face, Move } from '../../core/cube/types'
import { crossSolver, isCrossSolved } from '../../core/solver/cross'
import { useT } from '../../i18n'
import { Icon } from '../icons'
import { PlayerBar } from '../PlayerBar'
import { stageDiagram } from '../path/stageDiagrams'
import { createPlayback, currentMoveIndex, locateMove, type Playback } from '../practice/playback'
import { CubeScene } from '../scene/CubeScene'
import { useReducedMotion } from '../scene/reducedMotion'
import { createTwistController, type TwistController } from '../scene/twistController'
import { StickerDiagram } from '../StickerDiagram'
import { AlgorithmBeats } from './AlgorithmBeats'
import { FrontFaceToggle } from './FrontFaceToggle'
import { LessonCaseBar } from './LessonCaseBar'
import { lessonGuideFor, type GuideCase, type LessonGuide } from './lessonGuide'
import { LessonGuideSteps } from './LessonGuideSteps'
import { LessonVisualGuide } from './LessonVisualGuide'
import { DAISY_STEPS, lessonVisuals } from './lessonVisuals'
import { describeMove } from './moveCaption'

type Kind = 'hold' | 'moves' | 'cross'

/** Lessons that teach without an algorithm still get something to look at and touch. */
const PLAYGROUNDS: Record<string, Kind> = {
  'notation-hold': 'hold',
  'notation-moves': 'moves',
  'cross-build': 'cross',
}

const FACES: Face[] = ['U', 'D', 'L', 'R', 'F', 'B']
const TURNS: Move['turn'][] = ['', "'", '2']
const EXAMPLE = "R U R'"
/** A jumbled cube to practise the cross on. */
const CROSS_PRACTICE = parseNotation("F R U' L' D2 B R2 U")
/** The notation lesson turns slowly: each move has to be seen to be understood. */
const SLOW_MS = 500

function makeController(kind: Kind, frontRot = 0): TwistController {
  if (kind === 'moves') return createTwistController({ initial: recolorCubeY(SOLVED_3x3, frontRot), durationMs: SLOW_MS })
  if (kind === 'cross') return createTwistController({ initial: engine3x3.applyMoves(SOLVED_3x3, CROSS_PRACTICE) })
  return createTwistController({ initial: recolorCubeY(SOLVED_3x3, frontRot) })
}

/**
 * The scene (and a picture or a move palette) for a lesson that has no algorithm to play,
 * or a guide-driven combo scene for `permute-corners-edges`.
 */
export function LessonPlayground({ lessonId, copy }: { lessonId: string; copy: ReactNode }) {
  const kind = PLAYGROUNDS[lessonId]
  const guide = lessonGuideFor(lessonId)
  if (!kind) {
    if (guide?.comboId && guide.comboMoves) {
      return <ComboLesson key={lessonId} lessonId={lessonId} guide={guide} copy={copy} />
    }
    const cards = lessonVisuals(lessonId)
    return (
      <>
        {copy}
        <LessonVisualGuide cards={cards} />
      </>
    )
  }
  return <Playground key={lessonId} lessonId={lessonId} kind={kind} guide={guide} copy={copy} />
}

const COMBO_SPEED = 0.5
const COMBO_GAP_MS = 350
const noSub = () => () => {}
const noSnap = () => null

function ComboLesson({ lessonId, guide, copy }: { lessonId: string; guide: LessonGuide; copy: ReactNode }) {
  const t = useT()
  const reducedMotion = useReducedMotion()
  const cases = guide.cases ?? []
  const canonicalCase = cases.find((c) => c.canonical) ?? cases[0]
  const beats = guide.comboId ? (guide.beats?.[guide.comboId] ?? []) : []
  const beatSteps = beats.map((b) => b.moves)
  const flatMoves = beatSteps.flat()

  const [frontRot, setFrontRot] = useState(0)
  const [activeCaseId, setActiveCaseId] = useState<string>(cases[0]?.id ?? '')
  const [spotlightSource, setSpotlightSource] = useState<{ kind: 'none' } | { kind: 'chip'; id: string } | { kind: 'case' }>(
    cases.length > 0 ? { kind: 'case' } : { kind: 'none' },
  )
  const activeCase = cases.find((c) => c.id === activeCaseId) ?? cases[0]

  const makeComboPlayback = (c: GuideCase | undefined, rot: number) =>
    createPlayback(createTwistController({ initial: recolorCubeY(c?.state ?? SOLVED_3x3, rot) }), beatSteps, {
      instant: reducedMotion,
      speed: COMBO_SPEED,
      gapMs: COMBO_GAP_MS,
    })

  const [controller, setController] = useState<TwistController>(() =>
    createTwistController({ initial: recolorCubeY(activeCase?.state ?? SOLVED_3x3, 0) }),
  )
  const [playback, setPlayback] = useState<Playback>(() => makeComboPlayback(activeCase, 0))
  const [beatPlay, setBeatPlay] = useState<{ beatIndex: number; playback: Playback } | null>(null)

  const snap = useSyncExternalStore(playback.subscribe, playback.getSnapshot)
  const beatSnap = useSyncExternalStore(beatPlay ? beatPlay.playback.subscribe : noSub, beatPlay ? beatPlay.playback.getSnapshot : noSnap)

  const selectCase = (caseId: string) => {
    const next = cases.find((c) => c.id === caseId)
    if (!next) return
    playback.pause()
    beatPlay?.playback.pause()
    setBeatPlay(null)
    setActiveCaseId(next.id)
    setSpotlightSource({ kind: 'case' })
    setPlayback(makeComboPlayback(next, frontRot))
    setController(createTwistController({ initial: recolorCubeY(next.state, frontRot) }))
  }

  const rotateFront = () => {
    const nextRot = (frontRot + 1) % 4
    playback.pause()
    beatPlay?.playback.pause()
    setBeatPlay(null)
    setFrontRot(nextRot)
    setPlayback(makeComboPlayback(activeCase, nextRot))
    setController(createTwistController({ initial: recolorCubeY(activeCase?.state ?? SOLVED_3x3, nextRot) }))
  }

  const restart = (autoplay: boolean) => {
    playback.pause()
    beatPlay?.playback.pause()
    setBeatPlay(null)
    const fresh = makeComboPlayback(activeCase, frontRot)
    if (autoplay) fresh.play()
    setPlayback(fresh)
    setController(createTwistController({ initial: recolorCubeY(activeCase?.state ?? SOLVED_3x3, frontRot) }))
  }

  const selectBeat = (beatIndex: number) => {
    const b = beats[beatIndex]
    if (!b) return
    playback.pause()
    beatPlay?.playback.pause()
    const targetCase = canonicalCase
    if (targetCase && activeCase?.id !== targetCase.id) {
      setActiveCaseId(targetCase.id)
    }
    setPlayback(makeComboPlayback(targetCase, frontRot))
    const base = recolorCubeY(targetCase?.state ?? SOLVED_3x3, frontRot)
    const before = beats.slice(0, beatIndex).flatMap((x) => [...x.moves])
    const start = engine3x3.applyMoves(base, before)
    const p = createPlayback(createTwistController({ initial: start }), [b.moves], {
      instant: reducedMotion,
      speed: COMBO_SPEED,
      gapMs: COMBO_GAP_MS,
    })
    p.play()
    setController(createTwistController({ initial: start }))
    setBeatPlay({ beatIndex, playback: p })
  }

  const engaged = !beatPlay && snap.status !== 'idle'
  const isPlaying = engaged && snap.status === 'playing'
  const sceneController = beatPlay ? beatPlay.playback.view : engaged ? playback.view : controller
  const shownIndex = engaged ? currentMoveIndex(snap) : -1
  const beatMoveIdx = beatPlay && beatSnap ? currentMoveIndex(beatSnap) : -1
  const nowMove = beatPlay ? beats[beatPlay.beatIndex]?.moves[beatMoveIdx] : shownIndex >= 0 ? flatMoves[shownIndex] : undefined
  const caption = nowMove ? describeMove(nowMove, t) : null
  const loc = shownIndex >= 0 ? locateMove(beatSteps, shownIndex) : null
  const activeBeatIndex = beatPlay ? beatPlay.beatIndex : loc ? loc.step : -1

  let highlight: readonly number[] = []
  if (beatPlay) {
    const b = beats[beatPlay.beatIndex]
    const landed = beatSnap ? (beatSnap.status === 'finished' ? b.moves.length : beatSnap.done) : 0
    highlight = permuteIndices(b.highlight, b.moves.slice(0, landed))
  } else if (!isPlaying && spotlightSource.kind === 'chip') {
    highlight = guide.spotlights[spotlightSource.id]?.stickers ?? []
  } else if (engaged && loc) {
    const b = beats[loc.step]
    const landed = !snap.busy ? loc.move + 1 : loc.move
    highlight = permuteIndices(b.highlight, b.moves.slice(0, landed))
  } else if (spotlightSource.kind === 'case') {
    highlight = activeCase?.highlight ?? []
  }

  const activeChipId = !beatPlay && !isPlaying && spotlightSource.kind === 'chip' ? spotlightSource.id : null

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
        {guide.canRotateFront && <FrontFaceToggle frontRot={frontRot} onRotate={rotateFront} />}
        {cases.length > 0 && <LessonCaseBar cases={cases} activeCaseId={activeCase?.id ?? cases[0].id} onSelectCase={selectCase} />}
      </div>
      {copy}
      <LessonGuideSteps
        guide={guide}
        activeSpotlight={activeChipId}
        onToggleSpotlight={(id) => {
          beatPlay?.playback.pause()
          setBeatPlay(null)
          setSpotlightSource((cur) => (cur.kind === 'chip' && cur.id === id ? { kind: 'none' } : { kind: 'chip', id }))
        }}
        onClearSpotlight={() => {
          beatPlay?.playback.pause()
          setBeatPlay(null)
          setSpotlightSource({ kind: 'none' })
        }}
      />
      <section className="ct-algorithm" aria-label={t('guide.comboName')}>
        <div className="ct-alg-head">
          <h3>{t('guide.comboName')}</h3>
          <span>
            {shownIndex >= 0
              ? t('lesson.moveOf', { n: Math.min(shownIndex + 1, flatMoves.length), total: flatMoves.length })
              : t('lesson.moveCount', { n: flatMoves.length })}
          </span>
        </div>
        <p>{t('guide.comboDesc')}</p>
        <AlgorithmBeats beats={beats} activeBeatIndex={activeBeatIndex} onSelectBeat={selectBeat} />
        <PlayerBar
          playback={playback}
          reducedMotion={reducedMotion}
          playLabel={t('lesson.play')}
          onInteract={() => {
            beatPlay?.playback.pause()
            setBeatPlay(null)
          }}
          onReplay={() => restart(true)}
        >
          <button type="button" className="ct-btn ct-btn-secondary" onClick={() => restart(false)}>
            {t('practice.playback.restart')}
          </button>
        </PlayerBar>
      </section>
      <LessonVisualGuide cards={lessonVisuals(lessonId)} />
    </div>
  )
}

function Playground({ lessonId, kind, guide, copy }: { lessonId: string; kind: Kind; guide?: LessonGuide; copy: ReactNode }) {
  const t = useT()
  const [frontRot, setFrontRot] = useState(0)
  const [activeSpotlight, setActiveSpotlight] = useState<string | null>(null)
  const [controller, setController] = useState<TwistController>(() => makeController(kind, 0))
  const [last, setLast] = useState<Move | null>(null)
  const [hintPlan, setHintPlan] = useState<{ cube: CubeState; moves: Move[] } | null>(null)
  const queue = useSyncExternalStore(controller.subscribe, () => controller.queue)
  const cube = useSyncExternalStore(controller.subscribe, () => controller.cube)

  const play = (moves: Move[]) => {
    setLast(moves[0])
    controller.enqueue(moves)
  }
  const reset = () => {
    setController(makeController(kind, frontRot))
    setLast(null)
    setHintPlan(null)
  }
  const rotateFront = () => {
    const nextRot = (frontRot + 1) % 4
    setFrontRot(nextRot)
    setController(makeController(kind, nextRot))
    setLast(null)
    setHintPlan(null)
  }

  const nowMove = kind === 'moves' || kind === 'cross' ? (queue[0] ?? last) : null
  const caption = nowMove ? describeMove(nowMove, t) : null
  const goal = stageDiagram('cross')
  const crossSolved = kind === 'cross' && isCrossSolved(cube)
  const crossMoves = useMemo(() => {
    if (kind !== 'cross' || crossSolved) return []
    if (hintPlan && hintPlan.cube === cube) return hintPlan.moves
    return crossSolver.solve(cube)?.moves ?? []
  }, [kind, crossSolved, hintPlan, cube])
  const playCrossHint = () => {
    if (crossMoves.length === 0) return
    const [next, ...rest] = crossMoves
    setHintPlan({ cube: engine3x3.applyMoves(cube, [next]), moves: rest })
    play([next])
  }
  const highlight = activeSpotlight && guide?.spotlights[activeSpotlight] ? guide.spotlights[activeSpotlight].stickers : []

  return (
    <div className="ct-demo" data-lesson={lessonId}>
      <div className="ct-lesson-stage">
        <div className="ct-lesson-scene">
          <CubeScene controller={controller} highlight={highlight} />
          {nowMove && caption && (
            <p className="ct-caption">
              <b>{formatMoves([nowMove])}</b>
              <span className="ct-caption-long">{caption.long}</span>
              <span className="ct-caption-short">{caption.short}</span>
            </p>
          )}
        </div>
        {guide?.canRotateFront && <FrontFaceToggle frontRot={frontRot} onRotate={rotateFront} />}
      </div>
      {copy}
      {guide && (
        <LessonGuideSteps
          guide={guide}
          activeSpotlight={activeSpotlight}
          onToggleSpotlight={(id) => setActiveSpotlight((cur) => (cur === id ? null : id))}
          onClearSpotlight={() => setActiveSpotlight(null)}
        />
      )}

      {kind === 'hold' && (
        <figure className="ct-figure">
          <StickerDiagram state={SOLVED_3x3} showFaceLetters label={t('lesson.visual.holdNetLabel')} className="ct-figure-diagram" />
          <figcaption>{t('lesson.visual.holdNet')}</figcaption>
        </figure>
      )}

      {kind === 'cross' && goal && (
        <figure className="ct-figure">
          <StickerDiagram state={goal.state} label={t('lesson.visual.crossGoalLabel')} className="ct-figure-diagram" />
          <figcaption>{t('lesson.visual.crossGoal')}</figcaption>
        </figure>
      )}

      {kind === 'cross' && (
        <details className="ct-hint-disclosure">
          <summary>{t('lesson.visual.daisySummary')}</summary>
          <LessonVisualGuide cards={DAISY_STEPS} />
        </details>
      )}

      {kind === 'moves' && (
        <section className="ct-playground" aria-label={t('lesson.visual.movesTitle')}>
          <h3>{t('lesson.visual.movesTitle')}</h3>
          <p className="ct-note">{t('lesson.visual.movesHint')}</p>
          <div className="ct-palette">
            {FACES.map((face) => (
              <div key={face} className="ct-palette-row" role="group" aria-label={t(`face.${face}`)}>
                {TURNS.map((turn) => {
                  const move: Move = { face, turn }
                  return (
                    <button key={turn} type="button" className="ct-move ct-move-btn" onClick={() => play([move])}>
                      {formatMoves([move])}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="ct-actions">
            <button type="button" className="ct-btn" onClick={() => play(parseNotation(EXAMPLE))}>
              <Icon name="play" />
              {t('lesson.visual.example', { notation: EXAMPLE })}
            </button>
          </div>
        </section>
      )}

      {kind !== 'moves' && <p className="ct-note">{t('lesson.visual.practiceHint')}</p>}
      {kind === 'cross' && (
        <p className="ct-note" role="status">
          {crossSolved ? t('lesson.visual.crossSolved') : t('lesson.visual.crossHintCount', { n: crossMoves.length })}
        </p>
      )}
      <div className="ct-actions">
        {kind === 'cross' && !crossSolved && (
          <button
            type="button"
            className="ct-btn"
            disabled={queue.length > 0 || crossMoves.length === 0}
            onClick={playCrossHint}
          >
            <Icon name="play" />
            {t('lesson.visual.crossHint')}
          </button>
        )}
        <button type="button" className="ct-btn ct-btn-secondary" onClick={reset}>
          {t('lesson.visual.reset')}
        </button>
      </div>
    </div>
  )
}
