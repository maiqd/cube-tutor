import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { cubeTypes } from '../../core/registry'
import { CubeScene } from '../scene/CubeScene'
import { prefersReducedMotion } from '../scene/reducedMotion'
import { createTwistController } from '../scene/twistController'
import { progressStore } from '../state/progressStore'

const COMING_SOON = ['2x2', '4x4', 'Pyraminx']

const hasProgress = (s: { completedLessons: string[] }) => s.completedLessons.length > 0

export function Home({ store = progressStore }: { store?: typeof progressStore }) {
  // prefers-reduced-motion is read once, when the controller/scene is created.
  const [reducedMotion] = useState(prefersReducedMotion)
  const [controller] = useState(() => createTwistController({ reducedMotion }))
  const started = useStore(store, hasProgress)
  const [cubeType, setCubeType] = useState('3x3')

  return (
    <div className="ct-home">
      <div className="ct-hero" style={{ width: '100%' }}>
        <CubeScene controller={controller} autoRotate={!reducedMotion} />
      </div>
      <h1>Cube Tutor</h1>
      <p>Learn to solve the cube, one small step at a time.</p>
      <Link className="ct-cta" to="/path">
        {started ? 'Continue' : 'Learn the 3x3'}
      </Link>
      <fieldset className="ct-picker">
        <legend>Cube type</legend>
        {[...cubeTypes.keys()].map((id) => (
          <label key={id}>
            <input type="radio" name="cube-type" value={id} checked={cubeType === id} onChange={() => setCubeType(id)} />
            <span>{id}</span>
          </label>
        ))}
        {COMING_SOON.map((id) => (
          <label key={id}>
            <input type="radio" name="cube-type" value={id} disabled />
            <span>{id}</span>
            <span className="ct-badge">soon</span>
          </label>
        ))}
      </fieldset>
    </div>
  )
}
