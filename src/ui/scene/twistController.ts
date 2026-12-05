import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import type { CubeState, Move } from '../../core/cube/types'

export interface TwistControllerOptions {
  durationMs?: number
  reducedMotion?: boolean
}

export interface TwistController {
  enqueue(moves: Move[]): void
  tick(dtMs: number): void
  subscribe(listener: () => void): () => void
  readonly cube: CubeState
  /** Moves not yet applied to `cube`; includes the in-flight move at index 0. Returns a copy. */
  readonly queue: Move[]
  readonly phase: 'idle' | 'animating'
  /** The move currently animating, or null. */
  readonly current: Move | null
  /** Progress of `current`, 0..1. */
  readonly progress: number
}

/**
 * Pure animation state machine. With reducedMotion, phase stays 'idle' and
 * queued moves apply all at once on the next tick (including tick(0)).
 */
export function createTwistController(opts: TwistControllerOptions = {}): TwistController {
  const durationMs = opts.durationMs ?? 180
  const reduced = opts.reducedMotion ?? false
  let cube: CubeState = SOLVED_3x3
  let pending: Move[] = []
  let elapsed = 0
  let phase: 'idle' | 'animating' = 'idle'
  const listeners = new Set<() => void>()

  const apply = (m: Move) => {
    cube = engine3x3.applyMoves(cube, [m])
  }

  return {
    enqueue(moves) {
      if (moves.length === 0) return
      pending.push(...moves.map((m) => ({ ...m })))
      if (!reduced && phase === 'idle') {
        phase = 'animating'
        elapsed = 0
      }
    },
    tick(dtMs) {
      if (pending.length === 0) return
      const prevCube = cube
      const prevPhase = phase
      if (reduced) {
        pending.forEach(apply)
        pending = []
      } else {
        elapsed += Math.max(0, dtMs)
        while (pending.length > 0 && elapsed >= durationMs) {
          apply(pending.shift()!)
          elapsed -= durationMs
        }
        if (pending.length === 0) {
          phase = 'idle'
          elapsed = 0
        }
      }
      if (cube !== prevCube || phase !== prevPhase) listeners.forEach((l) => l())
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
      return pending.map((m) => ({ ...m }))
    },
    get phase() {
      return phase
    },
    get current() {
      return phase === 'animating' && pending.length > 0 ? { ...pending[0] } : null
    },
    get progress() {
      return phase === 'animating' && durationMs > 0 ? Math.min(1, elapsed / durationMs) : 0
    },
  }
}
