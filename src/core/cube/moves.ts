import type { Face, Move, Turn } from './types'

/** Thrown when a move-notation string contains an invalid token. */
export class NotationError extends Error {
  readonly id = 'notation.invalid' as const
  readonly params: { token: string }

  /** `.message` stays English for logs; the UI uses `id` and `params`. */
  constructor(token: string) {
    super(`Invalid move notation: "${token}"`)
    this.name = 'NotationError'
    this.params = { token }
  }
}

/** A single token must be one uppercase face letter with an optional ' or 2. */
const MOVE_TOKEN = /^([UDLRFB])(['2]?)$/

/**
 * Parse a space-separated HTM (half-turn metric) notation string into moves.
 * Faces must be uppercase — input layers normalize case before calling.
 * Throws NotationError naming the bad token.
 */
export function parseNotation(input: string): Move[] {
  return input.split(/\s+/).filter(Boolean).map((token) => {
    const match = MOVE_TOKEN.exec(token)
    if (!match) {
      throw new NotationError(token)
    }
    return { face: match[1] as Face, turn: (match[2] ?? '') as Turn }
  })
}

/** Format moves back into a space-separated HTM notation string. */
export function formatMoves(moves: Move[]): string {
  return moves.map((m) => `${m.face}${m.turn}`).join(' ')
}

/** Invert a single move: '' <-> "'", '2' unchanged. */
export function invertMove(m: Move): Move {
  switch (m.turn) {
    case '':
      return { face: m.face, turn: "'" }
    case "'":
      return { face: m.face, turn: '' }
    case '2':
      return { face: m.face, turn: '2' }
  }
}

/** Invert a sequence of moves: reverse order, invert each. */
export function invertMoves(moves: Move[]): Move[] {
  return moves.map(invertMove).reverse()
}
