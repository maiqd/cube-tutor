import { useStore } from 'zustand'
import { localeStore, type Locale } from '../i18n/locale'
import { useT } from '../i18n'

const NAMES: Record<Locale, string> = { en: 'English', vi: 'Tiếng Việt' }
const SHORT: Record<Locale, string> = { en: 'EN', vi: 'VI' }

/** Header button that shows the OTHER language (full name, or EN / VI at narrow widths). */
export function LanguageSwitch() {
  const t = useT()
  const current = useStore(localeStore, (s) => s.locale) ?? 'en'
  const other: Locale = current === 'en' ? 'vi' : 'en'
  return (
    <button
      type="button"
      className="ct-toggle ct-lang"
      aria-label={`${t('layout.language.switch', { language: NAMES[other] })} (${SHORT[other]})`}
      onClick={() => localeStore.getState().setLocale(other)}>
      <span lang={other} className="ct-lang-full" aria-hidden="true">{NAMES[other]}</span>
      <span lang={other} className="ct-lang-short" aria-hidden="true">{SHORT[other]}</span>
    </button>
  )
}
