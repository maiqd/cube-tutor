import { progressStore } from './state/progressStore'

/** The slice of Web Audio the click needs (also what tests fake). */
export interface AudioContextLike {
  readonly currentTime: number
  readonly state?: string
  readonly destination: unknown
  resume?(): Promise<void> | void
  createOscillator(): {
    type: string
    frequency: { setValueAtTime(v: number, t: number): void; exponentialRampToValueAtTime(v: number, t: number): void }
    connect(n: unknown): unknown
    start(t?: number): void
    stop(t?: number): void
  }
  createGain(): {
    gain: { setValueAtTime(v: number, t: number): void; exponentialRampToValueAtTime(v: number, t: number): void }
    connect(n: unknown): unknown
  }
}

export interface SoundPlayer {
  /** Create the AudioContext. Call from a user gesture (browsers keep it suspended otherwise). */
  unlock(): void
  /** Play one twist click if sound is on and audio is available; never throws. */
  play(): void
}

export function createSoundPlayer(opts: {
  isOn: () => boolean
  createContext: () => AudioContextLike | null
}): SoundPlayer {
  let ctx: AudioContextLike | null = null
  let failed = false

  const unlock = () => {
    if (ctx || failed) return
    try {
      ctx = opts.createContext()
    } catch {
      ctx = null
    }
    if (!ctx) failed = true
  }

  return {
    unlock,
    play() {
      if (!opts.isOn() || !ctx) return
      try {
        if (ctx.state === 'suspended') void ctx.resume?.()
        const t = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        // A short, soft "tick": a fast downward pitch sweep under a 50 ms envelope.
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(900, t)
        osc.frequency.exponentialRampToValueAtTime(260, t + 0.04)
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(0.12, t + 0.004)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(t)
        osc.stop(t + 0.06)
      } catch {
        // audio is a nicety; never break a twist
      }
    },
  }
}

function browserContext(): AudioContextLike | null {
  const w = globalThis as unknown as {
    AudioContext?: new () => AudioContextLike
    webkitAudioContext?: new () => AudioContextLike
  }
  const Ctor = w.AudioContext ?? w.webkitAudioContext
  return Ctor ? new Ctor() : null
}

export const twistSound = createSoundPlayer({
  isOn: () => progressStore.getState().soundOn,
  createContext: browserContext,
})

/** Unlocks audio on the first pointer/key gesture, then stops listening. Returns a cleanup. */
export function installSoundUnlock(player: SoundPlayer = twistSound, target: Window = window): () => void {
  const events = ['pointerdown', 'keydown'] as const
  const off = () => events.forEach((e) => target.removeEventListener(e, handler, true))
  const handler = () => {
    player.unlock()
    off()
  }
  events.forEach((e) => target.addEventListener(e, handler, true))
  return off
}
