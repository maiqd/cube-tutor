import { describe, expect, it, vi } from 'vitest'
import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import type { Move } from '../../core/cube/types'
import { createTwistController } from './twistController'

const R: Move = { face: 'R', turn: '' }
const U: Move = { face: 'U', turn: '' }
const after = (...m: Move[]) => engine3x3.applyMoves(SOLVED_3x3, m)

describe('createTwistController', () => {
  it('starts idle on solved cube', () => {
    const c = createTwistController()
    expect(c.cube).toBe(SOLVED_3x3)
    expect(c.phase).toBe('idle')
    expect(c.queue).toEqual([])
    expect(c.current).toBeNull()
    expect(c.progress).toBe(0)
  })
  it('initial option starts from the given cube (no reset API: a new controller is the reset)', () => {
    const start = after(R, U)
    const c = createTwistController({ initial: start })
    expect(c.cube).toBe(start)
    expect(c.phase).toBe('idle')
    expect(c.queue).toEqual([])
    c.enqueue([{ face: 'U', turn: "'" }, { face: 'R', turn: "'" }])
    c.tick(1e6)
    expect(c.cube).toBe(SOLVED_3x3)
  })
  it('initial option with reducedMotion applies on top of the initial cube', () => {
    const c = createTwistController({ initial: after(R), reducedMotion: true })
    c.enqueue([U])
    c.tick(0)
    expect(c.cube).toBe(after(R, U))
  })
  it('enqueue animates then lands after duration', () => {
    const c = createTwistController()
    c.enqueue([R])
    expect(c.phase).toBe('animating')
    expect(c.current).toEqual(R)
    expect(c.queue).toEqual([R]) // in-flight move counts as queued
    expect(c.cube).toBe(SOLVED_3x3)
    c.tick(90)
    expect(c.progress).toBeCloseTo(0.5)
    expect(c.cube).toBe(SOLVED_3x3)
    c.tick(100)
    expect(c.cube).toBe(after(R))
    expect(c.queue).toEqual([])
    expect(c.phase).toBe('idle')
    expect(c.current).toBeNull()
    expect(c.progress).toBe(0)
  })
  it('custom durationMs', () => {
    const c = createTwistController({ durationMs: 50 })
    c.enqueue([R])
    c.tick(50)
    expect(c.cube).toBe(after(R))
  })
  it('reducedMotion applies instantly on tick(0)', () => {
    const c = createTwistController({ reducedMotion: true })
    c.enqueue([R, U])
    expect(c.phase).toBe('idle')
    c.tick(0)
    expect(c.cube).toBe(after(R, U))
    expect(c.queue).toEqual([])
    expect(c.phase).toBe('idle')
  })
  it('animates queued moves in order, carrying leftover dt', () => {
    const c = createTwistController()
    c.enqueue([R, U])
    c.tick(270)
    expect(c.cube).toBe(after(R))
    expect(c.phase).toBe('animating')
    expect(c.queue).toEqual([U])
    expect(c.progress).toBeCloseTo(0.5)
    c.tick(90)
    expect(c.cube).toBe(after(R, U))
    expect(c.phase).toBe('idle')
  })
  it('large dt applies all moves without skipping', () => {
    const c = createTwistController()
    c.enqueue([R, U, R])
    c.tick(100000)
    expect(c.cube).toBe(after(R, U, R))
    expect(c.phase).toBe('idle')
    expect(c.progress).toBe(0)
  })
  it('enqueue while animating appends', () => {
    const c = createTwistController()
    c.enqueue([R])
    c.tick(90)
    c.enqueue([U])
    expect(c.queue).toEqual([R, U])
    c.tick(90)
    expect(c.cube).toBe(after(R))
    c.tick(180)
    expect(c.cube).toBe(after(R, U))
  })
  it('enqueue empty is a no-op', () => {
    const c = createTwistController()
    c.enqueue([])
    expect(c.phase).toBe('idle')
  })
  it('idle tick does not notify; negative dt ignored', () => {
    const c = createTwistController()
    const l = vi.fn()
    c.subscribe(l)
    c.tick(500)
    expect(l).not.toHaveBeenCalled()
    c.enqueue([R])
    c.tick(-50)
    expect(c.progress).toBe(0)
  })
  it('subscribe fires when move lands and on phase change; unsubscribe stops', () => {
    const c = createTwistController()
    const l = vi.fn()
    const off = c.subscribe(l)
    c.enqueue([R, U])
    c.tick(90) // nothing changed
    expect(l).not.toHaveBeenCalled()
    c.tick(100) // R lands
    expect(l).toHaveBeenCalledTimes(1)
    off()
    c.tick(500)
    expect(c.cube).toBe(after(R, U))
    expect(l).toHaveBeenCalledTimes(1)
  })
  it('reducedMotion notifies once per tick', () => {
    const c = createTwistController({ reducedMotion: true })
    const l = vi.fn()
    c.subscribe(l)
    c.enqueue([R, U])
    c.tick(0)
    expect(l).toHaveBeenCalledTimes(1)
  })
  it('queue/current are frozen and callers cannot corrupt state', () => {
    const c = createTwistController()
    c.enqueue([R])
    expect(Object.isFrozen(c.queue)).toBe(true)
    expect(Object.isFrozen(c.current)).toBe(true)
    expect(() => (c.queue as Move[]).pop()).toThrow()
    expect(c.queue).toEqual([R])
    const input = [U]
    c.enqueue(input)
    input.pop()
    expect(c.queue).toEqual([R, U])
  })
  it('queue/current are reference-stable until state changes', () => {
    const c = createTwistController()
    c.enqueue([R, U])
    const q = c.queue
    const cur = c.current
    expect(c.queue).toBe(q)
    expect(c.current).toBe(cur)
    c.tick(90) // mid-turn: no structural change
    expect(c.queue).toBe(q)
    expect(c.current).toBe(cur)
    c.tick(100) // R lands
    expect(c.queue).not.toBe(q)
    expect(c.current).not.toBe(cur)
    const q2 = c.queue
    c.enqueue([R])
    expect(c.queue).not.toBe(q2)
    expect(c.queue).toBe(c.queue)
  })
  it('non-finite dt is treated as 0 and does not wedge the controller', () => {
    const c = createTwistController()
    c.enqueue([R])
    c.tick(NaN)
    c.tick(Infinity)
    expect(c.progress).toBe(0)
    expect(c.phase).toBe('animating')
    c.tick(180)
    expect(c.cube).toBe(after(R))
  })
})

describe('global reduced motion (follows the OS setting when no option is given)', () => {
  afterEach(() => vi.unstubAllGlobals())
  const stub = (matches: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches, media: q }))

  it('emulating reduced motion applies a queued twist instantly', () => {
    stub(true)
    const c = createTwistController()
    c.enqueue([R])
    expect(c.phase).toBe('idle')
    c.tick(0)
    expect(c.queue).toHaveLength(0)
    expect(c.cube).not.toBe(createTwistController().cube)
  })

  it('without reduced motion the same twist animates', () => {
    stub(false)
    const c = createTwistController()
    c.enqueue([R])
    expect(c.phase).toBe('animating')
    c.tick(0)
    expect(c.queue).toHaveLength(1)
  })

  it('turning reduced motion on mid-twist finishes the queue on the next tick', () => {
    stub(false)
    const c = createTwistController()
    c.enqueue([R, R])
    c.tick(50)
    stub(true)
    c.tick(0)
    expect(c.queue).toHaveLength(0)
    expect(c.phase).toBe('idle')
  })
})

describe('jump', () => {
  it('sets the cube, drops anything queued, goes idle, and notifies', () => {
    const c = createTwistController({ durationMs: 100, reducedMotion: false })
    const target = after(R, U)
    c.enqueue([R, R, R])
    c.tick(50)
    const l = vi.fn()
    c.subscribe(l)
    c.jump(target)
    expect(c.cube).toBe(target)
    expect(c.queue).toHaveLength(0)
    expect(c.phase).toBe('idle')
    expect(c.current).toBeNull()
    expect(c.progress).toBe(0)
    expect(l).toHaveBeenCalled()
  })
})
