import { Fragment } from 'react'
import { useT } from '../../i18n'
import type { LessonGuide } from './lessonGuide'

export function LessonGuideSteps({
  guide,
  activeSpotlight,
  onToggleSpotlight,
  onClearSpotlight,
}: {
  guide: LessonGuide
  activeSpotlight: string | null
  onToggleSpotlight: (id: string) => void
  onClearSpotlight: () => void
}) {
  const t = useT()
  const activeEntry = activeSpotlight ? guide.spotlights[activeSpotlight] : undefined
  return (
    <div className="ct-guide-steps">
      <ol className="ct-guide-step-list">
        {guide.steps.map((segments, stepIdx) => (
          <li key={stepIdx} className="ct-guide-step">
            {segments.map((seg, i) =>
              seg.kind === 'text' ? (
                <Fragment key={i}>{t(seg.key)}</Fragment>
              ) : (
                <button
                  key={i}
                  type="button"
                  className={`ct-spotlight-chip${activeSpotlight === seg.spotlight ? ' ct-spotlight-chip-on' : ''}`}
                  aria-pressed={activeSpotlight === seg.spotlight}
                  onClick={() => onToggleSpotlight(seg.spotlight)}
                >
                  {t(seg.labelKey)}
                </button>
              ),
            )}
          </li>
        ))}
      </ol>
      {activeEntry && (
        <div className="ct-spotlight-status">
          <span>{t('guide.spotting', { label: t(activeEntry.labelKey) })}</span>
          <button type="button" className="ct-link-btn" onClick={onClearSpotlight}>
            {t('guide.clearSpotlight')}
          </button>
        </div>
      )}
    </div>
  )
}
