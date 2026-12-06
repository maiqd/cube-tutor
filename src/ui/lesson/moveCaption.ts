import type { Face, Move } from '../../core/cube/types'

const FACE_NAME: Record<Face, string> = {
  U: 'top',
  D: 'bottom',
  L: 'left',
  R: 'right',
  F: 'front',
  B: 'back',
}

/** Plain-language turn for the current move, in two lengths (long for Toy Box, short for Night Session). */
export function describeMove(move: Move): { long: string; short: string } {
  const dir = move.turn === '2' ? 'a half turn' : move.turn === "'" ? 'counter-clockwise' : 'clockwise'
  const name = FACE_NAME[move.face]
  return {
    long: move.turn === '2' ? `Turn the ${name} layer a half turn` : `Turn the ${name} layer ${dir}`,
    short: `${name} · ${dir}`,
  }
}
