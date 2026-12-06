import { createStore, type StoreApi } from 'zustand/vanilla'
import { defaultStorage, type ProgressStorage } from '../ui/state/progressStore'

export type Locale = 'en' | 'vi'

export const LOCALES: readonly Locale[] = ['en', 'vi']

export const LOCALE_KEY = 'cube-tutor/locale/v1'

export interface LocaleState {
  /** `null` until the learner has chosen a language (the first-visit chooser shows). */
  locale: Locale | null
  setLocale(locale: Locale): void
}

const isLocale = (v: unknown): v is Locale => v === 'en' || v === 'vi'

function browserLanguage(): string {
  try {
    return typeof navigator !== 'undefined' && typeof navigator.language === 'string' ? navigator.language : ''
  } catch {
    return ''
  }
}

/** The locale to suggest for a browser language tag: `vi` for any `vi*` tag, otherwise `en`. */
export function detectLocale(language: string = browserLanguage()): Locale {
  return language.toLowerCase().startsWith('vi') ? 'vi' : 'en'
}

function initialLocale(storage: ProgressStorage): Locale | null {
  try {
    const raw = storage.getItem(LOCALE_KEY)
    if (isLocale(raw)) return raw
  } catch {
    // unreadable storage: treat as not yet chosen
  }
  return null
}

/**
 * Only an explicit choice is stored. The browser language (`nav`) never picks the
 * locale on its own; it is the suggestion the chooser highlights (see `detectLocale`).
 */
export function createLocaleStore(
  storage: ProgressStorage = defaultStorage(),
  nav: () => string = browserLanguage,
): StoreApi<LocaleState> & { suggested(): Locale } {
  const persist = (locale: Locale) => {
    try {
      storage.setItem(LOCALE_KEY, locale)
    } catch {
      // best-effort; in-memory state stays authoritative
    }
  }
  const store = createStore<LocaleState>()((set) => ({
    locale: initialLocale(storage),
    setLocale: (locale) => {
      set({ locale })
      persist(locale)
    },
  }))
  return Object.assign(store, { suggested: () => detectLocale(nav()) })
}

export const localeStore = createLocaleStore()

/**
 * Mirror the locale to `<html lang>` (`en` until a choice is made) and keep the
 * document title as the brand name. Returns an unsubscribe.
 */
export function bindLocaleToDocument(
  store: StoreApi<LocaleState> = localeStore,
  root: HTMLElement = document.documentElement,
): () => void {
  const apply = (locale: Locale | null) => {
    root.setAttribute('lang', locale ?? 'en')
    document.title = 'Cube Tutor'
  }
  apply(store.getState().locale)
  return store.subscribe((s) => apply(s.locale))
}
