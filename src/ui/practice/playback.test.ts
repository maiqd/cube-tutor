import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { formatMoves, parseNotation } from '../../core/cube/moves'
import { beginnerSolver } from '../../core/solver/beginner'
import type { CubeState, Move } from '../../core/cube/types'
import { createTwistController, type TwistController } from '../scene/twistController'
import { createPlayback, currentMoveIndex, locateMove, SPEEDS } from './playback'

const mv = (s: string) => parseNotation(s)
// Step 2 is empty (an already-satisfied stage) and must simply be skipped.
const STEPS = [mv('R U'), mv(''), mv("F D'"), mv('L')]
const FLAT = STEPS.flat()

/**
 * Minimal fake: every move takes 100ms of (scaled) tick time; with `instant`
 * it applies the whole queue on the next tick. Records what it was given.
 */
function fakeController(instant = false) {
  let queue: Move[] = []
  let elapsed = 0
  let applied: Move[] = []
  const ticks: number[] = []
  const listeners = new Set<() => void>()
  const land = (n: number) => {
    applied.push(...queue.slice(0, n))
    queue = queue.slice(n)
    listeners.forEach((l) => l())
  }
  const c: TwistController & { applied: Move[]; ticks: number[]; enqueued: Move[][] } = {
    get applied() {
      return applied
    },
    ticks,
    enqueued: [],
    jump(cube) {
      // The fake derives its cube from `applied`, so only support jumps it can express.
      queue = []
      elapsed = 0
      applied = []
      for (let n = 0; n <= 20 && engine3x3.applyMoves(SOLVED_3x3, applied) !== cube; n++) applied = FLAT.slice(0, n)
      listeners.forEach((l) => l())
    },
    enqueue(moves) {
      c.enqueued.push([...moves])
      queue = [...queue, ...moves]
    },
    tick(dt) {
      ticks.push(dt)
      if (queue.length === 0) return
      if (instant) return land(queue.length)
      elapsed += dt
      let n = 0
      while (n < queue.length && elapsed >= 100) {
        n++
        elapsed -= 100
      }
      if (queue.length === n) elapsed = 0
      if (n > 0) land(n)
    },
    subscribe(l) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    get cube() {
      return engine3x3.applyMoves(SOLVED_3x3, applied)
    },
    get queue() {
      return queue
    },
    get phase() {
      return queue.length > 0 && !instant ? 'animating' : 'idle'
    },
    get current() {
      return queue.length > 0 && !instant ? queue[0] : null
    },
    get progress() {
      return 0
    },
  }
  return c
}


const fmt = (m: readonly Move[]) => formatMoves([...m])

describe('createPlayback', () => {
  test('starts idle, enqueues nothing, and exposes the inner cube through the view', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    expect(p.getSnapshot()).toEqual({ status: 'idle', speed: 1, done: 0, total: 5, busy: false })
    expect(inner.enqueued).toEqual([])
    expect(p.view.cube).toBe(inner.cube)
  })

  test('play feeds one move at a time as the controller drains, then finishes', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    p.play()
    expect(p.getSnapshot().status).toBe('playing')
    expect(inner.enqueued.map(fmt)).toEqual(['R'])
    p.view.tick(100)
    expect(inner.enqueued.map(fmt)).toEqual(['R', 'U'])
    expect(p.getSnapshot().done).toBe(1)
    for (let i = 0; i < 10; i++) p.view.tick(100)
    expect(fmt(inner.applied)).toBe(fmt(FLAT))
    expect(p.getSnapshot()).toMatchObject({ status: 'finished', done: 5 })
  })

  test('pause lets the in-flight move land, feeds nothing more, and resume loses nothing', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    p.play()
    p.view.tick(100) // R lands, U fed
    p.view.tick(50) // U half-way
    p.pause()
    expect(p.getSnapshot().status).toBe('paused')
    p.view.tick(50) // U lands
    for (let i = 0; i < 5; i++) p.view.tick(100)
    expect(fmt(inner.applied)).toBe('R U')
    expect(p.getSnapshot()).toMatchObject({ status: 'paused', done: 2 })
    p.play()
    for (let i = 0; i < 10; i++) p.view.tick(100)
    expect(fmt(inner.applied)).toBe(fmt(FLAT))
    expect(p.getSnapshot().status).toBe('finished')
  })

  test('step enqueues exactly the next solution step (skipping empty steps), then pauses', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    p.step()
    expect(inner.enqueued.map(fmt)).toEqual(['R U'])
    expect(p.getSnapshot().status).toBe('paused')
    p.view.tick(1000)
    p.step()
    expect(inner.enqueued.map(fmt)).toEqual(['R U', "F D'"])
    p.view.tick(1000)
    p.step()
    expect(inner.enqueued.map(fmt)).toEqual(['R U', "F D'", 'L'])
    expect(p.getSnapshot().status).toBe('paused')
    p.view.tick(1000)
    expect(p.getSnapshot()).toMatchObject({ status: 'finished', done: 5 })
    p.step() // no-op once finished
    expect(inner.enqueued).toHaveLength(3)
  })

  test('step after pausing mid-step completes the rest of that step', () => {
    const inner = fakeController()
    const p = createPlayback(inner, [mv('R U F'), mv('D')])
    p.play()
    p.pause() // R in flight
    p.step()
    expect(inner.enqueued.map(fmt)).toEqual(['R', 'U F'])
    p.view.tick(1000)
    expect(fmt(inner.applied)).toBe('R U F')
  })

  test('step while playing pauses after the current step', () => {
    const inner = fakeController()
    const p = createPlayback(inner, [mv('R U F'), mv('D')])
    p.play()
    p.step()
    expect(p.getSnapshot().status).toBe('paused')
    for (let i = 0; i < 10; i++) p.view.tick(100)
    expect(fmt(inner.applied)).toBe('R U F')
  })

  test('speed scales the dt the controller sees (durationMs is unchanged)', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    p.setSpeed(2)
    expect(p.getSnapshot().speed).toBe(2)
    p.play()
    p.view.tick(50)
    expect(inner.ticks).toEqual([100])
    expect(fmt(inner.applied)).toBe('R')
    p.setSpeed(0.5)
    p.view.tick(100)
    expect(inner.ticks).toEqual([100, 50])
    p.setSpeed(0) // invalid speeds are ignored
    p.setSpeed(Number.NaN)
    expect(p.getSnapshot().speed).toBe(0.5)
  })

  test('learner input on the view is ignored during a walkthrough', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    p.view.enqueue(mv('B'))
    expect(inner.enqueued).toEqual([])
  })

  test('instant mode (reduced motion): play enqueues everything, step one whole step', () => {
    const a = fakeController(true)
    const pa = createPlayback(a, STEPS, { instant: true })
    pa.play()
    expect(a.enqueued.map(fmt)).toEqual([fmt(FLAT)])
    pa.view.tick(0)
    expect(pa.getSnapshot()).toMatchObject({ status: 'finished', done: 5 })

    const b = fakeController(true)
    const pb = createPlayback(b, STEPS, { instant: true })
    pb.step()
    pb.view.tick(0)
    expect(fmt(b.applied)).toBe('R U')
    expect(pb.getSnapshot()).toMatchObject({ status: 'paused', done: 2 })
  })

  test('a solution with no moves is finished from the start; play is a no-op', () => {
    const inner = fakeController()
    const p = createPlayback(inner, [mv(''), mv('')])
    expect(p.getSnapshot()).toMatchObject({ status: 'finished', total: 0 })
    p.play()
    expect(inner.enqueued).toEqual([])
  })

  test('subscribers hear status changes and landed moves; snapshot is reference-stable', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    const l = vi.fn()
    const off = p.subscribe(l)
    const s0 = p.getSnapshot()
    expect(p.getSnapshot()).toBe(s0)
    p.play()
    expect(l).toHaveBeenCalled()
    const n = l.mock.calls.length
    p.view.tick(100)
    expect(l.mock.calls.length).toBeGreaterThan(n)
    off()
    const m = l.mock.calls.length
    p.pause()
    expect(l.mock.calls.length).toBe(m)
  })

  test('locateMove maps a flat move index to (step, move), skipping empty steps', () => {
    expect(locateMove(STEPS, 0)).toEqual({ step: 0, move: 0 })
    expect(locateMove(STEPS, 1)).toEqual({ step: 0, move: 1 })
    expect(locateMove(STEPS, 2)).toEqual({ step: 2, move: 0 })
    expect(locateMove(STEPS, 4)).toEqual({ step: 3, move: 0 })
    expect(locateMove(STEPS, 5)).toBeNull()
  })
})

describe('currentMoveIndex', () => {
  const snap = (status: 'idle' | 'playing' | 'paused' | 'finished', done: number, busy: boolean) => ({ status, speed: 1, done, total: 5, busy })
  test('in flight → that move; resting → the one that just landed; idle/finished → none', () => {
    expect(currentMoveIndex(snap('playing', 2, true))).toBe(2)
    expect(currentMoveIndex(snap('playing', 2, false))).toBe(1)
    expect(currentMoveIndex(snap('paused', 3, false))).toBe(2)
    expect(currentMoveIndex(snap('paused', 0, false))).toBe(-1)
    expect(currentMoveIndex(snap('idle', 0, false))).toBe(-1)
    expect(currentMoveIndex(snap('finished', 5, false))).toBe(-1)
  })
})

describe('single-move stepping, gap and speed option', () => {
  test('stepMove enqueues exactly one move then pauses; crosses step boundaries', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    p.stepMove()
    expect(inner.enqueued.map(fmt)).toEqual(['R'])
    expect(p.getSnapshot().status).toBe('paused')
    p.view.tick(1000)
    p.stepMove()
    p.view.tick(1000)
    p.stepMove() // skips the empty step: F is next
    p.view.tick(1000)
    expect(fmt(inner.applied)).toBe("R U F")
    expect(p.getSnapshot()).toMatchObject({ status: 'paused', done: 3 })
  })

  test('stepMove on the last move finishes; further calls are no-ops', () => {
    const inner = fakeController()
    const p = createPlayback(inner, [mv('R')])
    p.stepMove()
    p.view.tick(1000)
    expect(p.getSnapshot().status).toBe('finished')
    p.stepMove()
    expect(inner.enqueued).toHaveLength(1)
  })

  test('stepBack jumps the cube to one move earlier and pauses; no-op at the start', () => {
    const inner = fakeController()
    const p = createPlayback(inner, STEPS)
    p.stepBack()
    expect(p.getSnapshot()).toMatchObject({ status: 'idle', done: 0 })
    p.play()
    for (let i = 0; i < 3; i++) p.view.tick(100) // R U F landed, D' in flight or queued
    p.pause()
    p.view.tick(1000)
    const before = p.getSnapshot().done
    p.stepBack()
    expect(p.getSnapshot()).toMatchObject({ status: 'paused', done: before - 1 })
    expect(fmt(inner.applied)).toBe(fmt(FLAT.slice(0, before - 1)))
    // moving forward again re-plays the move that was undone
    p.stepMove()
    p.view.tick(1000)
    expect(p.getSnapshot().done).toBe(before)
  })

  test('stepBack from finished returns to paused', () => {
    const inner = fakeController()
    const p = createPlayback(inner, [mv('R U')])
    p.play()
    for (let i = 0; i < 5; i++) p.view.tick(100)
    expect(p.getSnapshot().status).toBe('finished')
    p.stepBack()
    expect(p.getSnapshot()).toMatchObject({ status: 'paused', done: 1 })
  })

  test('gapMs waits (scaled by speed) after a move lands before feeding the next', () => {
    const inner = fakeController()
    const p = createPlayback(inner, [mv('R U F')], { gapMs: 300 })
    p.play()
    expect(inner.enqueued.map(fmt)).toEqual(['R']) // first move starts at once
    p.view.tick(100) // R lands
    p.view.tick(100)
    p.view.tick(100)
    expect(inner.enqueued.map(fmt)).toEqual(['R']) // still in the gap
    p.view.tick(100)
    expect(inner.enqueued.map(fmt)).toEqual(['R', 'U'])
    p.setSpeed(0.5) // the gap now takes twice as long
    p.view.tick(200) // U lands (200 ms at half speed = 100 ms of controller time)
    expect(inner.applied.length).toBe(2)
    p.view.tick(500) // 250 of the 300 ms gap
    expect(inner.enqueued.map(fmt)).toEqual(['R', 'U'])
    p.view.tick(100)
    expect(inner.enqueued.map(fmt)).toEqual(['R', 'U', 'F'])
  })

  test('initial speed option, and gap is skipped in instant mode', () => {
    const p = createPlayback(fakeController(true), STEPS, { speed: 0.25, gapMs: 500, instant: true })
    expect(p.getSnapshot().speed).toBe(0.25)
    p.play()
    p.view.tick(0)
    expect(p.getSnapshot().status).toBe('finished')
  })

  test('SPEEDS offers slow modes', () => {
    expect(SPEEDS[0]).toBe(0.25)
    expect(SPEEDS).toContain(0.5)
  })
})

describe('with the real twist controller', () => {
  const scrambled: CubeState = engine3x3.applyMoves(SOLVED_3x3, mv("R U F' D2 L B' U2 R' F L2"))
  const steps = beginnerSolver.solve(scrambled).steps.map((s) => s.moves)

  test('animated playback from the scramble ends on the solved cube', () => {
    const inner = createTwistController({ initial: scrambled })
    const p = createPlayback(inner, steps)
    p.play()
    for (let i = 0; i < 2000 && p.getSnapshot().status !== 'finished'; i++) p.view.tick(1000)
    expect(p.getSnapshot().status).toBe('finished')
    expect(p.view.cube).toBe(SOLVED_3x3)
  })

  test('reduced motion: play then a single tick lands on the solved cube', () => {
    const inner = createTwistController({ initial: scrambled, reducedMotion: true })
    const p = createPlayback(inner, steps, { instant: true })
    p.play()
    p.view.tick(16)
    expect(p.view.cube).toBe(SOLVED_3x3)
    expect(p.getSnapshot().status).toBe('finished')
  })
})

describe('stepBack with the real twist controller', () => {
  test('forward 3 then back 2 equals the cube after 1 move', () => {
    const inner = createTwistController({ reducedMotion: true })
    const p = createPlayback(inner, [mv("R U R' U'")], { instant: true })
    for (let i = 0; i < 3; i++) {
      p.stepMove()
      p.view.tick(0)
    }
    p.stepBack()
    p.stepBack()
    expect(p.view.cube).toBe(engine3x3.applyMoves(SOLVED_3x3, mv('R')))
    expect(p.getSnapshot()).toMatchObject({ status: 'paused', done: 1 })
  })
})
