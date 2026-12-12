import { describe, expect, it } from 'vitest'
import { memoryStorage, type ProgressStorage } from '../ui/state/progressStore'
import { LOCALE_KEY, bindLocaleToDocument, createLocaleStore, detectLocale } from './locale'
import { format, tm, translate, type TFunction } from './index'
import { CORE_MESSAGE_IDS } from '../core/messages'
import { en } from './en'
import { vi } from './vi'

describe('detectLocale', () => {
  it('maps vi* to vi and everything else to en', () => {
    expect(detectLocale('vi-VN')).toBe('vi')
    expect(detectLocale('vi')).toBe('vi')
    expect(detectLocale('en-US')).toBe('en')
    expect(detectLocale('fr')).toBe('en')
  })
})

describe('createLocaleStore', () => {
  it('starts null with empty storage and persists a choice', () => {
    const storage = memoryStorage()
    const store = createLocaleStore(storage)
    expect(store.getState().locale).toBeNull()
    store.getState().setLocale('vi')
    expect(store.getState().locale).toBe('vi')
    expect(storage.getItem(LOCALE_KEY)).toBe('vi')
  })

  it('restores a stored locale', () => {
    const storage = memoryStorage()
    storage.setItem(LOCALE_KEY, 'vi')
    expect(createLocaleStore(storage).getState().locale).toBe('vi')
  })

  it('treats a garbage stored value as not chosen', () => {
    const storage = memoryStorage()
    storage.setItem(LOCALE_KEY, 'fr')
    expect(createLocaleStore(storage).getState().locale).toBeNull()
  })

  it('works when storage is unavailable', () => {
    const broken: ProgressStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    const store = createLocaleStore(broken)
    expect(store.getState().locale).toBeNull()
    expect(() => store.getState().setLocale('vi')).not.toThrow()
    expect(store.getState().locale).toBe('vi')
  })
})

describe('format', () => {
  it('substitutes named params', () => {
    expect(format('Hi {name}, {n} left', { name: 'An', n: 3 })).toBe('Hi An, 3 left')
  })

  it('leaves unknown placeholders intact', () => {
    expect(format('Hi {name}, {missing}', { name: 'An' })).toBe('Hi An, {missing}')
    expect(format('Plain {x}')).toBe('Plain {x}')
  })
})

describe('dictionaries', () => {
  const placeholders = (s: string) => new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))

  it('every key has the same placeholders in en and vi', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(vi[key]), key).toEqual(placeholders(en[key]))
    }
  })
})

describe('update prompt copy', () => {
  it('matches the spec in English and Vietnamese', () => {
    expect(translate('en', 'update.ready')).toBe('A new version is ready.')
    expect(translate('en', 'update.reload')).toBe('Reload')
    expect(translate('en', 'update.later')).toBe('Later')
    expect(translate('vi', 'update.ready')).toBe('Đã có phiên bản mới.')
    expect(translate('vi', 'update.reload')).toBe('Tải lại')
    expect(translate('vi', 'update.later')).toBe('Để sau')
  })
})

describe('bindLocaleToDocument', () => {
  it('mirrors the locale to <html lang> and sets the title', () => {
    const store = createLocaleStore(memoryStorage())
    const root = document.createElement('html')
    const unbind = bindLocaleToDocument(store, root)
    expect(root.getAttribute('lang')).toBe('en')
    expect(document.title).toBe('Cube Tutor')
    store.getState().setLocale('vi')
    expect(root.getAttribute('lang')).toBe('vi')
    unbind()
    store.getState().setLocale('en')
    expect(root.getAttribute('lang')).toBe('vi')
  })
})

describe('core message ids', () => {
  it('has a non-empty entry in both en and vi for every CoreMessageId', () => {
    for (const id of CORE_MESSAGE_IDS) {
      expect(en[id], `en ${id}`).toBeTruthy()
      expect(vi[id], `vi ${id}`).toBeTruthy()
    }
  })

  it('keeps the same {placeholders} in en and vi', () => {
    const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
    for (const id of CORE_MESSAGE_IDS) expect(names(vi[id]), id).toEqual(names(en[id]))
  })

  it('tm renders a Msg through a translator', () => {
    const t: TFunction = (key, params) => translate('en', key, params)
    expect(tm(t, { id: 'practice.error.badToken', params: { token: 'Q' } })).toContain('"Q" is not a move')
    expect(tm(t, { id: 'practice.error.empty' })).toBe('type a scramble first')
  })
})

describe('useCurriculumText', () => {
  it('returns the locale text, and falls back to English when the locale has none', async () => {
    const { renderHook, act } = await import('@testing-library/react')
    const { localeStore } = await import('./locale')
    const { useCurriculumText } = await import('./index')
    const { enText } = await import('../test-utils/enText')
    const { methods } = await import('../core/registry')
    const { beginnerVi } = await import('../core/curriculum/text/beginner.vi')
    const beginner = methods.get('beginner')!
    methods.set('en-only', { ...beginner, text: { en: enText } })
    try {
      const { result } = renderHook(() => useCurriculumText())
      const { result: enOnly } = renderHook(() => useCurriculumText('en-only'))
      expect(result.current).toBe(enText)
      act(() => localeStore.getState().setLocale('vi'))
      expect(result.current).toBe(beginnerVi)
      expect(enOnly.current).toBe(enText) // no vi text for this method: falls back to English
    } finally {
      act(() => localeStore.getState().setLocale('en'))
      methods.delete('en-only')
    }
  })
})
