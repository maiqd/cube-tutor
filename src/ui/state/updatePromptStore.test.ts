import { describe, expect, it, vi } from 'vitest'
import { createUpdatePromptStore } from './updatePromptStore'

describe('createUpdatePromptStore', () => {
  it('starts hidden', () => {
    const store = createUpdatePromptStore()
    expect(store.getState().visible).toBe(false)
    expect(store.getState().dismissed).toBe(false)
    expect(store.getState().apply).toBeNull()
  })

  it('show records the updater and reveals the bar', () => {
    const store = createUpdatePromptStore()
    const apply = vi.fn().mockResolvedValue(undefined)
    store.getState().show(apply)
    expect(store.getState().visible).toBe(true)
    expect(store.getState().apply).toBe(apply)
  })

  it('a second show before Later replaces the updater', () => {
    const store = createUpdatePromptStore()
    const first = vi.fn().mockResolvedValue(undefined)
    const second = vi.fn().mockResolvedValue(undefined)
    store.getState().show(first)
    store.getState().show(second)
    store.getState().reload()
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('Later hides the bar and a later show in that store does nothing', () => {
    const store = createUpdatePromptStore()
    store.getState().show(async () => {})
    store.getState().later()
    expect(store.getState().visible).toBe(false)
    expect(store.getState().dismissed).toBe(true)
    store.getState().show(async () => {})
    expect(store.getState().visible).toBe(false)
  })

  it('a new store shows again after another store was dismissed', () => {
    const first = createUpdatePromptStore()
    first.getState().show(async () => {})
    first.getState().later()
    const next = createUpdatePromptStore()
    next.getState().show(async () => {})
    expect(next.getState().visible).toBe(true)
  })

  it('reload with no updater does not throw', () => {
    expect(() => createUpdatePromptStore().getState().reload()).not.toThrow()
  })

  it('does not write localStorage', () => {
    const before = localStorage.length
    const store = createUpdatePromptStore()
    store.getState().show(async () => {})
    store.getState().later()
    store.getState().reload()
    expect(localStorage.length).toBe(before)
  })
})
