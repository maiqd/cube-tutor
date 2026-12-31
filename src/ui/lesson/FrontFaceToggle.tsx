import { useT } from '../../i18n'
import { FRONT_FACES } from './lessonGuide'

export function FrontFaceToggle({ frontRot, onRotate }: { frontRot: number; onRotate: () => void }) {
  const t = useT()
  const pair = FRONT_FACES[((frontRot % 4) + 4) % 4]
  const front = t(pair.colorKey)
  const right = t(pair.rightColorKey)
  return (
    <div className="ct-front-toggle">
      <span className="ct-front-toggle-label">{t('guide.frontToggle', { front, right })}</span>
      <button type="button" className="ct-btn ct-btn-secondary ct-btn-sm" onClick={onRotate}>
        {t('guide.frontToggleAction')}
      </button>
    </div>
  )
}
