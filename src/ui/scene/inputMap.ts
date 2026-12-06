import type { Face, Move } from '../../core/cube/types'

const FACES = 'UDLRFB'

/**
 * Turns a stream of keypresses into committed moves. A letter u d l r f b
 * (any case) starts a pending clockwise move; a following ' or 2 commits it as
 * CCW / double. A new letter commits the pending move and starts another. Any
 * other key commits the pending move and is ignored. ' or 2 with nothing
 * pending is ignored.
 */
export class MoveKeyBuffer {
  private pending: Face | null = null

  push(key: string): Move[] {
    const upper = key.toUpperCase()
    if (key.length === 1 && FACES.includes(upper)) {
      const out = this.flush()
      this.pending = upper as Face
      return out
    }
    if (key === "'" || key === '2') {
      if (this.pending === null) return []
      const move: Move = { face: this.pending, turn: key }
      this.pending = null
      return [move]
    }
    return this.flush()
  }

  flush(): Move[] {
    if (this.pending === null) return []
    const move: Move = { face: this.pending, turn: '' }
    this.pending = null
    return [move]
  }
}

/** M, E and S turn the middle slices, which this tutor does not support (face turns only). */
export function isSliceKey(key: string): boolean {
  return key.length === 1 && 'MES'.includes(key.toUpperCase())
}
