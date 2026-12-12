import { useStore } from 'zustand'
import { useT } from '../i18n'
import { updatePromptStore } from './state/updatePromptStore'

export function UpdatePrompt() {
  const t = useT()
  const visible = useStore(updatePromptStore, (s) => s.visible)
  if (!visible) return null

  return (
    <div className="ct-update" role="region" aria-labelledby="ct-update-ready">
      <p id="ct-update-ready">{t('update.ready')}</p>
      <button type="button" className="ct-btn" onClick={() => updatePromptStore.getState().reload()}>
        {t('update.reload')}
      </button>
      <button
        type="button"
        className="ct-btn ct-btn-secondary"
        onClick={() => updatePromptStore.getState().later()}
      >
        {t('update.later')}
      </button>
    </div>
  )
}
