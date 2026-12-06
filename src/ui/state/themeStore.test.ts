import { createThemeStore, bindThemeToDocument, THEME_COLORS, THEME_KEY } from './themeStore'
import { memoryStorage, type ProgressStorage } from './progressStore'

const light = () => false
const dark = () => true

describe('themeStore', () => {
  it('defaults to toybox, or night when the OS prefers dark', () => {
    expect(createThemeStore(memoryStorage(), light).getState().theme).toBe('toybox')
    expect(createThemeStore(memoryStorage(), dark).getState().theme).toBe('night')
  })

  it('a stored choice beats the OS preference', () => {
    const s = memoryStorage()
    s.setItem(THEME_KEY, 'toybox')
    expect(createThemeStore(s, dark).getState().theme).toBe('toybox')
  })

  it('ignores garbage in storage', () => {
    const s = memoryStorage()
    s.setItem(THEME_KEY, 'neon')
    expect(createThemeStore(s, light).getState().theme).toBe('toybox')
  })

  it('toggle switches and persists; a new store reads it back', () => {
    const s = memoryStorage()
    const store = createThemeStore(s, light)
    store.getState().toggleTheme()
    expect(store.getState().theme).toBe('night')
    expect(s.getItem(THEME_KEY)).toBe('night')
    expect(createThemeStore(s, light).getState().theme).toBe('night')
  })

  it('does not persist until the user chooses', () => {
    const s = memoryStorage()
    createThemeStore(s, dark)
    expect(s.getItem(THEME_KEY)).toBeNull()
  })

  it('survives storage that throws', () => {
    const broken: ProgressStorage = {
      getItem() { throw new Error('blocked') },
      setItem() { throw new Error('blocked') },
      removeItem() { throw new Error('blocked') },
    }
    const store = createThemeStore(broken, dark)
    expect(store.getState().theme).toBe('night')
    store.getState().setTheme('toybox')
    expect(store.getState().theme).toBe('toybox')
  })

  it('bindThemeToDocument mirrors the theme onto the root element', () => {
    const store = createThemeStore(memoryStorage(), light)
    const root = document.createElement('html')
    const off = bindThemeToDocument(store, root)
    expect(root.dataset.theme).toBe('toybox')
    store.getState().setTheme('night')
    expect(root.dataset.theme).toBe('night')
    off()
    store.getState().setTheme('toybox')
    expect(root.dataset.theme).toBe('night')
  })

  it('bindThemeToDocument syncs <meta name="theme-color"> on mount and toggle', () => {
    const store = createThemeStore(memoryStorage(), light)
    const root = document.createElement('html')
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    const off = bindThemeToDocument(store, root, meta)
    expect(meta.content).toBe(THEME_COLORS.toybox)
    store.getState().setTheme('night')
    expect(meta.content).toBe(THEME_COLORS.night)
    off()
    store.getState().setTheme('toybox')
    expect(meta.content).toBe(THEME_COLORS.night)
  })

  it('bindThemeToDocument does not throw when no theme-color meta exists', () => {
    const store = createThemeStore(memoryStorage(), dark)
    const root = document.createElement('html')
    const off = bindThemeToDocument(store, root, null)
    expect(root.dataset.theme).toBe('night')
    store.getState().setTheme('toybox')
    expect(root.dataset.theme).toBe('toybox')
    off()
  })
})
