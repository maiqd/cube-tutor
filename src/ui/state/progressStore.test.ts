import { describe, it, expect } from 'vitest'
import {
  PROGRESS_KEY,
  createProgressStore,
  selectLearnedStageIds,
  selectStageStatus,
  selectStageStatuses,
  type ProgressStorage,
} from './progressStore'
import type { CurriculumModule } from '../../core/curriculum/types'

class MemoryStorage implements ProgressStorage {
  data: Record<string, string> = {}
  getItem(k: string) {
    return k in this.data ? this.data[k] : null
  }
  setItem(k: string, v: string) {
    this.data[k] = v
  }
  removeItem(k: string) {
    delete this.data[k]
  }
}

const throwing: ProgressStorage = {
  getItem() {
    throw new Error('denied')
  },
  setItem() {
    throw new Error('quota')
  },
  removeItem() {
    throw new Error('denied')
  },
}

const stage = (id: string, order: number, lessonIds: string[]) => ({
  id,
  title: id,
  goal: '',
  order,
  lessons: lessonIds.map((l) => ({ id: l, title: l, body: '', algorithmRefs: [] })),
  algorithms: [],
})
const curriculum: CurriculumModule = {
  methodId: 't',
  stages: [stage('s0', 0, ['a', 'b']), stage('s1', 1, ['c']), stage('s2', 2, ['d'])],
}

describe('progress store', () => {
  it('completeLesson updates state and writes storage', () => {
    const st = new MemoryStorage()
    const s = createProgressStore(st)
    s.getState().completeLesson('l1')
    s.getState().completeLesson('l1')
    expect(s.getState().completedLessons).toEqual(['l1'])
    expect(JSON.parse(st.data[PROGRESS_KEY]).completedLessons).toEqual(['l1'])
  })

  it('a fresh store restores from the same storage', () => {
    const st = new MemoryStorage()
    const s = createProgressStore(st)
    s.getState().completeLesson('l1')
    s.getState().toggleSound()
    const s2 = createProgressStore(st)
    expect(s2.getState().completedLessons).toEqual(['l1'])
    expect(s2.getState().soundOn).toBe(!createProgressStore(new MemoryStorage()).getState().soundOn)
  })

  it('reset empties state and clears storage', () => {
    const st = new MemoryStorage()
    const s = createProgressStore(st)
    s.getState().completeLesson('l1')
    s.getState().reset()
    expect(s.getState().completedLessons).toEqual([])
    expect(st.getItem(PROGRESS_KEY)).toBeNull()
  })

  it('falls back to memory when storage is undefined', () => {
    const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', { value: undefined, configurable: true })
    try {
      const s = createProgressStore()
      s.getState().completeLesson('x')
      expect(s.getState().completedLessons).toEqual(['x'])
    } finally {
      if (saved) Object.defineProperty(globalThis, 'localStorage', saved)
    }
  })

  it('does not crash when storage throws', () => {
    const s = createProgressStore(throwing)
    expect(s.getState().completedLessons).toEqual([])
    s.getState().completeLesson('x')
    s.getState().toggleSound()
    s.getState().reset()
    expect(s.getState().completedLessons).toEqual([])
  })

  it.each([
    ['not json', '{oops'],
    ['null', 'null'],
    ['array', '[]'],
    ['wrong types', '{"completedLessons":"a","soundOn":1}'],
    ['non-string lessons', '{"completedLessons":[1,2],"soundOn":true}'],
  ])('corrupt stored data (%s) falls back to defaults', (_n, raw) => {
    const st = new MemoryStorage()
    st.setItem(PROGRESS_KEY, raw)
    const s = createProgressStore(st)
    expect(s.getState().completedLessons).toEqual([])
    expect(typeof s.getState().soundOn).toBe('boolean')
  })
})

describe('selectors', () => {
  it('selectLearnedStageIds requires all lessons', () => {
    expect(selectLearnedStageIds({ completedLessons: ['a', 'c'], soundOn: false }, curriculum)).toEqual(['s1'])
    expect(selectLearnedStageIds({ completedLessons: ['a', 'b', 'd'], soundOn: false }, curriculum)).toEqual([
      's0',
      's2',
    ])
  })

  it('selectStageStatus', () => {
    const d = (completedLessons: string[]) => ({ completedLessons, soundOn: false })
    expect(selectStageStatus(d([]), curriculum, 's0')).toBe('in-progress')
    expect(selectStageStatus(d([]), curriculum, 's1')).toBe('locked')
    expect(selectStageStatus(d(['a', 'b']), curriculum, 's0')).toBe('done')
    expect(selectStageStatus(d(['a', 'b']), curriculum, 's1')).toBe('in-progress')
    expect(selectStageStatus(d(['a']), curriculum, 's1')).toBe('locked')
    expect(selectStageStatus(d(['a', 'b']), curriculum, 's2')).toBe('locked')
    // all-lessons-complete wins over locked (brief order)
    expect(selectStageStatus(d(['d']), curriculum, 's2')).toBe('done')
  })

  it('selectStageStatuses maps every stage id to its status', () => {
    const d = { completedLessons: ['a', 'b'], soundOn: false }
    expect(selectStageStatuses(d, curriculum)).toEqual({
      s0: selectStageStatus(d, curriculum, 's0'),
      s1: selectStageStatus(d, curriculum, 's1'),
      s2: selectStageStatus(d, curriculum, 's2'),
    })
  })
})
