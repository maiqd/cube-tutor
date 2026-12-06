import type { Move } from '../../core/cube/types'
import type { useT } from '../../i18n'

/** Plain-language turn for the current move, in two lengths (long for Toy Box, short for Night Session). */
export function describeMove(move: Move, t: ReturnType<typeof useT>): { long: string; short: string } {
  const d = move.turn === '2' ? 'half' : move.turn === "'" ? 'ccw' : 'cw'
  const long = t('caption.long', { face: t(`face.${move.face}`), dir: t(`dir.${d}`) })
  const short = t('caption.short', { face: t(`face.short.${move.face}`), dir: t(`dir.short.${d}`) })
  return { long, short }
}
