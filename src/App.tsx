import { useState } from 'react'
import { CubeScene } from './ui/scene/CubeScene'
import { prefersReducedMotion } from './ui/scene/reducedMotion'
import { createTwistController } from './ui/scene/twistController'

function App() {
  // prefers-reduced-motion is read once, when the controller is created.
  const [controller] = useState(() => createTwistController({ reducedMotion: prefersReducedMotion() }))
  return (
    <main>
      <h1>Cube Tutor</h1>
      <div style={{ height: '70vh' }}>
        <CubeScene controller={controller} />
      </div>
    </main>
  )
}

export default App
