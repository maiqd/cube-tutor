import { paintSticker, type Paint } from './paint'
import type { Face, Sticker } from './types'

export type Rgb = readonly [number, number, number]
export type Lab = { readonly l: number; readonly a: number; readonly b: number }

export interface ColorSample {
  readonly rgb: Rgb
  readonly clipped: boolean
}

export interface ObservedCenter {
  readonly color: Sticker
  readonly sample: Rgb
}

export interface FaceClassification {
  readonly centerOk: boolean
  readonly stickers: readonly (Sticker | null)[]
}

export const CANONICAL_RGB: Record<Sticker, Rgb> = {
  W: [255, 255, 255],
  Y: [255, 213, 0],
  O: [255, 88, 0],
  R: [196, 30, 58],
  G: [0, 155, 72],
  B: [0, 70, 173],
}

export const SCAN_FACES: readonly { readonly face: Face; readonly center: Sticker }[] = [
  { face: 'U', center: 'Y' },
  { face: 'F', center: 'G' },
  { face: 'R', center: 'O' },
  { face: 'B', center: 'B' },
  { face: 'L', center: 'R' },
  { face: 'D', center: 'W' },
]

const STICKERS: readonly Sticker[] = ['W', 'Y', 'O', 'R', 'G', 'B']
const EMPTY_STICKERS: readonly (Sticker | null)[] = [null, null, null, null, null, null, null, null]
const FACE_SAMPLE_INDEX: readonly number[] = [0, 1, 2, 3, 5, 6, 7, 8]

const FACE_START: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 }

export function applyFaceScan(paint: Paint, face: Face, stickers: readonly (Sticker | null)[]): Paint {
  if (stickers.length !== 8) return paint
  return FACE_SAMPLE_INDEX.reduce((next, offset, i) => {
    const color = stickers[i]
    if (color === null) return next
    return paintSticker(next, FACE_START[face] + offset, color)
  }, paint)
}

const XN = 0.95047
const YN = 1
const ZN = 1.08883

const srgbToLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

const linearToSrgb = (c: number): number => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

const labF = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787037 * t + 16 / 116)

const labFInv = (t: number): number => {
  const cubed = t ** 3
  return cubed > 0.008856 ? cubed : (t - 16 / 116) / 7.787037
}

export function toLab(rgb: Rgb): Lab {
  const r = srgbToLinear(rgb[0] / 255)
  const g = srgbToLinear(rgb[1] / 255)
  const b = srgbToLinear(rgb[2] / 255)
  const x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175
  const z = r * 0.0193339 + g * 0.119192 + b * 0.9503041
  const fx = labF(x / XN)
  const fy = labF(y / YN)
  const fz = labF(z / ZN)
  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) }
}

export function fromLab(lab: Lab): Rgb {
  const fy = (lab.l + 16) / 116
  const fx = fy + lab.a / 500
  const fz = fy - lab.b / 200
  const x = labFInv(fx) * XN
  const y = labFInv(fy) * YN
  const z = labFInv(fz) * ZN
  const r = x * 3.2404542 + y * -1.5371385 + z * -0.4985314
  const g = x * -0.969266 + y * 1.8760108 + z * 0.041556
  const b = x * 0.0556434 + y * -0.2040259 + z * 1.0572252
  const channel = (c: number): number => Math.round(Math.min(255, Math.max(0, linearToSrgb(c) * 255)))
  return [channel(r), channel(g), channel(b)]
}

const add = (p: Lab, q: Lab): Lab => ({ l: p.l + q.l, a: p.a + q.a, b: p.b + q.b })
const sub = (p: Lab, q: Lab): Lab => ({ l: p.l - q.l, a: p.a - q.a, b: p.b - q.b })
const dist = (p: Lab, q: Lab): number => Math.hypot(p.l - q.l, p.a - q.a, p.b - q.b)

function minSeparation(): number {
  return dist(toLab(CANONICAL_RGB.R), toLab(CANONICAL_RGB.O)) / 4
}

function winner(sample: Lab, refs: Record<Sticker, Lab>): Sticker | null {
  const ranked = STICKERS.map((color) => ({ color, d: dist(sample, refs[color]) })).sort((p, q) => p.d - q.d)
  if (ranked[1].d - ranked[0].d < minSeparation()) return null
  return ranked[0].color
}

export function classifyFace(
  samples: readonly ColorSample[],
  expected: Sticker,
  observed: readonly ObservedCenter[],
): FaceClassification {
  if (samples.length !== 9) return { centerOk: false, stickers: EMPTY_STICKERS }
  const center = samples[4]
  if (center.clipped) return { centerOk: false, stickers: EMPTY_STICKERS }
  const canonical = Object.fromEntries(STICKERS.map((color) => [color, toLab(CANONICAL_RGB[color])])) as Record<Sticker, Lab>
  const centerLab = toLab(center.rgb)
  if (winner(centerLab, canonical) !== expected) return { centerOk: false, stickers: EMPTY_STICKERS }
  const shift = sub(centerLab, canonical[expected])
  const refs = Object.fromEntries(
    STICKERS.map((color) => {
      if (color === expected) return [color, centerLab]
      const stored = observed.find((entry) => entry.color === color)
      return [color, stored ? toLab(stored.sample) : add(canonical[color], shift)]
    }),
  ) as Record<Sticker, Lab>
  return {
    centerOk: true,
    stickers: FACE_SAMPLE_INDEX.map((index) => {
      const sample = samples[index]
      if (sample.clipped) return null
      return winner(toLab(sample.rgb), refs)
    }),
  }
}