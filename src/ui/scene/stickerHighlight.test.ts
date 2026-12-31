import { describe, expect, it } from 'vitest'
import { computeStickerHighlight } from './stickerHighlight'

function hexLuminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b
}

describe('computeStickerHighlight', () => {
  it('returns unmodified color with zero emissive when highlightSet is null or empty', () => {
    expect(computeStickerHighlight(5, '#ff5800', null, 0)).toEqual({
      color: '#ff5800',
      emissive: '#000000',
      emissiveIntensity: 0,
    })
    expect(computeStickerHighlight(5, '#ff5800', new Set(), 0)).toEqual({
      color: '#ff5800',
      emissive: '#000000',
      emissiveIntensity: 0,
    })
  })

  it('gives highlighted stickers a pulsing emissive glow while preserving base color', () => {
    const low = computeStickerHighlight(8, '#ffd500', new Set([8]), -Math.PI / 2)
    const high = computeStickerHighlight(8, '#ffd500', new Set([8]), Math.PI / 2)
    expect(low.color).toBe('#ffd500')
    expect(high.color).toBe('#ffd500')
    expect(low.emissive).toBe('#ffd500')
    expect(low.emissiveIntensity).toBeCloseTo(0.35, 2)
    expect(high.emissiveIntensity).toBeCloseTo(0.75, 2)
  })

  it('dims non-highlighted stickers softly with zero emissive', () => {
    const dimmed = computeStickerHighlight(3, '#ffd500', new Set([8]), 0)
    expect(dimmed.emissiveIntensity).toBe(0)
    expect(hexLuminance(dimmed.color)).toBeLessThan(hexLuminance('#ffd500') * 0.5)
  })
})
