import type { Msg } from '../messages'

/** The six faces of a 3x3 cube: Up, Down, Left, Right, Front, Back. */
export type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B'

/** Turn modifier for a face: clockwise, counter-clockwise, or half turn. */
export type Turn = '' | "'" | '2'

/** A single move: a face turned in some direction. */
export interface Move {
  face: Face
  turn: Turn
}

/** A sticker color: White, Yellow, Green, Blue, Orange, Red. */
export type Sticker = 'W' | 'Y' | 'G' | 'B' | 'O' | 'R'

/** 54 facelets in order U R F D L B, 9 per face, row-major as seen from that face. */
export type CubeState = string

export type ValidationResult = { ok: true } | { ok: false; reason: Msg }

/** One implementation per cube type; registered in the core registry. */
export interface CubeEngine {
  readonly typeId: string
  readonly solved: CubeState
  applyMoves(state: CubeState, moves: Move[]): CubeState
  isSolved(state: CubeState): boolean
  scramble(length?: number): CubeState
  validate(state: CubeState): ValidationResult
}
