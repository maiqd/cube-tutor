import { engine3x3 } from '../../core/cube/cube3'
import type { Move } from '../../core/cube/types'
import type { TwistController } from '../scene/twistController'

export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'finished'

export interface PlaybackSnapshot {
  readonly status: PlaybackStatus
  readonly speed: number
  /** Moves that have landed on the cube. The move at index `done` is the one in flight / next. */
  readonly done: number
  readonly total: number
  /** A move is currently in flight (handed to the controller, not yet landed). */
  readonly busy: boolean
}

/**
 * Index of the move to highlight/caption: the one in flight, otherwise the one that just
 * landed (so a pause or a gap between moves still shows what just happened). -1 for none.
 * Finished/idle playbacks have no current move.
 */
export function currentMoveIndex(snap: PlaybackSnapshot): number {
  if (snap.status === 'idle' || snap.status === 'finished') return -1
  return snap.busy ? snap.done : snap.done - 1
}

export interface Playback {
  /**
   * Hand this to CubeScene. It reads through to the inner controller, scales tick dt by
   * `speed`, feeds the next move when the controller drains, and ignores learner input
   * (enqueue is a no-op) so twists can't desync the walkthrough.
   */
  readonly view: TwistController
  play(): void
  pause(): void
  /** Enqueue the rest of the current solution step (a whole step from a step boundary), then pause. */
  step(): void
  /** Advance exactly one move, then pause. */
  stepMove(): void
  /** Undo one move (instantly) and pause. No-op at the start. */
  stepBack(): void
  /** Playback speed multiplier; non-positive / non-finite values are ignored. */
  setSpeed(speed: number): void
  subscribe(listener: () => void): () => void
  /** Reference-stable until something changes (safe for useSyncExternalStore). */
  getSnapshot(): PlaybackSnapshot
}

export const SPEEDS = [0.25, 0.5, 1, 2] as const

/** Map a flat move index to its (step, move-within-step); empty steps are skipped. Null past the end. */
export function locateMove(steps: readonly (readonly Move[])[], index: number): { step: number; move: number } | null {
  let offset = 0
  for (let step = 0; step < steps.length; step++) {
    const n = steps[step].length
    if (index < offset + n) return { step, move: index - offset }
    offset += n
  }
  return null
}

/**
 * Playback state machine over a TwistController that already shows the starting cube.
 *
 * - idle → play → playing → (pause → paused → play …) → finished
 * - Animated: one move is handed to the controller at a time, so pause takes effect after
 *   the in-flight move lands and nothing queued is ever dropped (the rest stays here).
 * - `instant` (prefers-reduced-motion): play hands over everything at once and the
 *   controller applies it on its next tick; step hands over one whole step.
 * - Speed scales the dt passed to the controller's tick (its durationMs is fixed at creation).
 */
export function createPlayback(
  inner: TwistController,
  steps: readonly (readonly Move[])[],
  opts: {
    instant?: boolean
    /** Starting speed multiplier (default 1). */
    speed?: number
    /**
     * Rest between moves while playing, in ms at 1× (stretches at slower speeds), so the
     * learner can read what just happened. Ignored when `instant`. Default 0.
     */
    gapMs?: number
  } = {},
): Playback {
  const flat: Move[] = steps.flatMap((s) => [...s])
  const total = flat.length
  const instant = opts.instant ?? false
  const ends: number[] = [] // flat index where each non-empty step ends (exclusive)
  for (let i = 0, off = 0; i < steps.length; i++) {
    off += steps[i].length
    if (steps[i].length > 0) ends.push(off)
  }

  let status: PlaybackStatus = total === 0 ? 'finished' : 'idle'
  const gapMs = instant ? 0 : Math.max(0, opts.gapMs ?? 0)
  const start = inner.cube
  let speed = opts.speed && Number.isFinite(opts.speed) && opts.speed > 0 ? opts.speed : 1
  let sent = 0
  let gapLeft = 0
  const listeners = new Set<() => void>()
  let snapshot: PlaybackSnapshot = { status, speed, done: 0, total, busy: false }

  const emit = () => {
    const done = Math.max(0, sent - inner.queue.length)
    const busy = inner.queue.length > 0
    if (snapshot.status === status && snapshot.speed === speed && snapshot.done === done && snapshot.busy === busy) return
    snapshot = { status, speed, done, total, busy }
    listeners.forEach((l) => l())
  }
  inner.subscribe(emit)

  const send = (upTo: number) => {
    if (upTo <= sent) return
    inner.enqueue(flat.slice(sent, upTo))
    sent = upTo
  }

  /** Hand the controller more moves if playing; detect the end. `idleDt` is scaled time spent idle. */
  const feed = (idleDt = 0) => {
    if (status === 'playing' && inner.queue.length === 0 && sent < total) {
      if (instant) send(total)
      else {
        if (gapLeft > 0) gapLeft -= idleDt
        if (gapLeft <= 0) {
          send(sent + 1)
          gapLeft = gapMs
        }
      }
    }
    if (sent === total && inner.queue.length === 0 && status !== 'idle') status = 'finished'
    emit()
  }

  const view: TwistController = {
    enqueue() {
      // Learner input is ignored during a walkthrough.
    },
    jump() {
      // Learner input is ignored during a walkthrough.
    },
    tick(dtMs) {
      const wasIdle = inner.queue.length === 0
      inner.tick(dtMs * speed)
      feed(wasIdle ? dtMs * speed : 0)
    },
    subscribe: (l) => inner.subscribe(l),
    get cube() {
      return inner.cube
    },
    get queue() {
      return inner.queue
    },
    get phase() {
      return inner.phase
    },
    get current() {
      return inner.current
    },
    get progress() {
      return inner.progress
    },
  }

  return {
    view,
    play() {
      if (status === 'finished' || status === 'playing') return
      status = 'playing'
      feed()
    },
    pause() {
      if (status !== 'playing') return
      status = 'paused'
      emit()
    },
    step() {
      if (status === 'finished' || sent >= total) return
      send(ends.find((e) => e > sent) ?? total)
      status = 'paused'
      emit()
    },
    stepMove() {
      if (status === 'finished' || sent >= total) return
      send(sent + 1)
      gapLeft = 0
      status = 'paused'
      emit()
    },
    stepBack() {
      const done = Math.max(0, sent - inner.queue.length)
      // A move still in flight is cancelled rather than undone: back goes to what had landed.
      const target = inner.queue.length > 0 ? done : done - 1
      if (target < 0 || (target === done && done === 0 && inner.queue.length === 0)) return
      inner.jump(engine3x3.applyMoves(start, flat.slice(0, target)))
      sent = target
      gapLeft = 0
      status = 'paused'
      emit()
    },
    setSpeed(s) {
      if (!Number.isFinite(s) || s <= 0) return
      speed = s
      emit()
    },
    subscribe(l) {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    getSnapshot: () => snapshot,
  }
}
