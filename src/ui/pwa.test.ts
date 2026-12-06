import { describe, it, expect, vi } from 'vitest'
import { registerServiceWorker } from './pwa'

describe('registerServiceWorker', () => {
  it('registers sw.js under baseUrl when the window loads', async () => {
    const register = vi.fn().mockResolvedValue({})
    let onLoad: (() => void) | undefined
    const target = {
      addEventListener: vi.fn((event: string, cb: () => void) => {
        if (event === 'load') onLoad = cb
      }),
    }

    registerServiceWorker({
      baseUrl: '/cube-tutor/',
      nav: { serviceWorker: { register } },
      win: target,
    })

    expect(register).not.toHaveBeenCalled()
    onLoad?.()
    await Promise.resolve()
    expect(register).toHaveBeenCalledWith('/cube-tutor/sw.js', { scope: '/cube-tutor/' })
  })

  it('swallows SecurityError rejection from register() without throwing', async () => {
    const register = vi.fn().mockRejectedValue(new DOMException('Storage blocked', 'SecurityError'))
    let onLoad: (() => void) | undefined
    const target = {
      addEventListener: vi.fn((event: string, cb: () => void) => {
        if (event === 'load') onLoad = cb
      }),
    }

    registerServiceWorker({
      baseUrl: '/cube-tutor/',
      nav: { serviceWorker: { register } },
      win: target,
    })

    expect(() => onLoad?.()).not.toThrow()
    await Promise.resolve()
    expect(register).toHaveBeenCalledTimes(1)
  })

  it('does not throw when navigator.serviceWorker is absent or throws on access', () => {
    const throwingNav = Object.defineProperty({}, 'serviceWorker', {
      get() {
        throw new DOMException('Blocked', 'SecurityError')
      },
    })
    const target = { addEventListener: vi.fn() }

    expect(() => registerServiceWorker({ baseUrl: '/cube-tutor/', nav: {}, win: target })).not.toThrow()
    expect(() => registerServiceWorker({ baseUrl: '/cube-tutor/', nav: throwingNav, win: target })).not.toThrow()
    expect(target.addEventListener).not.toHaveBeenCalled()
  })
})
