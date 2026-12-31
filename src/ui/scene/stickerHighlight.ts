export interface StickerVisual {
  color: string
  emissive: string
  emissiveIntensity: number
}

const DIM_FACTOR = 0.34

function dimHex(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.round(((n >> 16) & 255) * DIM_FACTOR)
  const g = Math.round(((n >> 8) & 255) * DIM_FACTOR)
  const b = Math.round((n & 255) * DIM_FACTOR)
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
}

/**
 * Pure spotlight styling for one sticker:
 * - No active highlight: unmodified color, zero emissive.
 * - Highlighted sticker: base color + pulsing emissive glow (`0.35..0.75`).
 * - Non-highlighted sticker: softly dimmed base color, zero emissive.
 */
export function computeStickerHighlight(
  index: number,
  baseColor: string,
  highlightSet: ReadonlySet<number> | null,
  pulsePhase: number,
): StickerVisual {
  if (!highlightSet || highlightSet.size === 0) {
    return { color: baseColor, emissive: '#000000', emissiveIntensity: 0 }
  }
  if (highlightSet.has(index)) {
    return {
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.55 + 0.2 * Math.sin(pulsePhase),
    }
  }
  return { color: dimHex(baseColor), emissive: '#000000', emissiveIntensity: 0 }
}
