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
    // U1 (index 0) <-> R1 (index 9)
    expect(validate(swap(SOLVED_3x3, 0, 9)).ok).toBe(false)
    // an edge sticker pair: U6 (5) <-> R2 (10) is a flipped edge
    expect(validate(swap(SOLVED_3x3, 5, 10)).ok).toBe(false)
  })

  it('rejects a single twisted corner', () => {
    // URF corner facelets: U9=8, R1=9, F1=18 -> cycle
    const a = SOLVED_3x3.split('')
    ;[a[8], a[9], a[18]] = [a[9], a[18], a[8]]
    const r = validate(a.join(''))
    expect(r.ok).toBe(false)
  })

  it('rejects a single flipped edge', () => {
    const r = validate(swap(SOLVED_3x3, 7, 19))
    expect(r.ok).toBe(false)
  })

  it('rejects two swapped edges (parity)', () => {
    // swap UF and UR edges fully
    let s = swap(SOLVED_3x3, 7, 5)
    s = swap(s, 19, 10)
    const r = validate(s)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason).toMatch(/swapped/i)
  })

  it('rejects wrong length and garbage', () => {
    expect(validate('abc').ok).toBe(false)
    expect(validate('x'.repeat(54)).ok).toBe(false)
    expect(validate('').ok).toBe(false)
  })
})
