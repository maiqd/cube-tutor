import { describe, expect, it } from 'vitest'
import { memoryStorage, type ProgressStorage } from './progressStore'
import { TOUR_KEY, createTourStore } from './tourStore'

describe('tourStore', () => {
  it('starts with nothing seen', () => {
    const s = createTourStore(memoryStorage()).getState()
    expect(s.seen).toEqual({ home: false, practice: false })
    expect(s.active).toBeNull()
  })

  it('start sets active and resets stepIndex to 0', () => {
    const store = createTourStore(memoryStorage())
    store.getState().start('home')
    store.getState().next(4)
    store.getState().start('practice')
    expect(store.getState().active).toBe('practice')
    expect(store.getState().stepIndex).toBe(0)
  })

  it('next advances, back does not go below 0', () => {
    const store = createTourStore(memoryStorage())
    store.getState().start('home')
    store.getState().next(4)
    expect(store.getState().stepIndex).toBe(1)
    store.getState().back()
    store.getState().back()
    expect(store.getState().stepIndex).toBe(0)
  })

  it('next on the last step closes and marks seen', () => {
    const store = createTourStore(memoryStorage())
    store.getState().start('home')
    store.getState().next(2)
    store.getState().next(2)
    expect(store.getState().active).toBeNull()
    expect(store.getState().seen.home).toBe(true)
  })

  it('close persists seen and a fresh store reads it back', () => {
    const storage = memoryStorage()
    const store = createTourStore(storage)
    store.getState().start('practice')
    store.getState().close()
    expect(store.getState().stepIndex).toBe(0)
    expect(createTourStore(storage).getState().seen).toEqual({ home: false, practice: true })
  })

  it('treats a garbage stored value as nothing seen', () => {
    for (const raw of ['not json', '[1]', 'null', '{"home":"yes"}']) {
      const storage = memoryStorage()
      storage.setItem(TOUR_KEY, raw)
      expect(createTourStore(storage).getState().seen).toEqual({ home: false, practice: false })
    }
  })

  it('still works in memory when storage throws', () => {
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
    const store = createTourStore(broken)
    store.getState().start('home')
    store.getState().close()
    expect(store.getState().seen.home).toBe(true)
  })

  it('start on an already-seen tour activates it and keeps seen (replay)', () => {
    const store = createTourStore(memoryStorage())
    store.getState().markAllSeen()
    store.getState().start('home')
    expect(store.getState().active).toBe('home')
    expect(store.getState().seen.home).toBe(true)
  })
})
