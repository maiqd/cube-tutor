import type { Sticker } from './types'
import {
  CANONICAL_RGB,
  SCAN_FACES,
  classifyFace,
  fromLab,
  toLab,
  type ColorSample,
  type Lab,
  type Rgb,
} from './scan'

const solid = (rgb: Rgb, clipped = false): ColorSample => ({ rgb, clipped })
const shiftRgb = (rgb: Rgb): Rgb => [
  Math.min(255, Math.max(0, rgb[0] - 20)),
  Math.min(255, Math.max(0, rgb[1] - 10)),
  Math.min(255, Math.max(0, rgb[2] + 15)),
]
const mix = (p: Lab, q: Lab, t: number): Lab => ({
  l: p.l + (q.l - p.l) * t,
  a: p.a + (q.a - p.a) * t,
  b: p.b + (q.b - p.b) * t,
})

describe('classifyFace', () => {
  test('SCAN_FACES is yellow, green, orange, blue, red, white', () => {
    expect(SCAN_FACES.map((f) => f.face)).toEqual(['U', 'F', 'R', 'B', 'L', 'D'])
    expect(SCAN_FACES.map((f) => f.center)).toEqual(['Y', 'G', 'O', 'B', 'R', 'W'])
  })

  test('fromLab(toLab(red)) round-trips', () => {
    expect(fromLab(toLab(CANONICAL_RGB.R))).toEqual([196, 30, 58])
  })

  test('a uniformly shifted face resolves to the unshifted colors', () => {
    const pattern: Sticker[] = ['W', 'O', 'R', 'G', 'Y', 'B', 'W', 'G', 'O']
    const samples = pattern.map((color) => solid(shiftRgb(CANONICAL_RGB[color])))
    const result = classifyFace(samples, 'Y', [])
    expect(result.centerOk).toBe(true)
    expect(result.stickers).toEqual(['W', 'O', 'R', 'G', 'B', 'W', 'G', 'O'])
  })

  test('a blue center is rejected when yellow was requested', () => {
    const samples = Array.from({ length: 9 }, () => solid(CANONICAL_RGB.B))
    const result = classifyFace(samples, 'Y', [])
    expect(result.centerOk).toBe(false)
    expect(result.stickers).toEqual([null, null, null, null, null, null, null, null])
  })

  test('the Lab midpoint of red and orange stays empty', () => {
    const mid = fromLab(mix(toLab(CANONICAL_RGB.R), toLab(CANONICAL_RGB.O), 0.5))
    const pattern: Sticker[] = ['W', 'G', 'B', 'W', 'Y', 'G', 'B', 'W', 'G']
    const samples = pattern.map((color, i) => solid(i === 0 ? mid : CANONICAL_RGB[color]))
    const result = classifyFace(samples, 'Y', [])
    expect(result.centerOk).toBe(true)
    expect(result.stickers[0]).toBeNull()
    expect(result.stickers.slice(1)).toEqual(['G', 'B', 'W', 'G', 'B', 'W', 'G'])
  })

  test('a stored odd orange is orange, and canonical red stays red', () => {
    const odd = fromLab(mix(toLab(CANONICAL_RGB.O), toLab(CANONICAL_RGB.R), 0.7))
    const withOdd = (sample: Rgb) => {
      const pattern: Sticker[] = ['W', 'G', 'B', 'W', 'Y', 'G', 'B', 'W', 'G']
      return pattern.map((color, i) => solid(i === 0 ? sample : CANONICAL_RGB[color]))
    }
    expect(classifyFace(withOdd(odd), 'Y', []).stickers[0]).toBe('R')
    const stored = [{ color: 'O' as const, sample: odd }]
    expect(classifyFace(withOdd(odd), 'Y', stored).stickers[0]).toBe('O')
    expect(classifyFace(withOdd(CANONICAL_RGB.R), 'Y', stored).stickers[0]).toBe('R')
  })

  test('a clipped center is rejected and a clipped edge sticker is empty', () => {
    const pattern: Sticker[] = ['W', 'O', 'R', 'G', 'Y', 'B', 'W', 'G', 'O']
    const clippedCenter = pattern.map((color, i) => solid(CANONICAL_RGB[color], i === 4))
    expect(classifyFace(clippedCenter, 'Y', []).centerOk).toBe(false)
    const clippedEdge = pattern.map((color, i) => solid(CANONICAL_RGB[color], i === 0))
    const result = classifyFace(clippedEdge, 'Y', [])
    expect(result.centerOk).toBe(true)
    expect(result.stickers[0]).toBeNull()
    expect(result.stickers[1]).toBe('O')
  })

  test('a sample list that is not length 9 is rejected', () => {
    expect(classifyFace([], 'Y', []).centerOk).toBe(false)
  })
})

import { emptyPaint, paintSticker } from './paint'
import { applyFaceScan } from './scan'

describe('applyFaceScan', () => {
  test('writes only assigned stickers and leaves the center alone', () => {
    const painted = paintSticker(emptyPaint(), 0, 'G')
    const next = applyFaceScan(painted, 'U', ['R', null, 'O', null, null, null, null, null])
    expect(next[0]).toBe('R')
    expect(next[1]).toBeNull()
    expect(next[2]).toBe('O')
    expect(next[4]).toBe('Y')
    expect(painted[0]).toBe('G')
  })

  test('a sticker list that is not length 8 leaves the paint unchanged', () => {
    const paint = emptyPaint()
    expect(applyFaceScan(paint, 'F', ['R'])).toBe(paint)
  })
})