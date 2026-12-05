import { describe, expect, it } from 'vitest'
import { formatMoves } from '../../core/cube/moves'
import { MoveKeyBuffer } from './inputMap'

function run(keys: string[]): string {
  const b = new MoveKeyBuffer()
  return formatMoves(keys.flatMap((k) => b.push(k)))
}

describe('MoveKeyBuffer', () => {
  it("r u r ' u ' -> R U R' U'", () => {
    expect(run(['r', 'u', 'r', "'", 'u', "'"])).toBe("R U R' U'")
  })
  it('f 2 -> F2', () => {
    const b = new MoveKeyBuffer()
    expect(b.push('f')).toEqual([])
    expect(b.push('2')).toEqual([{ face: 'F', turn: '2' }])
  })
  it('r j commits R, j ignored', () => {
    const b = new MoveKeyBuffer()
    b.push('r')
    expect(b.push('j')).toEqual([{ face: 'R', turn: '' }])
    expect(b.flush()).toEqual([])
  })
  it('flush commits pending', () => {
    const b = new MoveKeyBuffer()
    b.push('r')
    expect(b.flush()).toEqual([{ face: 'R', turn: '' }])
    expect(b.flush()).toEqual([])
  })
  it('uppercase letters are CW, case-insensitive', () => {
    expect(run(['R', 'U', 'x'])).toBe('R U')
  })
  it("' or 2 with no pending is ignored", () => {
    expect(run(["'", '2'])).toBe('')
  })
  it('modifier after commit does not apply twice', () => {
    expect(run(['r', "'", "'", '2'])).toBe("R'")
  })
  it('letter commits pending and starts a new one', () => {
    const b = new MoveKeyBuffer()
    b.push('l')
    expect(b.push('d')).toEqual([{ face: 'L', turn: '' }])
    expect(b.push("'")).toEqual([{ face: 'D', turn: "'" }])
  })
  it('other key between letters commits', () => {
    expect(run(['b', ' ', "'"])).toBe('B')
  })
})
