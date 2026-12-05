/** The six faces of a 3x3 cube: Up, Down, Left, Right, Front, Back. */
export type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B'

/** Turn modifier for a face: clockwise, counter-clockwise, or half turn. */
export type Turn = '' | "'" | '2'

/** A single move: a face turned in some direction. */
export interface Move {
  face: Face
  turn: Turn
}