import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { formatMoves } from '../../core/cube/moves'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Algorithm, Stage } from '../../core/curriculum/types'
import { CubeScene } from '../scene/CubeScene'
import { prefersReducedMotion } from '../scene/reducedMotion'
import { createTwistController, type TwistController } from '../scene/twistController'
import { progressStore, selectStageStatuses } from '../state/progressStore'

type Store = typeof progressStore

const stages: Stage[] = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)
const entries = stages.flatMap((stage) => stage.algorithms.map((alg) => ({ stage, alg })))

/**
 * Route `/library`. One shared scene: Play replays an algorithm from a clean solved
 * cube on a fresh controller (the same pattern as Lesson). An algorithm is learned when
 * its stage is done. Unlearned cards are greyed AND say "Locked" / "Unlock at stage: ...";
 * their notation stays visible (greyed) so the library doubles as a preview, but they
 * have no Play button.
 */
export function Library({ store = progressStore }: { store?: Store }) {
  const completedLessons = useStore(store, (s) => s.completedLessons)
  const statuses = useMemo(
    () => selectStageStatuses({ completedLessons, soundOn: false }, beginnerCurriculum),
    [completedLessons],
  )

  // prefers-reduced-motion is read once on mount; playback then applies instantly.
  const [reducedMotion] = useState(prefersReducedMotion)
  const [controller, setController] = useState<TwistController>(() => createTwistController({ reducedMotion }))
  const [playingId, setPlayingId] = useState<string | null>(null)

  const queue = useSyncExternalStore(controller.subscribe, () => controller.queue)
  const phase = useSyncExternalStore(controller.subscribe, () => controller.phase)
  const drained = queue.length === 0 && phase === 'idle'

  useEffect(() => {
    if (drained && playingId !== null) setPlayingId(null)
  }, [drained, playingId])

  const play = (alg: Algorithm) => {
    if (!drained) return
    const c = createTwistController({ reducedMotion })
    c.enqueue(alg.moves)
    setController(c)
    setPlayingId(alg.id)
  }

  return (
    <section className="ct-library">
      <header>
        <h1>Algorithm library</h1>
        <p className="ct-lesson-goal">Every algorithm you have learned, ready to replay. The rest unlock as you finish their stage.</p>
      </header>
      <div className="ct-lesson-scene">
        <CubeScene controller={controller} />
      </div>
      <ul className="ct-cards" aria-label="Algorithms">
        {entries.map(({ stage, alg }) => {
          const learned = statuses[stage.id] === 'done'
          const step = playingId === alg.id ? alg.moves.length - queue.length : -1
          return (
            <li key={alg.id} className={`ct-card ${learned ? 'ct-card-learned' : 'ct-card-locked'}`}>
              <h2>{alg.name}</h2>
              <p className="ct-card-state">
                <span className={`ct-status ${learned ? 'ct-status-done' : ''}`}>{learned ? 'Learned' : 'Locked'}</span>
                {!learned && <span>Unlock at stage: {stage.title}</span>}
              </p>
              <p>{alg.description}</p>
              <ol className="ct-moves" aria-label={`${alg.name} moves`}>
                {alg.moves.map((m, i) => (
                  <li key={i} className="ct-move" aria-current={i === step ? 'step' : undefined}>
                    {formatMoves([m])}
                  </li>
                ))}
              </ol>
              {learned && (
                <div className="ct-actions">
                  <button type="button" className="ct-btn" disabled={!drained} aria-label={`Play ${alg.name}`} onClick={() => play(alg)}>
                    Play
                  </button>
                  <Link className="ct-btn ct-btn-secondary" to={`/learn/${stage.id}`} aria-label={`See it in a lesson: ${alg.name}`}>
                    See it in a lesson
                  </Link>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
