import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import type { CubeState, Move } from '../../core/cube/types'
import { prefersReducedMotion } from './reducedMotion'

export interface TwistControllerOptions {
  durationMs?: number
  /**
   * Force reduced motion on/off. When omitted the controller follows the live OS
   * `prefers-reduced-motion` setting, re-read on every enqueue/tick.
   */
  reducedMotion?: boolean
  /** Starting cube (default: solved). */
  initial?: CubeState
}

export interface TwistController {
  enqueue(moves: Move[]): void
  tick(dtMs: number): void
  /** Instantly show `cube`: drops anything queued or in flight and goes idle (used to step backwards). */
  jump(cube: CubeState): void
  subscribe(listener: () => void): () => void
  readonly cube: CubeState
  /**
   * Moves not yet applied to `cube`; includes the in-flight move at index 0.
   * Frozen snapshot: the same reference is returned until the queue changes,
   * so it is safe as a useSyncExternalStore snapshot.
   */
  readonly queue: readonly Move[]
  readonly phase: 'idle' | 'animating'
  /** The move currently animating (frozen, reference-stable until it changes), or null. */
  readonly current: Readonly<Move> | null
  /** Progress of `current`, 0..1. */
  readonly progress: number
}

/**
 * Pure animation state machine. With reducedMotion, phase stays 'idle' and
 * queued moves apply all at once on the next tick (including tick(0)).
 */
export function createTwistController(opts: TwistControllerOptions = {}): TwistController {
  const durationMs = opts.durationMs ?? 180
  const isReduced = () => opts.reducedMotion ?? prefersReducedMotion()
  let cube: CubeState = opts.initial ?? SOLVED_3x3
  let pending: Move[] = []
  let elapsed = 0
  let phase: 'idle' | 'animating' = 'idle'
  const listeners = new Set<() => void>()

  let snapshot: readonly Move[] = Object.freeze([])
  const refresh = () => {
    snapshot = Object.freeze(pending.map((m) => Object.freeze({ ...m })))
  }

  const apply = (m: Move) => {
    cube = engine3x3.applyMoves(cube, [m])
  }

  return {
    enqueue(moves) {
      if (moves.length === 0) return
      pending.push(...moves.map((m) => ({ ...m })))
      refresh()
      if (!isReduced() && phase === 'idle') {
        phase = 'animating'
        elapsed = 0
      }
    },
    tick(dtMs) {
      if (pending.length === 0) return
      const prevCube = cube
      const prevPhase = phase
      if (isReduced()) {
        pending.forEach(apply)
        pending = []
        phase = 'idle' // also ends an in-flight animation if the setting flipped mid-twist
        elapsed = 0
        refresh()
      } else {
        elapsed += Number.isFinite(dtMs) ? Math.max(0, dtMs) : 0
        while (pending.length > 0 && elapsed >= durationMs) {
          apply(pending.shift()!)
          elapsed -= durationMs
          refresh()
        }
        if (pending.length === 0) {
          phase = 'idle'
          elapsed = 0
        }
      }
      if (cube !== prevCube || phase !== prevPhase) listeners.forEach((l) => l())
    },
    jump(next) {
      cube = next
      pending = []
      phase = 'idle'
      elapsed = 0
      refresh()
      listeners.forEach((l) => l())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    get cube() {
      return cube
    },
    get queue() {
      return snapshot
    },
    get phase() {
      return phase
    },
    get current() {
      return phase === 'animating' && snapshot.length > 0 ? snapshot[0] : null
    },
    get progress() {
      return phase === 'animating' && durationMs > 0 ? Math.min(1, elapsed / durationMs) : 0
    },
  }
}
