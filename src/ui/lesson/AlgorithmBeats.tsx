import { formatMoves } from '../../core/cube/moves'
import { useT } from '../../i18n'
import type { GuideBeat } from './lessonGuide'

export function AlgorithmBeats({
  beats,
  activeBeatIndex,
  repeatInfo,
  onSelectBeat,
}: {
  beats: readonly GuideBeat[]
  activeBeatIndex: number
  repeatInfo?: { current: number; total: number } | null
  onSelectBeat: (index: number) => void
}) {
  const t = useT()
  if (beats.length === 0) return null
  return (
    <div className="ct-beats">
      <div className="ct-beats-head">
        <span className="ct-beats-heading">{t('guide.beatsHeading')}</span>
        {repeatInfo && repeatInfo.total > 1 && (
          <span className="ct-badge">{t('guide.repeatBadge', { current: repeatInfo.current, total: repeatInfo.total })}</span>
        )}
      </div>
      <div className="ct-beats-grid">
        {beats.map((b, i) => {
          const active = i === activeBeatIndex
          return (
            <button
              key={i}
              type="button"
              className={`ct-beat-card${active ? ' ct-beat-card-on' : ''}`}
              aria-current={active ? 'step' : undefined}
              onClick={() => onSelectBeat(i)}
            >
              <span className="ct-beat-moves">{formatMoves([...b.moves])}</span>
              <span className="ct-beat-title">{t(b.titleKey)}</span>
              <span className="ct-beat-desc">{t(b.descKey)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
