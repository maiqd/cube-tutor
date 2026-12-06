import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { cubeTypes } from '../../core/registry'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Stage } from '../../core/curriculum/types'
import { Icon, type IconName } from '../icons'
import { CubeScene } from '../scene/CubeScene'
import { useReducedMotion } from '../scene/reducedMotion'
import { createTwistController } from '../scene/twistController'
import { progressStore, selectStageStatuses } from '../state/progressStore'
import { useCurriculumText } from '../../i18n'

const COMING_SOON = ['2x2', '4x4', 'Pyraminx']

const stages: Stage[] = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)

type Status = 'locked' | 'in-progress' | 'done'
const STATE: Record<Status, { word: string; icon: IconName }> = {
  done: { word: 'Done', icon: 'check' },
  'in-progress': { word: "You're here", icon: 'pin' },
  locked: { word: 'Locked', icon: 'lock' },
}

export function Home({ store = progressStore }: { store?: typeof progressStore }) {
  const reducedMotion = useReducedMotion()
  const text = useCurriculumText()
  const [controller] = useState(() => createTwistController())
  const completedLessons = useStore(store, (s) => s.completedLessons)
  const [cubeType, setCubeType] = useState('3x3')

  const started = completedLessons.length > 0
  const statuses = useMemo(
    () => selectStageStatuses({ completedLessons, soundOn: false }, beginnerCurriculum),
    [completedLessons],
  )
  const doneCount = stages.filter((s) => statuses[s.id] === 'done').length
  const current = stages.find((s) => statuses[s.id] === 'in-progress')
  const currentSub = current
    ? `Stage ${stages.indexOf(current) + 1} · ${text.stages[current.id].title}`
    : `All ${stages.length} stages done`

  return (
    <div className="ct-home">
      <div className="ct-hero-wrap">
        <div className="ct-hero">
          <CubeScene controller={controller} autoRotate={!reducedMotion} />
        </div>
      </div>

      <div className="ct-home-copy">
        <p className="ct-eyebrow ct-eyebrow-night">Beginner method · 3x3</p>
        <h1>
          Cube <span className="ct-mark">Tutor</span>
        </h1>
        <p className="ct-tagline">Learn to solve the cube, one small step at a time.</p>
        <div className="ct-cta-row">
          <Link className="ct-cta" to="/path">
            {started ? (
              <>
                <span>Continue</span>
                <span className="ct-cta-sub">{currentSub}</span>
              </>
            ) : (
              'Learn the 3x3'
            )}
          </Link>
          <Link className="ct-btn ct-btn-secondary" to="/practice">
            Practice
          </Link>
        </div>
        <fieldset className="ct-picker">
          <legend className="ct-eyebrow">Pick your puzzle</legend>
          {[...cubeTypes.keys()].map((id) => (
            <label key={id} className="ct-chip">
              <input type="radio" name="cube-type" value={id} checked={cubeType === id} onChange={() => setCubeType(id)} />
              <Icon name="check" />
              <span>{id}</span>
            </label>
          ))}
          {COMING_SOON.map((id) => (
            <label key={id} className="ct-chip">
              <input type="radio" name="cube-type" value={id} disabled />
              <span>{id}</span>
              <span className="ct-badge">soon</span>
            </label>
          ))}
        </fieldset>
      </div>

      <section className="ct-card ct-path-card" aria-labelledby="home-path">
        <div className="ct-path-head">
          <h2 id="home-path">
            <span className="ct-title-toybox">Your path</span>
            <span className="ct-title-night">Your splits</span>
          </h2>
          <p>
            {doneCount} of {stages.length} stages done
          </p>
        </div>
        <progress className="ct-meter" max={stages.length} value={doneCount} aria-label="Stages done" />
        <ol className="ct-board">
          {stages.map((stage, i) => {
            const status = statuses[stage.id]
            const { word, icon } = STATE[status]
            const body = (
              <>
                <span className="ct-tile-num">{i + 1}</span>
                <span className="ct-tile-name">{text.stages[stage.id].title}</span>
                <span className="ct-tile-state">
                  <Icon name={icon} />
                  {word}
                </span>
              </>
            )
            return (
              <li key={stage.id}>
                {status === 'locked' ? (
                  <span className="ct-tile ct-tile-locked" aria-disabled="true">
                    {body}
                  </span>
                ) : (
                  <Link
                    className={`ct-tile ct-tile-${status}`}
                    to={`/learn/${stage.id}`}
                    aria-current={status === 'in-progress' ? 'step' : undefined}
                  >
                    {body}
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
