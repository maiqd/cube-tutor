import type { Move } from '../../core/cube/types'
import type { useT } from '../../i18n'

/** Plain-language turn for the current move, in two lengths (long for Toy Box, short for Night Session). */
export function describeMove(move: Move, t: ReturnType<typeof useT>): { long: string; short: string } {
  const dir = t(move.turn === '2' ? 'dir.half' : move.turn === "'" ? 'dir.ccw' : 'dir.cw')
  const face = t(`face.${move.face}`)
  return { long: t('caption.long', { face, dir }), short: t('caption.short', { face, dir }) }
}
