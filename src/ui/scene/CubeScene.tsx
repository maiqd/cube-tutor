import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useStore } from 'zustand'
import type { CubeState, Move } from '../../core/cube/types'
import { CubeMesh } from './CubeMesh'
import { isSliceKey, MoveKeyBuffer } from './inputMap'
import { HINT_KEY_MS, MiddleLayerHint, useTransientHint } from './MiddleLayerHint'
import { useReducedMotion } from './reducedMotion'
import type { TwistController } from './twistController'
import { twistSound } from '../sound'
import { themeStore } from '../state/themeStore'
import { tourStore } from '../state/tourStore'
import { themes } from '../theme'

declare global {
  interface Window {
    /** Test/debug hook (e2e drives the cube through this). */
    __cubeTutor?: { readonly cube: CubeState; enqueue(moves: Move[]): void }
  }
}

/** The only clock: ticks unconditionally every frame (reduced-motion queues apply on the next tick). */
function Ticker({ controller }: { controller: TwistController }) {
  useFrame((_, delta) => controller.tick(delta * 1000), -1)
  return null
}

/** Calls onReady once, after the first frame has rendered (meshes are then raycastable). */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    done.current = true
    // Runs before this frame's render; defer one more frame so matrices are rendered/updated.
    requestAnimationFrame(onReady)
  })
  return null
}

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph'])

function isTextTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false
  return t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'
}

interface Props {
  controller: TwistController
  /** Slowly orbit the camera (Home hero). Suppressed under prefers-reduced-motion. */
  autoRotate?: boolean
  /** Optional facelet indices (`0..53`) to spotlight on the 3D cube. */
  highlight?: readonly number[]
}

export function CubeScene({ controller, autoRotate = false, highlight }: Props) {
  const cube = useSyncExternalStore(controller.subscribe, () => controller.cube)
  const [ready, setReady] = useState(false)
  const hint = useTransientHint()
  const showHint = hint.show

  // Global keyboard: letters (+ ' or 2) → MoveKeyBuffer → controller.
  useEffect(() => {
    const buffer = new MoveKeyBuffer()
    const send = (moves: Move[]) => {
      if (moves.length > 0) controller.enqueue(moves)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (MODIFIER_KEYS.has(e.key) || isTextTarget(e.target)) return
      // The walkthrough owns the keyboard while open (read-only tour): keys never become moves.
      if (tourStore.getState().active !== null) {
        send(buffer.flush())
        return
      }
      if (isSliceKey(e.key)) {
        send(buffer.flush())
        showHint(HINT_KEY_MS)
        return
      }
      send(buffer.push(e.key))
    }
    const onBlur = () => send(buffer.flush())
    // A pointer press anywhere also ends a typed move: a lone pending letter (e.g. a
    // final plain "F") lands before a click (e.g. "Check my answer") or a drag.
    const onPointerDown = () => send(buffer.flush())
    window.addEventListener('keydown', onKey)
    window.addEventListener('blur', onBlur)
    window.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('pointerdown', onPointerDown, true)
      send(buffer.flush())
    }
  }, [controller, showHint])

  // One soft click per completed twist (gated by the Sound toggle inside twistSound).
  useEffect(() => {
    let last = controller.cube
    return controller.subscribe(() => {
      if (controller.cube === last) return
      last = controller.cube
      twistSound.play()
    })
  }, [controller])

  useEffect(() => {
    const hook = {
      get cube() {
        return controller.cube
      },
      enqueue: (moves: Move[]) => controller.enqueue(moves),
    }
    window.__cubeTutor = hook
    return () => {
      if (window.__cubeTutor === hook) delete window.__cubeTutor
    }
  }, [controller])

  const themeName = useStore(themeStore, (s) => s.theme)
  const bg = themes[themeName].bg
  const reduced = useReducedMotion()
  const spin = autoRotate && !reduced

  return (
    <div
      className="cube-scene"
      data-tour="cube"
      data-scene-ready={ready || undefined}
      data-auto-rotate={spin || undefined}
      data-scene-bg={bg}
      data-highlight-count={highlight && highlight.length > 0 ? highlight.length : undefined}
    >
      {/* No scene background: the page, sun disc or spotlight behind the canvas shows through. */}
      <Canvas camera={{ position: [4.2, 3.6, 5.4], fov: 40 }} dpr={[1, 2]} gl={{ alpha: true }}>
        <ambientLight intensity={1.4} />
        <directionalLight position={[5, 8, 6]} intensity={1.6} />
        <directionalLight position={[-6, -4, -5]} intensity={0.6} />
        <Ticker controller={controller} />
        <FirstFrame onReady={() => setReady(true)} />
        <CubeMesh controller={controller} cube={cube} highlight={highlight} onMiddleDrag={() => showHint()} />
        <OrbitControls makeDefault enablePan={false} enableZoom={false} autoRotate={spin} autoRotateSpeed={1} />
      </Canvas>
      <MiddleLayerHint visible={hint.visible} onDismiss={hint.dismiss} onPause={hint.pause} onResume={hint.resume} />
    </div>
  )
}
