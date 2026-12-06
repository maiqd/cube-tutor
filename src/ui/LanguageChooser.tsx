import { useEffect, useRef } from 'react'
import { localeStore, type Locale } from '../i18n/locale'
import { themeCss } from './theme'

// The chooser can't depend on a locale that isn't chosen yet, so its text is always bilingual.
const OPTIONS: { locale: Locale; name: string; lang: string }[] = [
  { locale: 'en', name: 'English', lang: 'en' },
  { locale: 'vi', name: 'Tiếng Việt', lang: 'vi' },
]

export function LanguageChooser() {
  const suggested = localeStore.suggested()
  const suggestedRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    suggestedRef.current?.focus()
  }, [])

  return (
    <div className="ct-chooser">
      <style>{themeCss}</style>
      <div className="ct-chooser-card" role="dialog" aria-modal="true" aria-labelledby="ct-chooser-title">
        <h1 id="ct-chooser-title"><span lang="en">Choose your language</span> / <span lang="vi">Chọn ngôn ngữ</span></h1>
        <div className="ct-chooser-options">
          {OPTIONS.map((o) => (
            <button
              key={o.locale}
              type="button"
              lang={o.lang}
              className="ct-chooser-btn"
              data-suggested={o.locale === suggested}
              ref={o.locale === suggested ? suggestedRef : undefined}
              onClick={() => localeStore.getState().setLocale(o.locale)}>
              {o.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
