import { Quaternion, Vector3 } from 'three'
import { engine3x3, FACELETS, SOLVED_3x3, type Vec } from '../../core/cube/cube3'
import type { Face, Move, Turn } from '../../core/cube/types'
import { CUBIES, dragToMove, FACE_NORMAL, inLayer, layerRotation } from './cubeGeometry'

const FACES: Face[] = ['U', 'D', 'L', 'R', 'F', 'B']
const TURNS: Turn[] = ['', "'", '2']
const ALL_MOVES: Move[] = FACES.flatMap((face) => TURNS.map((turn) => ({ face, turn })))
// 54 distinct labels so the test tracks every individual sticker.
const LABELS = Array.from({ length: 54 }, (_, i) => String.fromCharCode(48 + i)).join('')

const key = (p: Vec, n: Vec) => [...p, ...n].map((x) => Math.round(x)).join(',')
const INDEX = new Map(FACELETS.map((f, i) => [key(f.pos, f.normal), i]))

/** Rotate every sticker in the move's layer exactly the way CubeMesh does, then read the result back as a state. */
function animateToEnd(state: string, move: Move): string {
  const { axis, angle } = layerRotation(move)
  const q = new Quaternion().setFromAxisAngle(new Vector3(...axis), angle)
  const out = state.split('')
  FACELETS.forEach((f, src) => {
    if (!inLayer(f.pos, move.face)) return
    const p = new Vector3(...f.pos).applyQuaternion(q)
    const n = new Vector3(...f.normal).applyQuaternion(q)
    const dest = INDEX.get(key([p.x, p.y, p.z], [n.x, n.y, n.z]))
    if (dest === undefined) throw new Error('rotated sticker landed off-grid')
    out[dest] = state[src]
  })
  return out.join('')
}

describe('cubies', () => {
  test('26 cubies (no core), every facelet belongs to exactly one', () => {
    expect(CUBIES).toHaveLength(26)
    expect(CUBIES.some((c) => c.pos.every((x) => x === 0))).toBe(false)
    const seen = CUBIES.flatMap((c) => c.stickers.map((s) => s.index)).sort((a, b) => a - b)
    expect(seen).toEqual(Array.from({ length: 54 }, (_, i) => i))
  })

  test('each sticker sits on its cubie with the facelet outward normal', () => {
    for (const c of CUBIES) {
      for (const s of c.stickers) {
        expect(FACELETS[s.index].pos).toEqual(c.pos)
        expect(s.normal).toEqual(FACELETS[s.index].normal)
      }
    }
  })

  test('solved colours: U yellow up, D white down, F green front, R orange right', () => {
    const colorAt = (n: Vec) =>
      new Set(CUBIES.flatMap((c) => c.stickers.filter((s) => s.normal.join() === n.join()).map((s) => SOLVED_3x3[s.index])))
    expect(colorAt([0, 1, 0])).toEqual(new Set(['Y']))
    expect(colorAt([0, -1, 0])).toEqual(new Set(['W']))
    expect(colorAt([0, 0, 1])).toEqual(new Set(['G']))
    expect(colorAt([1, 0, 0])).toEqual(new Set(['O']))
    expect(colorAt([-1, 0, 0])).toEqual(new Set(['R']))
    expect(colorAt([0, 0, -1])).toEqual(new Set(['B']))
  })
})

describe('layer rotation matches the engine (no snap at end of animation)', () => {
  test.each(ALL_MOVES.map((m) => [m.face + m.turn, m] as const))('%s', (_name, move) => {
    expect(animateToEnd(LABELS, move)).toBe(engine3x3.applyMoves(LABELS, [move]))
  })

  test('layer membership: 9 cubies per face layer', () => {
    for (const f of FACES) expect(CUBIES.filter((c) => inLayer(c.pos, f))).toHaveLength(9)
  })

  test('axis is the face normal (R/L x, U/D y, F/B z)', () => {
    expect(layerRotation({ face: 'R', turn: '' }).axis).toEqual([1, 0, 0])
    expect(layerRotation({ face: 'L', turn: '' }).axis).toEqual([-1, 0, 0])
    expect(layerRotation({ face: 'U', turn: '' }).axis).toEqual([0, 1, 0])
    expect(layerRotation({ face: 'B', turn: '2' }).axis).toEqual([0, 0, -1])
  })
})

describe('dragToMove', () => {
  test('F face right column dragged up is R', () => {
    expect(dragToMove(FACE_NORMAL.F, [1, 0, 1], [0, 1, 0])).toEqual({ face: 'R', turn: '' })
  })
  test('F face right column dragged down is R prime', () => {
    expect(dragToMove(FACE_NORMAL.F, [1, -1, 1], [0, -0.8, 0.1])).toEqual({ face: 'R', turn: "'" })
  })
  test('F face top row dragged left is U, right is U prime', () => {
    expect(dragToMove(FACE_NORMAL.F, [0, 1, 1], [-1, 0.2, 0])).toEqual({ face: 'U', turn: '' })
    expect(dragToMove(FACE_NORMAL.F, [0, 1, 1], [1, 0, 0])).toEqual({ face: 'U', turn: "'" })
  })
  test('U face front row dragged right is F', () => {
    expect(dragToMove(FACE_NORMAL.U, [0, 1, 1], [1, 0, 0])).toEqual({ face: 'F', turn: '' })
  })
  test('R face front column dragged up is F prime', () => {
    // Sticker on R face at the front edge (z=1): dragging up (+y) turns the F layer.
    // Moving the R-face sticker up = F' (F clockwise moves R-face front column down).
    expect(dragToMove(FACE_NORMAL.R, [1, 0, 1], [0, 1, 0])).toEqual({ face: 'F', turn: "'" })
  })
  test('middle slice or degenerate drag returns null', () => {
    expect(dragToMove(FACE_NORMAL.F, [0, 0, 1], [0, 1, 0])).toBeNull()
    expect(dragToMove(FACE_NORMAL.F, [1, 1, 1], [0, 0, 1])).toBeNull()
  })
  test('every drag result agrees with the geometric rotation direction', () => {
    // A sticker dragged in direction d must, under the returned move, move roughly toward d.
    for (const f of FACELETS) {
      for (const axis of [0, 1, 2]) {
        if (f.normal[axis] !== 0) continue
        for (const sign of [1, -1]) {
          const d: Vec = [0, 0, 0]
          d[axis] = sign
          const move = dragToMove(f.normal, f.pos, d)
          if (!move) continue
          const { axis: ax, angle } = layerRotation({ face: move.face, turn: move.turn === "'" ? "'" : '' })
          const q = new Quaternion().setFromAxisAngle(new Vector3(...ax), angle * 0.01)
          const p = new Vector3(...f.pos)
          const moved = p.clone().applyQuaternion(q).sub(p)
          expect(moved.dot(new Vector3(...d))).toBeGreaterThan(0)
        }
      }
    }
  })
})
