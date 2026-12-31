import { useEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useStore } from 'zustand'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Group, Mesh, MeshStandardMaterial, Plane, Quaternion, Raycaster, Shape, ShapeGeometry, Vector2, Vector3 } from 'three'
import type { Vec } from '../../core/cube/cube3'
import type { CubeState, Move } from '../../core/cube/types'
import { CUBIES, dragToMove, inLayer, layerRotation, STICKER_COLORS } from './cubeGeometry'
import { useReducedMotion } from './reducedMotion'
import { computeStickerHighlight } from './stickerHighlight'
import type { TwistController } from './twistController'
import { themeStore } from '../state/themeStore'
import { themes } from '../theme'

const BODY_SIZE = 0.96
const GHOST_STICKER_COLOR = '#4a4f5c'
/** Sticker sits 0.01 outside the body face: no z-fighting at normal camera distances. */
const STICKER_OFFSET = BODY_SIZE / 2 + 0.01

/** Rounded square sticker (+z facing), `size` wide with corner `radius`. */
function roundedSticker(size: number, radius: number): ShapeGeometry {
  const h = size / 2
  const r = Math.min(radius, h)
  const shape = new Shape()
  shape.moveTo(-h + r, -h)
  shape.lineTo(h - r, -h)
  shape.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false)
  shape.lineTo(h, h - r)
  shape.absarc(h - r, h - r, r, 0, Math.PI / 2, false)
  shape.lineTo(-h + r, h)
  shape.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-h, -h + r)
  shape.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false)
  return new ShapeGeometry(shape, 6)
}
/** World-units of drag along the face plane before a gesture commits to a move. */
const DRAG_THRESHOLD = 0.3

/** Euler that turns a +z-facing plane to face along `n` (axis-aligned normals only). */
function stickerRotation(n: Vec): [number, number, number] {
  if (n[0] !== 0) return [0, (n[0] * Math.PI) / 2, 0]
  if (n[1] !== 0) return [(-n[1] * Math.PI) / 2, 0, 0]
  return [0, n[2] > 0 ? 0 : Math.PI, 0]
}

interface Props {
  controller: TwistController
  /** Called when a drag starts on a middle band (no face move maps to it). */
  onMiddleDrag?: () => void
  /** Latest cube from useSyncExternalStore; useFrame also repaints straight from controller.cube. */
  cube: CubeState
  /** Optional facelet indices (`0..53`) to spotlight on the 3D cube while dimming the rest. */
  highlight?: readonly number[]
}

/**
 * 26 cubies coloured from the facelet state. All per-frame work (layer rotation,
 * repainting when controller.cube changes) happens in one useFrame that reads the
 * controller directly, so colours and rotation always come from the same snapshot:
 * when a move completes, the frame that shows the new colours also drops the
 * rotation — no snap. Subscribers are not notified for mid-turn progress, which is
 * why progress/current are read here rather than via React state.
 */
export function CubeMesh({ controller, cube, onMiddleDrag, highlight }: Props) {
  const look = themes[useStore(themeStore, (t) => t.theme)].cube
  const reducedMotion = useReducedMotion()
  const stickerGeometry = useMemo(() => roundedSticker(look.sticker, look.stickerRadius), [look])
  const highlightSet = useMemo(() => (highlight && highlight.length > 0 ? new Set(highlight) : null), [highlight])
  const middleDrag = useRef(onMiddleDrag)
  middleDrag.current = onMiddleDrag
  const cubieRefs = useRef<(Group | null)[]>([])
  const materials = useRef<(MeshStandardMaterial | null)[]>([])
  const painted = useRef<CubeState | null>(null)
  const paintedHighlight = useRef<ReadonlySet<number> | null>(null)
  const pulsePhase = useRef(Math.PI / 2)
  const { camera, gl, controls } = useThree()
  const gesture = useRef<{ normal: Vec; pos: Vec; start: Vector3; plane: Plane } | null>(null)

  useFrame((_, delta) => {
    const state = controller.cube
    const stateChanged = painted.current !== state
    const highlightChanged = paintedHighlight.current !== highlightSet
    const pulsing = highlightSet !== null && !reducedMotion
    if (pulsing) pulsePhase.current += delta * 4
    else pulsePhase.current = Math.PI / 2

    if (stateChanged || highlightChanged || pulsing) {
      for (let i = 0; i < 54; i++) {
        const mat = materials.current[i]
        if (!mat) continue
        const base = STICKER_COLORS[state[i]] ?? GHOST_STICKER_COLOR
        const vis = computeStickerHighlight(i, base, highlightSet, pulsePhase.current)
        mat.color.set(vis.color)
        mat.emissive.set(vis.emissive)
        mat.emissiveIntensity = vis.emissiveIntensity
      }
      painted.current = state
      paintedHighlight.current = highlightSet
    }
    const move: Readonly<Move> | null = controller.current
    let q: Quaternion | null = null
    if (move) {
      const { axis, angle } = layerRotation(move)
      q = new Quaternion().setFromAxisAngle(new Vector3(...axis), angle * controller.progress)
    }
    CUBIES.forEach((c, i) => {
      const g = cubieRefs.current[i]
      if (!g) return
      if (q && move && inLayer(c.pos, move.face)) {
        g.position.set(...c.pos).applyQuaternion(q)
        g.quaternion.copy(q)
      } else {
        g.position.set(...c.pos)
        g.quaternion.identity()
      }
    })
  })

  // Face-drag gesture: window listeners so the drag keeps tracking off the cube.
  useEffect(() => {
    const raycaster = new Raycaster()
    const ndc = new Vector2()
    const hit = new Vector3()
    const orbit = controls as unknown as { enabled: boolean } | null
    const end = () => {
      if (!gesture.current) return
      gesture.current = null
      if (orbit) orbit.enabled = true
    }
    const onMove = (e: PointerEvent) => {
      const g = gesture.current
      if (!g) return
      const rect = gl.domElement.getBoundingClientRect()
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      if (!raycaster.ray.intersectPlane(g.plane, hit)) return
      const drag = hit.clone().sub(g.start)
      if (drag.length() < DRAG_THRESHOLD) return
      const m = dragToMove(g.normal, g.pos, [drag.x, drag.y, drag.z])
      if (m) controller.enqueue([m])
      else middleDrag.current?.()
      end()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      end()
    }
  }, [camera, gl, controls, controller])

  const onStickerDown = (normal: Vec, pos: Vec) => (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    const n = new Vector3(...normal)
    gesture.current = { normal, pos, start: e.point.clone(), plane: new Plane().setFromNormalAndCoplanarPoint(n, e.point) }
    const orbit = controls as unknown as { enabled: boolean } | null
    if (orbit) orbit.enabled = false
  }

  return (
    <group>
      {CUBIES.map((c, i) => (
        <group key={c.pos.join(',')} ref={(g) => void (cubieRefs.current[i] = g)} position={c.pos}>
          <group>
            <RoundedBox args={[BODY_SIZE, BODY_SIZE, BODY_SIZE]} radius={look.bodyRadius} smoothness={3}>
              <meshStandardMaterial color={look.plastic} roughness={0.6} />
            </RoundedBox>
          </group>
          {c.stickers.map((s) => (
            <mesh
              key={s.index}
              name={`sticker-${s.index}`}
              position={s.normal.map((x) => x * STICKER_OFFSET) as Vec}
              rotation={stickerRotation(s.normal)}
              onPointerDown={onStickerDown(s.normal, c.pos)}
              ref={(m: Mesh | null) => void (materials.current[s.index] = (m?.material as MeshStandardMaterial) ?? null)}
            >
              <primitive object={stickerGeometry} attach="geometry" />
              <meshStandardMaterial color={STICKER_COLORS[cube[s.index]] ?? GHOST_STICKER_COLOR} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
