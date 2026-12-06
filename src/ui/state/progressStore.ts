import { createStore } from 'zustand/vanilla'
import type { CurriculumModule } from '../../core/curriculum/types'

export interface ProgressStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const PROGRESS_KEY = 'cube-tutor/progress/v1'

export interface ProgressData {
  completedLessons: string[]
  soundOn: boolean
}

export interface ProgressActions {
  completeLesson(id: string): void
  toggleSound(): void
  /** Forget every completed lesson; the sound setting is kept. */
  resetProgress(): void
  reset(): void
}

export type ProgressState = ProgressData & ProgressActions

/** Sound defaults to off: unexpected audio is worse than a missing opt-in. */
const DEFAULTS: ProgressData = { completedLessons: [], soundOn: false }

export function memoryStorage(): ProgressStorage {
  const m = new Map<string, string>()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  }
}

export function defaultStorage(): ProgressStorage {
  try {
    const ls = (globalThis as { localStorage?: ProgressStorage }).localStorage
    if (ls) return ls
  } catch {
    // accessing localStorage can throw (e.g. blocked cookies)
  }
  return memoryStorage()
}

function hydrate(storage: ProgressStorage): ProgressData {
  try {
    const raw = storage.getItem(PROGRESS_KEY)
    if (raw == null) return { ...DEFAULTS }
    const v: unknown = JSON.parse(raw)
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return { ...DEFAULTS }
    const { completedLessons, soundOn } = v as Record<string, unknown>
    if (
      !Array.isArray(completedLessons) ||
      !completedLessons.every((x) => typeof x === 'string') ||
      typeof soundOn !== 'boolean'
    ) {
      return { ...DEFAULTS }
    }
    return { completedLessons: [...new Set(completedLessons as string[])], soundOn }
  } catch {
    return { ...DEFAULTS }
  }
}

export function createProgressStore(storage: ProgressStorage = defaultStorage()) {
  const store = createStore<ProgressState>()((set) => ({
    ...hydrate(storage),
    completeLesson: (id) =>
      set((s) => (s.completedLessons.includes(id) ? s : { completedLessons: [...s.completedLessons, id] })),
    toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
    resetProgress: () => set({ completedLessons: [] }),
    reset: () => set({ ...DEFAULTS }),
  }))

  let lastSaved: ProgressData | null = null
  store.subscribe((s) => {
    const data: ProgressData = { completedLessons: s.completedLessons, soundOn: s.soundOn }
    if (lastSaved && lastSaved.completedLessons === data.completedLessons && lastSaved.soundOn === data.soundOn) return
    lastSaved = data
    try {
      if (data.completedLessons.length === 0 && data.soundOn === DEFAULTS.soundOn) {
        storage.removeItem(PROGRESS_KEY)
      } else {
        storage.setItem(PROGRESS_KEY, JSON.stringify(data))
      }
    } catch {
      // persistence is best-effort; in-memory state remains authoritative
    }
  })

  return store
}

export const progressStore = createProgressStore()

export function selectLearnedStageIds(data: ProgressData, curriculum: CurriculumModule): string[] {
  const done = new Set(data.completedLessons)
  return curriculum.stages.filter((st) => st.lessons.every((l) => done.has(l.id))).map((st) => st.id)
}

export function selectStageStatus(
  data: ProgressData,
  curriculum: CurriculumModule,
  stageId: string,
): 'locked' | 'in-progress' | 'done' {
  const done = new Set(data.completedLessons)
  const stages = [...curriculum.stages].sort((a, b) => a.order - b.order)
  const idx = stages.findIndex((s) => s.id === stageId)
  const stage = stages[idx]
  if (stage && stage.lessons.every((l) => done.has(l.id))) return 'done'
  const earlierNotDone = stages.slice(0, Math.max(idx, 0)).some((s) => !s.lessons.every((l) => done.has(l.id)))
  return earlierNotDone ? 'locked' : 'in-progress'
}

/** Status of every stage, keyed by stage id (one pass for screens that list many stages). */
export function selectStageStatuses(
  data: ProgressData,
  curriculum: CurriculumModule,
): Record<string, 'locked' | 'in-progress' | 'done'> {
  return Object.fromEntries(curriculum.stages.map((st) => [st.id, selectStageStatus(data, curriculum, st.id)]))
}
