import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { formatMoves, parseNotation } from '../../core/cube/moves'
import type { CubeState, Face, Move } from '../../core/cube/types'
import { crossSolver, isCrossSolved } from '../../core/solver/cross'
import { useT } from '../../i18n'
import { Icon } from '../icons'
import { stageDiagram } from '../path/stageDiagrams'
import { CubeScene } from '../scene/CubeScene'
import { createTwistController, type TwistController } from '../scene/twistController'
import { StickerDiagram } from '../StickerDiagram'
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

function makeController(kind: Kind): TwistController {
  if (kind === 'moves') return createTwistController({ durationMs: SLOW_MS })
  if (kind === 'cross') return createTwistController({ initial: engine3x3.applyMoves(SOLVED_3x3, CROSS_PRACTICE) })
  return createTwistController()
}

/**
 * The scene (and a picture or a move palette) for a lesson that has no algorithm to play.
 * Lessons we have no playground for just show their text.
 */
export function LessonPlayground({ lessonId, copy }: { lessonId: string; copy: ReactNode }) {
  const kind = PLAYGROUNDS[lessonId]
  if (!kind) {
    const cards = lessonVisuals(lessonId)
    return (
      <>
        {copy}
        <LessonVisualGuide cards={cards} />
      </>
    )
  }
  return <Playground key={lessonId} kind={kind} copy={copy} />
}

function Playground({ kind, copy }: { kind: Kind; copy: ReactNode }) {
  const t = useT()
  const [controller, setController] = useState<TwistController>(() => makeController(kind))
  const [last, setLast] = useState<Move | null>(null)
  const [hintPlan, setHintPlan] = useState<{ cube: CubeState; moves: Move[] } | null>(null)
  const queue = useSyncExternalStore(controller.subscribe, () => controller.queue)
  const cube = useSyncExternalStore(controller.subscribe, () => controller.cube)

  const play = (moves: Move[]) => {
    setLast(moves[0])
    controller.enqueue(moves)
  }
  const reset = () => {
    setController(makeController(kind))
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
