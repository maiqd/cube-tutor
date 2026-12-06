import { describe, expect, it } from 'vitest'
import { en } from '../../i18n/en'
import { vi } from '../../i18n/vi'
import { TOUR_STEPS } from './tourSteps'

const all = Object.values(TOUR_STEPS).flat()

describe('TOUR_STEPS', () => {
  it('home has 4 steps and practice has 4 steps', () => {
    expect(TOUR_STEPS.home).toHaveLength(4)
    expect(TOUR_STEPS.practice).toHaveLength(4)
  })

  it('step ids are unique', () => {
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  })

  it('every step has non-empty title and body in en and vi', () => {
    for (const s of all) {
      for (const key of [s.titleKey, s.bodyKey]) {
        expect(en[key], `en ${key}`).toBeTruthy()
        expect(vi[key], `vi ${key}`).toBeTruthy()
      }
    }
  })

  it('the keyboard step keeps notation untranslated in en and vi', () => {
    const step = TOUR_STEPS.practice.find((s) => s.illustration === 'keyboard')!
    for (const dict of [en, vi]) {
      const body = dict[step.bodyKey]
      expect(body).toContain('R')
      expect(body).toContain("U'")
      expect(body).toContain('F2')
    }
  })

  it('every illustration has alt text in en and vi', () => {
    for (const kind of ['orbit', 'twist', 'keyboard'] as const) {
      expect(en[`tour.illustration.${kind}`]).toBeTruthy()
      expect(vi[`tour.illustration.${kind}`]).toBeTruthy()
    }
  })

  it('vi tour text never says bare "khối" (glossary; "Giải khối này" is the CTA label)', () => {
    for (const [key, value] of Object.entries(vi)) {
      if (key.startsWith('tour.')) expect(value, key).not.toMatch(/khối(?! Rubik| này)/)
    }
  })

  it('twist and keys steps say they work in Twist it mode (other modes show the cube read-only)', () => {
    for (const id of ['practice-twist', 'practice-keys'] as const) {
      const step = TOUR_STEPS.practice.find((s) => s.id === id)!
      expect(en[step.bodyKey], `en ${id}`).toContain('Twist it')
      expect(vi[step.bodyKey], `vi ${id}`).toContain('Tự xoay')
    }
  })
})
