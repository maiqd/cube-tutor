import { createSoundPlayer, installSoundUnlock, type AudioContextLike } from './sound'

function fakeContext() {
  const started: number[] = []
  const ctx: AudioContextLike = {
    currentTime: 1,
    destination: {},
    createOscillator: () => ({
      type: '',
      frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect: () => undefined,
      start: (t) => void started.push(t ?? 0),
      stop() {},
    }),
    createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: () => undefined }),
  }
  return { ctx, started }
}

describe('sound', () => {
  it('plays one click per call when on and unlocked', () => {
    const { ctx, started } = fakeContext()
    const p = createSoundPlayer({ isOn: () => true, createContext: () => ctx })
    p.unlock()
    p.play()
    p.play()
    expect(started).toHaveLength(2)
  })

  it('is silent when soundOn is false', () => {
    const { ctx, started } = fakeContext()
    let on = false
    const p = createSoundPlayer({ isOn: () => on, createContext: () => ctx })
    p.unlock()
    p.play()
    expect(started).toHaveLength(0)
    on = true
    p.play()
    expect(started).toHaveLength(1)
  })

  it('does not create the context until unlock (first gesture)', () => {
    const create = vi.fn(() => fakeContext().ctx)
    const p = createSoundPlayer({ isOn: () => true, createContext: create })
    p.play()
    expect(create).not.toHaveBeenCalled()
    p.unlock()
    p.unlock()
    expect(create).toHaveBeenCalledTimes(1)
  })

  it('no-ops safely when Web Audio is unavailable or throws', () => {
    const none = createSoundPlayer({ isOn: () => true, createContext: () => null })
    none.unlock()
    expect(() => none.play()).not.toThrow()
    const boom = createSoundPlayer({ isOn: () => true, createContext: () => { throw new Error('nope') } })
    expect(() => { boom.unlock(); boom.play() }).not.toThrow()
  })

  it('installSoundUnlock unlocks once on the first gesture', () => {
    const player = { unlock: vi.fn(), play: vi.fn() }
    installSoundUnlock(player)
    window.dispatchEvent(new Event('pointerdown'))
    window.dispatchEvent(new Event('keydown'))
    expect(player.unlock).toHaveBeenCalledTimes(1)
  })
})
