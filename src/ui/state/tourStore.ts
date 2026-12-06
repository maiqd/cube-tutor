import { createStore } from 'zustand/vanilla'
import { defaultStorage, type ProgressStorage } from './progressStore'

export const TOUR_KEY = 'cube-tutor/tour/v1'

export type TourId = 'home' | 'practice'

export const TOUR_IDS: readonly TourId[] = ['home', 'practice']

export interface TourState {
  seen: Record<TourId, boolean>
  active: TourId | null
  stepIndex: number
  start(id: TourId): void
  /** Advance; on the last step (of `stepCount`) closes the tour and marks it seen. */
  next(stepCount: number): void
  back(): void
  /** Skip or finish: marks the active tour seen and closes it. */
  close(): void
  markAllSeen(): void
}

const NONE_SEEN: Record<TourId, boolean> = { home: false, practice: false }

function hydrate(storage: ProgressStorage): Record<TourId, boolean> {
  try {
    const raw = storage.getItem(TOUR_KEY)
    if (raw == null) return { ...NONE_SEEN }
    const v: unknown = JSON.parse(raw)
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return { ...NONE_SEEN }
    const o = v as Record<string, unknown>
    return { home: o.home === true, practice: o.practice === true }
  } catch {
    return { ...NONE_SEEN }
  }
}

export function createTourStore(storage: ProgressStorage = defaultStorage()) {
  const persist = (seen: Record<TourId, boolean>) => {
    try {
      storage.setItem(TOUR_KEY, JSON.stringify(seen))
    } catch {
      // best-effort; in-memory state stays authoritative
    }
  }
  return createStore<TourState>()((set, get) => {
    const close = () => {
      const { active, seen } = get()
      const next = active ? { ...seen, [active]: true } : seen
      set({ seen: next, active: null, stepIndex: 0 })
      persist(next)
    }
    return {
      seen: hydrate(storage),
      active: null,
      stepIndex: 0,
      start: (id) => set({ active: id, stepIndex: 0 }),
      next: (stepCount) => {
        if (get().stepIndex >= stepCount - 1) close()
        else set((s) => ({ stepIndex: s.stepIndex + 1 }))
      },
      back: () => set((s) => ({ stepIndex: Math.max(0, s.stepIndex - 1) })),
      close,
      markAllSeen: () => {
        const seen = { home: true, practice: true }
        set({ seen })
        persist(seen)
      },
    }
  })
}

export const tourStore = createTourStore()
