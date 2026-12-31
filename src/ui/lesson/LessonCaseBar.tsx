import { useT } from '../../i18n'
import type { GuideCase } from './lessonGuide'

export function LessonCaseBar({
  cases,
  activeCaseId,
  onSelectCase,
}: {
  cases: readonly GuideCase[]
  activeCaseId: string
  onSelectCase: (id: string) => void
}) {
  const t = useT()
  if (cases.length === 0) return null
  const active = cases.find((c) => c.id === activeCaseId) ?? cases[0]
  return (
    <div className="ct-case-bar" role="region" aria-label={t('guide.casesHeading')}>
      <span className="ct-case-heading">{t('guide.casesHeading')}</span>
      <div className="ct-case-pills">
        {cases.map((c) => {
          const pressed = c.id === active.id
          return (
            <button
              key={c.id}
              type="button"
              className={`ct-case-pill${pressed ? ' ct-case-pill-on' : ''}`}
              aria-pressed={pressed}
              onClick={() => onSelectCase(c.id)}
            >
              {t(c.labelKey)}
            </button>
          )
        })}
      </div>
      <p className="ct-case-note">{t(active.noteKey)}</p>
    </div>
  )
}
