import { describe, expect, it } from 'vitest'
import { placeCard } from './placement'

const card = { w: 340, h: 434, illH: 181 }
const box = (top: number, height: number, left = 100, width = 1000) => ({ top, left, width, height })

describe('placeCard', () => {
  it('puts the card below a small target when it fits', () => {
    const p = placeCard(box(10, 40, 100, 80), 1280, 900, card)
    expect(p).toMatchObject({ compact: false, style: { top: 10 + 40 + 6 + 12, left: 100 } })
  })

  it('never lets the card run off the bottom of the viewport (measured height, not a guess)', () => {
    // 1280x1150, scene at y=440..820: 434px card below would end at 1267 > 1150.
    const p = placeCard(box(440, 380), 1280, 1150, card)
    const s = p.style as { top?: number }
    if (s.top !== undefined) expect(s.top + card.h).toBeLessThanOrEqual(1150)
  })

  it('on a wide viewport parks the card at the side, clear of the centred cube', () => {
    const p = placeCard(box(440, 380), 1280, 1150, card)
    expect(p.style).toMatchObject({ right: 24 })
    expect(p.compact).toBe(false)
  })

  it('at medium width, where no side clears the cube, never overlaps it with the full card', () => {
    // 820x900: scene 18..802 centred at 410; cube spans ~250..570; a 340px card at the right starts at 456.
    const p = placeCard(box(260, 380, 18, 784), 820, 900, card)
    const s = p.style as { right?: number; left?: number }
    expect(s.right === 24 && !p.compact).toBe(false)
    expect(s.left === 24 && !p.compact).toBe(false)
  })

  it('at medium width drops the illustration (compact) and still stays inside the viewport', () => {
    const p = placeCard(box(260, 380, 18, 784), 820, 900, card)
    expect(p.compact).toBe(true)
    const s = p.style as { top?: number }
    expect(s.top).toBeGreaterThanOrEqual(12)
    expect(s.top! + (card.h - card.illH - 8)).toBeLessThanOrEqual(900 - 12)
  })
})
