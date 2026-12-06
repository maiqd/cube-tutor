import { describe, expect, it } from 'vitest'
import { engine3x3, SOLVED_3x3 } from './cube3'
import { validate } from './validate'

function swap(s: string, i: number, j: number): string {
  const a = s.split('')
  ;[a[i], a[j]] = [a[j], a[i]]
  return a.join('')
}

describe('validate', () => {
  it('accepts solved and scrambled cubes', () => {
    expect(validate(SOLVED_3x3).ok).toBe(true)
    for (let i = 0; i < 50; i++) expect(validate(engine3x3.scramble()).ok).toBe(true)
    expect(engine3x3.validate(SOLVED_3x3).ok).toBe(true)
  })

  it('rejects two swapped stickers of different colors', () => {
    // U1 (index 0) <-> R1 (index 9): corner colors no longer form a real corner
    const a = validate(swap(SOLVED_3x3, 0, 9))
    expect(a.ok).toBe(false)
    if (!a.ok) expect(a.reason.id).toBe('validate.cornerColors')
    // U6 (5) <-> R2 (10): one edge flipped in place
    const b = validate(swap(SOLVED_3x3, 5, 10))
    expect(b.ok).toBe(false)
    if (!b.ok) expect(b.reason.id).toBe('validate.edgeFlip')
  })

  it('rejects a single twisted corner', () => {
    // URF corner facelets: U9=8, R1=9, F3=20 -> cycle in place
    const a = SOLVED_3x3.split('')
    ;[a[8], a[9], a[20]] = [a[9], a[20], a[8]]
    const r = validate(a.join(''))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason.id).toBe('validate.cornerTwist')
  })

  it('rejects a single flipped edge', () => {
    const r = validate(swap(SOLVED_3x3, 7, 19))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason.id).toBe('validate.edgeFlip')
  })

  it('rejects two swapped edges (parity)', () => {
    // swap UF and UR edges fully
    let s = swap(SOLVED_3x3, 7, 5)
    s = swap(s, 19, 10)
    const r = validate(s)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason.id).toBe('validate.swap')
  })

  it('rejects wrong length and garbage', () => {
    for (const [input, id] of [
      ['abc', 'validate.stickerCount'],
      ['', 'validate.stickerCount'],
      ['x'.repeat(54), 'validate.colorCount'],
    ] as const) {
      const r = validate(input)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.reason.id).toBe(id)
    }
  })
})
