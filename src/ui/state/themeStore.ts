import { createStore } from 'zustand/vanilla'
import { defaultStorage, type ProgressStorage } from './progressStore'

export const THEME_KEY = 'cube-tutor/theme/v1'

export type ThemeName = 'toybox' | 'night'

export const THEME_NAMES: readonly ThemeName[] = ['toybox', 'night']

export const THEME_LABELS: Record<ThemeName, string> = { toybox: 'Toy Box', night: 'Night Session' }

export const THEME_COLORS: Record<ThemeName, string> = { toybox: '#fff4de', night: '#0f1014' }

export interface ThemeState {
  theme: ThemeName
  setTheme(theme: ThemeName): void
  toggleTheme(): void
}

const isThemeName = (v: unknown): v is ThemeName => v === 'toybox' || v === 'night'

/** OS colour-scheme preference; false where matchMedia is unavailable. */
export function prefersDark(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  } catch {
    return false
  }
}

function initialTheme(storage: ProgressStorage, dark: () => boolean): ThemeName {
  try {
    const raw = storage.getItem(THEME_KEY)
    if (isThemeName(raw)) return raw
  } catch {
    // unreadable storage: fall through to the OS preference
  }
  return dark() ? 'night' : 'toybox'
}

/**
 * Only an explicit choice is persisted, so until the user picks a theme the app
 * keeps following the OS colour scheme.
 */
export function createThemeStore(storage: ProgressStorage = defaultStorage(), dark: () => boolean = prefersDark) {
  const persist = (theme: ThemeName) => {
    try {
      storage.setItem(THEME_KEY, theme)
    } catch {
      // best-effort; in-memory state stays authoritative
    }
  }
  return createStore<ThemeState>()((set, get) => ({
    theme: initialTheme(storage, dark),
    setTheme: (theme) => {
      set({ theme })
      persist(theme)
    },
    toggleTheme: () => get().setTheme(get().theme === 'toybox' ? 'night' : 'toybox'),
  }))
}

export const themeStore = createThemeStore()

/** Mirrors the store onto <html data-theme> and <meta name="theme-color">; returns an unsubscribe. */
export function bindThemeToDocument(
  store: typeof themeStore = themeStore,
  root: HTMLElement = document.documentElement,
  themeColorMeta: HTMLMetaElement | null = root.ownerDocument?.querySelector<HTMLMetaElement>('meta[name="theme-color"]') ?? null,
) {
  const apply = (theme: ThemeName) => {
    root.dataset.theme = theme
    if (themeColorMeta) themeColorMeta.content = THEME_COLORS[theme]
  }
  apply(store.getState().theme)
  return store.subscribe((s) => apply(s.theme))
}
