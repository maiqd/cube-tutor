import { useT } from '../../i18n'
import { StickerDiagram } from '../StickerDiagram'
import type { VisualCard } from './lessonVisuals'

/** Responsive grid of focused 2D step and expected-result diagrams for a lesson. */
export function LessonVisualGuide({ cards, heading }: { cards: readonly VisualCard[]; heading?: string }) {
  const t = useT()
  if (cards.length === 0) return null
  return (
    <section className="ct-visual-guide" aria-label={heading ?? t('lesson.visual.guideTitle')}>
      {heading && <h3 className="ct-visual-guide-heading">{heading}</h3>}
      <div className="ct-visual-grid">
        {cards.map((card) => (
          <figure key={card.id} className={`ct-visual-card ct-visual-card-${card.kind}`}>
            <div className="ct-visual-card-head">
              <span className={`ct-visual-tag ct-visual-tag-${card.kind}`}>
                {t(card.kind === 'goal' ? 'lesson.visual.goalTag' : 'lesson.visual.stepTag')}
              </span>
              <h4>{t(card.titleKey)}</h4>
            </div>
            <StickerDiagram
              state={card.state}
              highlight={card.highlight}
              label={t(card.labelKey)}
              className="ct-visual-card-diagram"
            />
            <figcaption>{t(card.captionKey)}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
