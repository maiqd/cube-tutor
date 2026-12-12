import { describe, expect, it, vi } from 'vitest'
import { bootServiceWorker, registerServiceWorker, type PwaRegister } from './pwa'
import { updatePromptStore } from './state/updatePromptStore'

function readyNav() {
  return { serviceWorker: { register: vi.fn() } }
}

describe('registerServiceWorker', () => {
  it('does not throw or register when serviceWorker is absent or throws on access', () => {
    const throwingNav = Object.defineProperty({}, 'serviceWorker', {
      get() {
        throw new DOMException('Blocked', 'SecurityError')
      },
    })
    const register = vi.fn()
    expect(() => registerServiceWorker({ nav: {}, register })).not.toThrow()
    expect(() => registerServiceWorker({ nav: throwingNav, register })).not.toThrow()
    expect(register).not.toHaveBeenCalled()
  })

  it('onNeedRefresh shows the bar, onOfflineReady does not, and onNeedReload is omitted', () => {
    updatePromptStore.setState({ visible: false, dismissed: false, apply: null })
    let refresh: (() => void) | undefined
    let offline: (() => void) | undefined
    const updater = vi.fn().mockResolvedValue(undefined)
    const register: PwaRegister = (options) => {
      expect(options).not.toHaveProperty('onNeedReload')
      refresh = options?.onNeedRefresh
      offline = options?.onOfflineReady
      return updater
    }
    registerServiceWorker({ nav: readyNav(), register })
    offline?.()
    expect(updatePromptStore.getState().visible).toBe(false)
    refresh?.()
    expect(updatePromptStore.getState().visible).toBe(true)
    updatePromptStore.getState().reload()
    expect(updater).toHaveBeenCalledOnce()
    expect(updater).toHaveBeenCalledWith()
  })

  it('a second onNeedRefresh after Later stays hidden', () => {
    updatePromptStore.setState({ visible: false, dismissed: false, apply: null })
    let refresh: (() => void) | undefined
    const register: PwaRegister = (options) => {
      refresh = options?.onNeedRefresh
      return async () => {}
    }
    registerServiceWorker({ nav: readyNav(), register })
    refresh?.()
    updatePromptStore.getState().later()
    refresh?.()
    expect(updatePromptStore.getState().visible).toBe(false)
  })

  it('swallows a throwing register and a register error', () => {
    updatePromptStore.setState({ visible: false, dismissed: false, apply: null })
    expect(() =>
      registerServiceWorker({
        nav: readyNav(),
        register: () => {
          throw new DOMException('Blocked', 'SecurityError')
        },
      }),
    ).not.toThrow()
    const register: PwaRegister = (options) => {
      options?.onRegisterError?.(new DOMException('Blocked', 'SecurityError'))
      return async () => {}
    }
    expect(() => registerServiceWorker({ nav: readyNav(), register })).not.toThrow()
    expect(updatePromptStore.getState().visible).toBe(false)
  })
})

describe('bootServiceWorker', () => {
  it('does not load the module when prod is false', () => {
    const load = vi.fn()
    bootServiceWorker(false, load, readyNav())
    expect(load).not.toHaveBeenCalled()
  })

  it('loads and registers when prod is true', async () => {
    const register = vi.fn().mockReturnValue(async () => {})
    const load = vi.fn().mockResolvedValue({ registerSW: register })
    bootServiceWorker(true, load, readyNav())
    await vi.waitFor(() => expect(register).toHaveBeenCalledOnce())
  })

  it('swallows a rejected import', async () => {
    const load = vi.fn().mockRejectedValue(new Error('missing'))
    expect(() => bootServiceWorker(true, load, readyNav())).not.toThrow()
    await Promise.resolve()
  })
})
