# Camera Scan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Let Paint it fill the net from six guided camera stills, one face at a time, using this cube’s accepted center colors.

**Architecture:** `src/core/cube/scan.ts` classifies nine RGB samples and writes stickers through `paintSticker`. `sampleFrame.ts` turns a pixel buffer into those samples. `scanSession.ts` is the shutter/retake/accept/skip/back state machine. `FaceScan` owns the camera element only. Practice’s existing `Paint` and Solve path are unchanged.

**Tech Stack:** TypeScript, Vitest, React 19, Testing Library, Playwright Chromium, `getUserMedia` (no new dependency).

## Global Constraints

- Core stays free of React and the DOM. `CubeState`, `validate`, the solver, and `solveFlow` stay as they are.
- Centers written through `paintSticker` never change. A `null` sticker does not erase a cell.
- Canonical sRGB: W `255,255,255`; Y `255,213,0`; O `255,88,0`; R `196,30,58`; G `0,155,72`; B `0,70,173`.
- Lab uses the IEC 61966-2-1 sRGB transfer, the D65 XYZ matrix, and CIE 1976 Lab at the D65 white point. Distance is Euclidean Lab.
- `MIN_SEPARATION` is one quarter of the Lab distance between canonical red and canonical orange.
- A stored center is that sample’s Lab with no further shift. The current photo’s shift applies only to colors not accepted yet. The expected color’s reference is the center just sampled.
- Face order is U, F, R, B, L, D. Cues: U green toward the bottom; F/R/B/L yellow toward the top; D green toward the top.
- Camera constraint is `{ video: { facingMode: { ideal: 'environment' } }, audio: false }`. The video element is `muted`, `autoPlay`, and `playsInline`.
- Guide side is 80% of the shorter side of the video element, centered. Samples average the central 50% of each cell. A sample is clipped when more than half of those pixels have any channel ≥ 250.
- New copy is in `src/i18n/en.ts` and `src/i18n/vi.ts`. No new `Msg` key. Vietnamese follows `docs/superpowers/specs/vi-glossary.md`.
- The frame is dropped after the nine samples are computed. Learned centers live in memory until Clear or leaving Paint it.
- Spec: `docs/superpowers/specs/2026-12-12-camera-scan-design.md`.

---

### Task 1: Face color matching

**Files:**
- Create: `src/core/cube/scan.ts`
- Test: `src/core/cube/scan.test.ts`

**Interfaces:**
- Consumes: `Sticker` and `Face` from `src/core/cube/types.ts`.
- Produces:

```ts
export type Rgb = readonly [number, number, number]
export type Lab = { readonly l: number; readonly a: number; readonly b: number }
export interface ColorSample { readonly rgb: Rgb; readonly clipped: boolean }
export interface ObservedCenter { readonly color: Sticker; readonly sample: Rgb }
export interface FaceClassification {
  readonly centerOk: boolean
  readonly stickers: readonly (Sticker | null)[]
}
export const CANONICAL_RGB: Record<Sticker, Rgb>
export const SCAN_FACES: readonly { readonly face: Face; readonly center: Sticker }[]
export function toLab(rgb: Rgb): Lab
export function fromLab(lab: Lab): Rgb
export function classifyFace(
  samples: readonly ColorSample[],
  expected: Sticker,
  observed: readonly ObservedCenter[],
): FaceClassification
```

- [x] **Step 1: Write the failing test**

Create `src/core/cube/scan.test.ts`:

```ts
import type { Sticker } from './types'
import {
  CANONICAL_RGB,
  SCAN_FACES,
  classifyFace,
  fromLab,
  toLab,
  type ColorSample,
  type Lab,
  type Rgb,
} from './scan'

const solid = (rgb: Rgb, clipped = false): ColorSample => ({ rgb, clipped })
const shiftRgb = (rgb: Rgb): Rgb => [
  Math.min(255, Math.max(0, rgb[0] - 20)),
  Math.min(255, Math.max(0, rgb[1] - 10)),
  Math.min(255, Math.max(0, rgb[2] + 15)),
]
const mix = (p: Lab, q: Lab, t: number): Lab => ({
  l: p.l + (q.l - p.l) * t,
  a: p.a + (q.a - p.a) * t,
  b: p.b + (q.b - p.b) * t,
})

describe('classifyFace', () => {
  test('SCAN_FACES is yellow, green, orange, blue, red, white', () => {
    expect(SCAN_FACES.map((f) => f.face)).toEqual(['U', 'F', 'R', 'B', 'L', 'D'])
    expect(SCAN_FACES.map((f) => f.center)).toEqual(['Y', 'G', 'O', 'B', 'R', 'W'])
  })

  test('fromLab(toLab(red)) round-trips', () => {
    expect(fromLab(toLab(CANONICAL_RGB.R))).toEqual([196, 30, 58])
  })

  test('a uniformly shifted face resolves to the unshifted colors', () => {
    const pattern: Sticker[] = ['W', 'O', 'R', 'G', 'Y', 'B', 'W', 'G', 'O']
    const samples = pattern.map((color) => solid(shiftRgb(CANONICAL_RGB[color])))
    const result = classifyFace(samples, 'Y', [])
    expect(result.centerOk).toBe(true)
    expect(result.stickers).toEqual(['W', 'O', 'R', 'G', 'B', 'W', 'G', 'O'])
  })

  test('a blue center is rejected when yellow was requested', () => {
    const samples = Array.from({ length: 9 }, () => solid(CANONICAL_RGB.B))
    const result = classifyFace(samples, 'Y', [])
    expect(result.centerOk).toBe(false)
    expect(result.stickers).toEqual([null, null, null, null, null, null, null, null])
  })

  test('the Lab midpoint of red and orange stays empty', () => {
    const mid = fromLab(mix(toLab(CANONICAL_RGB.R), toLab(CANONICAL_RGB.O), 0.5))
    const pattern: Sticker[] = ['W', 'G', 'B', 'W', 'Y', 'G', 'B', 'W', 'G']
    const samples = pattern.map((color, i) => solid(i === 0 ? mid : CANONICAL_RGB[color]))
    const result = classifyFace(samples, 'Y', [])
    expect(result.centerOk).toBe(true)
    expect(result.stickers[0]).toBeNull()
    expect(result.stickers.slice(1)).toEqual(['G', 'B', 'W', 'G', 'B', 'W', 'G'])
  })

  test('a stored odd orange is orange, and canonical red stays red', () => {
    const odd = fromLab(mix(toLab(CANONICAL_RGB.O), toLab(CANONICAL_RGB.R), 0.7))
    const withOdd = (sample: Rgb) => {
      const pattern: Sticker[] = ['W', 'G', 'B', 'W', 'Y', 'G', 'B', 'W', 'G']
      return pattern.map((color, i) => solid(i === 0 ? sample : CANONICAL_RGB[color]))
    }
    expect(classifyFace(withOdd(odd), 'Y', []).stickers[0]).toBe('R')
    const stored = [{ color: 'O' as const, sample: odd }]
    expect(classifyFace(withOdd(odd), 'Y', stored).stickers[0]).toBe('O')
    expect(classifyFace(withOdd(CANONICAL_RGB.R), 'Y', stored).stickers[0]).toBe('R')
  })

  test('a clipped center is rejected and a clipped edge sticker is empty', () => {
    const pattern: Sticker[] = ['W', 'O', 'R', 'G', 'Y', 'B', 'W', 'G', 'O']
    const clippedCenter = pattern.map((color, i) => solid(CANONICAL_RGB[color], i === 4))
    expect(classifyFace(clippedCenter, 'Y', []).centerOk).toBe(false)
    const clippedEdge = pattern.map((color, i) => solid(CANONICAL_RGB[color], i === 0))
    const result = classifyFace(clippedEdge, 'Y', [])
    expect(result.centerOk).toBe(true)
    expect(result.stickers[0]).toBeNull()
    expect(result.stickers[1]).toBe('O')
  })

  test('a sample list that is not length 9 is rejected', () => {
    expect(classifyFace([], 'Y', []).centerOk).toBe(false)
  })
})
```

- [x] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/core/cube/scan.test.ts`

Expected: FAIL. The module `./scan` does not exist.

- [x] **Step 3: Write the implementation**

Create `src/core/cube/scan.ts`:

```ts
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
```

`srgbToLinear` decodes an sRGB channel to linear light. `linearToSrgb` encodes linear light back to sRGB. The tests call `toLab` and `fromLab` only.

- [x] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/core/cube/scan.test.ts`

Expected: PASS. 7 tests.

- [x] **Step 5: Commit**

```bash
git add src/core/cube/scan.ts src/core/cube/scan.test.ts
git commit -m "feat(core): classify a photographed face from center colors"
```

---

### Task 2: Write a face onto the net

**Files:**
- Modify: `src/core/cube/scan.ts`
- Test: `src/core/cube/scan.test.ts`

**Interfaces:**
- Consumes: `classifyFace`’s 8-sticker array, `Paint`, `paintSticker`, `emptyPaint` from `src/core/cube/paint.ts`. Face starts: U 0, R 9, F 18, D 27, L 36, B 45. Non-center offsets: `0, 1, 2, 3, 5, 6, 7, 8`.
- Produces:

```ts
export function applyFaceScan(paint: Paint, face: Face, stickers: readonly (Sticker | null)[]): Paint
```

- [x] **Step 1: Write the failing test**

Append to `src/core/cube/scan.test.ts`:

```ts
import { emptyPaint, paintSticker } from './paint'
import { applyFaceScan } from './scan'

describe('applyFaceScan', () => {
  test('writes only assigned stickers and leaves the center alone', () => {
    const painted = paintSticker(emptyPaint(), 0, 'G')
    const next = applyFaceScan(painted, 'U', ['R', null, 'O', null, null, null, null, null])
    expect(next[0]).toBe('R')
    expect(next[1]).toBeNull()
    expect(next[2]).toBe('O')
    expect(next[4]).toBe('Y')
    expect(painted[0]).toBe('G')
  })

  test('a sticker list that is not length 8 leaves the paint unchanged', () => {
    const paint = emptyPaint()
    expect(applyFaceScan(paint, 'F', ['R'])).toBe(paint)
  })
})
```

- [x] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/core/cube/scan.test.ts -t "applyFaceScan"`

Expected: FAIL. `applyFaceScan` is not exported.

- [x] **Step 3: Write the implementation**

Add to `src/core/cube/scan.ts`:

```ts
import { paintSticker, type Paint } from './paint'

const FACE_START: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 }

export function applyFaceScan(paint: Paint, face: Face, stickers: readonly (Sticker | null)[]): Paint {
  if (stickers.length !== 8) return paint
  return FACE_SAMPLE_INDEX.reduce((next, offset, i) => {
    const color = stickers[i]
    if (color === null) return next
    return paintSticker(next, FACE_START[face] + offset, color)
  }, paint)
}
```

Add `import { paintSticker, type Paint } from './paint'` beside the existing import. `FACE_SAMPLE_INDEX` is already in the file from Task 1.

- [x] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/core/cube/scan.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add src/core/cube/scan.ts src/core/cube/scan.test.ts
git commit -m "feat(core): write a scanned face onto the paint net"
```

---

### Task 3: Sample the guide from a frame

**Files:**
- Create: `src/ui/practice/sampleFrame.ts`
- Test: `src/ui/practice/sampleFrame.test.ts`

**Interfaces:**
- Consumes: `ColorSample` and `Rgb` from `src/core/cube/scan.ts`.
- Produces:

```ts
export interface PixelBuffer { readonly data: ArrayLike<number>; readonly width: number; readonly height: number }
export interface GuideRect { readonly x: number; readonly y: number; readonly size: number }
export function sampleFrame(buffer: PixelBuffer, elementW: number, elementH: number, guide: GuideRect): ColorSample[]
```

`sampleFrame` returns nine samples, row-major. With frame size `(Fw, Fh)` and element size `(Ew, Eh)`, `scale = max(Ew / Fw, Eh / Fh)`, `offset = ((Fw * scale - Ew) / 2, (Fh * scale - Eh) / 2)`, and a frame pixel is `((elementX + offsetX) / scale, (elementY + offsetY) / scale)`.

- [x] **Step 1: Write the failing test**

Create `src/ui/practice/sampleFrame.test.ts`:

```ts
import { sampleFrame, type PixelBuffer } from './sampleFrame'

function buffer(width: number, height: number, fill: (x: number, y: number) => [number, number, number]): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = fill(x, y)
      const i = (y * width + x) * 4
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
      data[i + 3] = 255
    }
  }
  return { data, width, height }
}

describe('sampleFrame', () => {
  test('nine solid cells return those colors and ignore a one-pixel rim', () => {
    const colors: [number, number, number][] = [
      [255, 255, 255], [255, 213, 0], [255, 88, 0],
      [196, 30, 58], [0, 155, 72], [0, 70, 173],
      [255, 255, 255], [0, 155, 72], [255, 88, 0],
    ]
    const frame = buffer(90, 90, (x, y) => {
      const col = Math.floor(x / 30)
      const row = Math.floor(y / 30)
      const localX = x % 30
      const localY = y % 30
      if (localX === 0 || localY === 0) return [0, 0, 0]
      return colors[row * 3 + col]
    })
    const samples = sampleFrame(frame, 90, 90, { x: 0, y: 0, size: 90 })
    expect(samples.map((s) => s.rgb)).toEqual(colors)
    expect(samples.every((s) => s.clipped === false)).toBe(true)
  })

  test('under object-fit cover, the center cell reads the center of a wide frame', () => {
    const frame = buffer(300, 100, (x, y) => (x >= 140 && x < 160 && y >= 40 && y < 60 ? [0, 155, 72] : [0, 70, 173]))
    const samples = sampleFrame(frame, 100, 100, { x: 10, y: 10, size: 80 })
    expect(samples[4].rgb).toEqual([0, 155, 72])
    expect(samples[0].rgb).toEqual([0, 70, 173])
  })

  test('a channel at 250 clips the patch and 249 does not', () => {
    const blown = buffer(30, 30, () => [250, 10, 10])
    const fine = buffer(30, 30, () => [249, 10, 10])
    const guide = { x: 0, y: 0, size: 30 }
    expect(sampleFrame(blown, 30, 30, guide)[4].clipped).toBe(true)
    expect(sampleFrame(fine, 30, 30, guide)[4].clipped).toBe(false)
  })
})
```

- [x] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/ui/practice/sampleFrame.test.ts`

Expected: FAIL. `./sampleFrame` does not exist.

- [x] **Step 3: Write the implementation**

Create `src/ui/practice/sampleFrame.ts`:

```ts
import type { ColorSample, Rgb } from '../../core/cube/scan'

export interface PixelBuffer {
  readonly data: ArrayLike<number>
  readonly width: number
  readonly height: number
}

export interface GuideRect {
  readonly x: number
  readonly y: number
  readonly size: number
}

function framePoint(elementX: number, elementY: number, elementW: number, elementH: number, frameW: number, frameH: number): { x: number; y: number } {
  const scale = Math.max(elementW / frameW, elementH / frameH)
  const offsetX = (frameW * scale - elementW) / 2
  const offsetY = (frameH * scale - elementH) / 2
  return { x: (elementX + offsetX) / scale, y: (elementY + offsetY) / scale }
}

export function sampleFrame(buffer: PixelBuffer, elementW: number, elementH: number, guide: GuideRect): ColorSample[] {
  const samples: ColorSample[] = []
  const cell = guide.size / 3
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const x0 = guide.x + col * cell
      const y0 = guide.y + row * cell
      const inset = cell * 0.25
      const topLeft = framePoint(x0 + inset, y0 + inset, elementW, elementH, buffer.width, buffer.height)
      const bottomRight = framePoint(x0 + cell - inset, y0 + cell - inset, elementW, elementH, buffer.width, buffer.height)
      const xStart = Math.max(0, Math.floor(Math.min(topLeft.x, bottomRight.x)))
      const xEnd = Math.min(buffer.width, Math.ceil(Math.max(topLeft.x, bottomRight.x)))
      const yStart = Math.max(0, Math.floor(Math.min(topLeft.y, bottomRight.y)))
      const yEnd = Math.min(buffer.height, Math.ceil(Math.max(topLeft.y, bottomRight.y)))
      let r = 0
      let g = 0
      let b = 0
      let count = 0
      let blown = 0
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const i = (y * buffer.width + x) * 4
          const pr = buffer.data[i]
          const pg = buffer.data[i + 1]
          const pb = buffer.data[i + 2]
          r += pr
          g += pg
          b += pb
          count += 1
          if (pr >= 250 || pg >= 250 || pb >= 250) blown += 1
        }
      }
      if (count === 0) {
        samples.push({ rgb: [0, 0, 0], clipped: true })
        continue
      }
      const rgb: Rgb = [Math.round(r / count), Math.round(g / count), Math.round(b / count)]
      samples.push({ rgb, clipped: blown / count > 0.5 })
    }
  }
  return samples
}
```

- [x] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/ui/practice/sampleFrame.test.ts`

Expected: PASS. 3 tests.

- [x] **Step 5: Commit**

```bash
git add src/ui/practice/sampleFrame.ts src/ui/practice/sampleFrame.test.ts
git commit -m "feat(ui): sample sticker colors from a camera frame"
```

---

### Task 4: Scan session

**Files:**
- Create: `src/ui/practice/scanSession.ts`
- Test: `src/ui/practice/scanSession.test.ts`

**Interfaces:**
- Consumes: `applyFaceScan`, `SCAN_FACES`, `FaceClassification`, `ObservedCenter`, `Rgb` from `src/core/cube/scan.ts`. `Paint` and `emptyPaint` from `src/core/cube/paint.ts`.
- Produces:

```ts
export interface PendingRead { readonly classification: FaceClassification; readonly centerSample: Rgb }
export interface ScanSession {
  readonly faceIndex: number
  readonly observed: readonly ObservedCenter[]
  readonly pending: PendingRead | null
}
export interface ScanStep { readonly session: ScanSession; readonly paint: Paint; readonly done: boolean }
export function initialSession(): ScanSession
export function canAccept(session: ScanSession): boolean
export function shutter(session: ScanSession, classification: FaceClassification, centerSample: Rgb): ScanSession
export function retake(session: ScanSession): ScanSession
export function accept(session: ScanSession, paint: Paint): ScanStep
export function skip(session: ScanSession, paint: Paint): ScanStep
export function back(session: ScanSession): ScanSession
export function closeSession(session: ScanSession): ScanSession
```

`canAccept` is true only when a still is waiting, `centerOk` is true, and at least one sticker is non-null. `closeSession` sets `faceIndex` to 0 and `pending` to null, and keeps `observed`.

- [x] **Step 1: Write the failing test**

Create `src/ui/practice/scanSession.test.ts`:

```ts
import { emptyPaint, paintSticker } from '../../core/cube/paint'
import type { FaceClassification } from '../../core/cube/scan'
import { accept, back, canAccept, closeSession, initialSession, retake, shutter, skip } from './scanSession'

const CANONICAL_YELLOW: readonly [number, number, number] = [255, 213, 0]
const stickers = (first: 'R' | null): FaceClassification => ({
  centerOk: true,
  stickers: [first, null, null, null, null, null, null, null],
})
const rejected: FaceClassification = { centerOk: false, stickers: [null, null, null, null, null, null, null, null] }

describe('scanSession', () => {
  test('a second shutter keeps the first still', () => {
    const once = shutter(initialSession(), stickers('R'), [1, 0, 0])
    const twice = shutter(once, stickers(null), [2, 0, 0])
    expect(twice.pending?.centerSample).toEqual([1, 0, 0])
  })

  test('retake clears the still', () => {
    const pending = shutter(initialSession(), stickers('R'), [1, 0, 0])
    expect(retake(pending).pending).toBeNull()
  })

  test('accept does nothing when the center failed or every sticker is empty', () => {
    const paint = emptyPaint()
    const failed = shutter(initialSession(), rejected, [0, 0, 255])
    expect(canAccept(failed)).toBe(false)
    expect(accept(failed, paint).paint).toBe(paint)
    const empty = shutter(initialSession(), stickers(null), CANONICAL_YELLOW)
    expect(accept(empty, paint).paint).toBe(paint)
  })

  test('accept writes the assigned stickers, stores the center, and advances', () => {
    const pending = shutter(initialSession(), stickers('R'), [9, 8, 7])
    const step = accept(pending, emptyPaint())
    expect(step.paint[0]).toBe('R')
    expect(step.paint[4]).toBe('Y')
    expect(step.session.observed).toEqual([{ color: 'Y', sample: [9, 8, 7] }])
    expect(step.session.faceIndex).toBe(1)
    expect(step.session.pending).toBeNull()
    expect(step.done).toBe(false)
  })

  test('skip leaves a hand-painted face unchanged and advances', () => {
    const paint = paintSticker(emptyPaint(), 0, 'G')
    const pending = shutter(initialSession(), stickers('R'), [1, 0, 0])
    const step = skip(pending, paint)
    expect(step.paint[0]).toBe('G')
    expect(step.session.faceIndex).toBe(1)
    expect(step.session.observed).toEqual([])
  })

  test('back from the second face returns without undoing paint, and back on yellow does nothing', () => {
    const moved = accept(shutter(initialSession(), stickers('R'), [1, 0, 0]), emptyPaint())
    const again = back(moved.session)
    expect(again.faceIndex).toBe(0)
    expect(again.pending).toBeNull()
    const waiting = shutter(initialSession(), stickers('R'), [1, 0, 0])
    expect(back(waiting)).toBe(waiting)
  })

  test('accept or skip on the last face sets done, and close resets the index', () => {
    const last = { ...initialSession(), faceIndex: 5, observed: [{ color: 'Y' as const, sample: [1, 2, 3] as const }] }
    const accepted = accept(shutter(last, stickers('R'), [4, 5, 6]), emptyPaint())
    expect(accepted.done).toBe(true)
    expect(accepted.session.observed.map((entry) => entry.color)).toEqual(['Y', 'W'])
    const closed = closeSession(accepted.session)
    expect(closed.faceIndex).toBe(0)
    expect(closed.pending).toBeNull()
    expect(closed.observed).toEqual(accepted.session.observed)
    const skipped = skip(last, emptyPaint())
    expect(skipped.done).toBe(true)
    expect(skipped.paint).toBe(emptyPaint())
  })
})
```

- [x] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/ui/practice/scanSession.test.ts`

Expected: FAIL. `./scanSession` does not exist.

- [x] **Step 3: Write the implementation**

Create `src/ui/practice/scanSession.ts`:

```ts
import type { Paint } from '../../core/cube/paint'
import { applyFaceScan, SCAN_FACES, type FaceClassification, type ObservedCenter, type Rgb } from '../../core/cube/scan'

export interface PendingRead {
  readonly classification: FaceClassification
  readonly centerSample: Rgb
}

export interface ScanSession {
  readonly faceIndex: number
  readonly observed: readonly ObservedCenter[]
  readonly pending: PendingRead | null
}

export interface ScanStep {
  readonly session: ScanSession
  readonly paint: Paint
  readonly done: boolean
}

const LAST = SCAN_FACES.length - 1

export function initialSession(): ScanSession {
  return { faceIndex: 0, observed: [], pending: null }
}

export function canAccept(session: ScanSession): boolean {
  const pending = session.pending
  if (!pending?.classification.centerOk) return false
  return pending.classification.stickers.some((sticker) => sticker !== null)
}

function remember(observed: readonly ObservedCenter[], next: ObservedCenter): ObservedCenter[] {
  return [...observed.filter((entry) => entry.color !== next.color), next]
}

export function shutter(session: ScanSession, classification: FaceClassification, centerSample: Rgb): ScanSession {
  if (session.pending) return session
  return { ...session, pending: { classification, centerSample } }
}

export function retake(session: ScanSession): ScanSession {
  if (!session.pending) return session
  return { ...session, pending: null }
}

export function accept(session: ScanSession, paint: Paint): ScanStep {
  if (!canAccept(session) || !session.pending) return { session, paint, done: false }
  const face = SCAN_FACES[session.faceIndex]
  const nextPaint = applyFaceScan(paint, face.face, session.pending.classification.stickers)
  const observed = remember(session.observed, { color: face.center, sample: session.pending.centerSample })
  const done = session.faceIndex === LAST
  return {
    paint: nextPaint,
    done,
    session: { faceIndex: done ? session.faceIndex : session.faceIndex + 1, observed, pending: null },
  }
}

export function skip(session: ScanSession, paint: Paint): ScanStep {
  const done = session.faceIndex === LAST
  return {
    paint,
    done,
    session: { ...session, faceIndex: done ? session.faceIndex : session.faceIndex + 1, pending: null },
  }
}

export function back(session: ScanSession): ScanSession {
  if (session.faceIndex === 0) return session
  return { ...session, faceIndex: session.faceIndex - 1, pending: null }
}

export function closeSession(session: ScanSession): ScanSession {
  return { ...session, faceIndex: 0, pending: null }
}
```

- [x] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/ui/practice/scanSession.test.ts`

Expected: PASS. 7 tests.

- [x] **Step 5: Commit**

```bash
git add src/ui/practice/scanSession.ts src/ui/practice/scanSession.test.ts
git commit -m "feat(ui): step through the six face scans"
```

---

### Task 5: English and Vietnamese copy

**Files:**
- Modify: `src/i18n/en.ts` (after `practice.painted.comingSoon`)
- Modify: `src/i18n/vi.ts` (after `practice.painted.comingSoon`)
- Test: `src/i18n/i18n.test.ts` (existing key-parity test)

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `MessageKey` values `practice.scan.permissionDenied`, `practice.scan.unavailable`, `practice.scan.progress`, `practice.scan.cue.U`, `practice.scan.cue.side`, `practice.scan.cue.D`, `practice.scan.shutter`, `practice.scan.retake`, `practice.scan.accept`, `practice.scan.skip`, `practice.scan.back`, `practice.scan.wrongFace`, `practice.scan.unreadable`, `practice.scan.cell`. `practice.scan.progress` takes `{n}` and `{face}`. `practice.scan.cell` takes `{color}`.

- [x] **Step 1: Add the English keys**

In `src/i18n/en.ts`, immediately after `'practice.painted.comingSoon'`:

```ts
  'practice.scan.permissionDenied': 'Camera permission is blocked. You can keep painting the net by hand.',
  'practice.scan.unavailable': 'This browser has no camera available. You can keep painting the net by hand.',
  'practice.scan.progress': 'Face {n} of 6, {face}',
  'practice.scan.cue.U': 'Point the green center toward the bottom of the frame.',
  'practice.scan.cue.side': 'Point the yellow center toward the top of the frame.',
  'practice.scan.cue.D': 'Point the green center toward the top of the frame.',
  'practice.scan.shutter': 'Take photo',
  'practice.scan.retake': 'Retake',
  'practice.scan.accept': 'Accept',
  'practice.scan.skip': 'Skip face',
  'practice.scan.back': 'Back',
  'practice.scan.wrongFace': 'That center does not match this face. Retake the photo.',
  'practice.scan.unreadable': 'Those stickers were too hard to read. Retake the photo.',
  'practice.scan.cell': '{color}',
```

- [x] **Step 2: Add the Vietnamese keys**

In `src/i18n/vi.ts`, immediately after `'practice.painted.comingSoon'`:

```ts
  'practice.scan.permissionDenied': 'Trình duyệt đang chặn camera. Bạn vẫn có thể tô sơ đồ phẳng bằng tay.',
  'practice.scan.unavailable': 'Trình duyệt này không có camera. Bạn vẫn có thể tô sơ đồ phẳng bằng tay.',
  'practice.scan.progress': 'Mặt {n}/6, {face}',
  'practice.scan.cue.U': 'Đưa viên tâm xanh lá về phía dưới khung hình.',
  'practice.scan.cue.side': 'Đưa viên tâm vàng về phía trên khung hình.',
  'practice.scan.cue.D': 'Đưa viên tâm xanh lá về phía trên khung hình.',
  'practice.scan.shutter': 'Chụp',
  'practice.scan.retake': 'Chụp lại',
  'practice.scan.accept': 'Dùng màu này',
  'practice.scan.skip': 'Bỏ qua mặt này',
  'practice.scan.back': 'Quay lại',
  'practice.scan.wrongFace': 'Viên tâm không đúng mặt này. Hãy chụp lại.',
  'practice.scan.unreadable': 'Các ô này khó đọc. Hãy chụp lại.',
  'practice.scan.cell': '{color}',
```

- [x] **Step 3: Run the dictionary test**

Run: `npx vitest run src/i18n/i18n.test.ts`

Expected: PASS. Every new key exists in both dictionaries with the same placeholders.

- [x] **Step 4: Commit**

```bash
git add src/i18n/en.ts src/i18n/vi.ts
git commit -m "feat(i18n): add camera scan copy in English and Vietnamese"
```

---

### Task 6: Camera screen on the Paint it tab

**Files:**
- Create: `src/ui/practice/FaceScan.tsx`
- Create: `src/ui/practice/FaceScan.test.tsx`
- Modify: `src/ui/practice/StickerPainter.tsx`
- Modify: `src/ui/practice/StickerPainter.test.tsx`
- Modify: `src/ui/theme.ts` (insert CSS after the `.ct-painter-counts` rule)

**Interfaces:**
- Consumes: `classifyFace`, `SCAN_FACES`, `ColorSample` from `scan.ts`. `sampleFrame` from `sampleFrame.ts`. `initialSession`, `shutter`, `retake`, `accept`, `skip`, `back`, `closeSession`, `canAccept`, `ScanSession` from `scanSession.ts`. The Task 5 keys. `STICKER_COLORS` from `src/ui/scene/cubeGeometry.ts`. Existing face and color keys `practice.painted.face.*`, `practice.painted.color.*`, `practice.painted.empty`.
- Produces: `FaceScan` and a `StickerPainter` whose camera control opens it. `grabSamples?: () => ColorSample[] | null` is the test seam; when it is omitted, `FaceScan` reads the video.

- [x] **Step 1: Replace the locked-camera test and add the scan tests**

In `src/ui/practice/StickerPainter.test.tsx`, replace the test named `the camera option is visible but locked` with:

```ts
  test('the camera control is enabled and has no coming-soon badge', () => {
    setup()
    expect(screen.getByRole('button', { name: /scan with camera/i })).toBeEnabled()
    expect(screen.queryByText('Coming soon')).not.toBeInTheDocument()
  })
```

Add this test to `src/ui/practice/StickerPainter.test.tsx`:

```ts
  test('a denied camera returns to the net with the permission message', async () => {
    const denied = Object.assign(new Error('denied'), { name: 'NotAllowedError' })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(denied) },
    })
    setup()
    fireEvent.click(screen.getByRole('button', { name: /scan with camera/i }))
    expect(await screen.findByText(/camera permission is blocked/i)).toBeInTheDocument()
    expect(screen.getByText(/48 stickers left to paint/i)).toBeInTheDocument()
  })
```

Create `src/ui/practice/FaceScan.test.tsx`:

```ts
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { emptyPaint, paintSticker, type Paint } from '../../core/cube/paint'
import { CANONICAL_RGB, type ColorSample } from '../../core/cube/scan'
import { FaceScan } from './FaceScan'
import { initialSession, type ScanSession } from './scanSession'

const sample = (color: keyof typeof CANONICAL_RGB, clipped = false): ColorSample => ({ rgb: CANONICAL_RGB[color], clipped })

describe('FaceScan', () => {
  test('accept writes a read sticker, keeps an unsure cell, and leaves the center fixed', () => {
    const onPaint = vi.fn()
    const paint = paintSticker(emptyPaint(), 1, 'G')
    const pattern: ColorSample[] = [
      sample('R'), sample('W', true), sample('O'),
      sample('G'), sample('Y'), sample('B'),
      sample('W'), sample('G'), sample('O'),
    ]
    function Harness() {
      const [session, setSession] = useState<ScanSession>(initialSession())
      return (
        <FaceScan
          paint={paint}
          session={session}
          onSession={setSession}
          onPaint={onPaint}
          onClose={() => undefined}
          onError={() => undefined}
          grabSamples={() => pattern}
        />
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Take photo' }))
    const accept = screen.getByRole('button', { name: 'Accept' })
    expect(accept).toBeEnabled()
    fireEvent.click(accept)
    const next = onPaint.mock.calls[0][0] as Paint
    expect(next[0]).toBe('R')
    expect(next[1]).toBe('G')
    expect(next[4]).toBe('Y')
  })
})
```

- [x] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/ui/practice/FaceScan.test.tsx src/ui/practice/StickerPainter.test.tsx`

Expected: FAIL. `FaceScan` does not exist, and the camera button is still disabled.

- [x] **Step 3: Write FaceScan, wire StickerPainter, and add CSS**

Create `src/ui/practice/FaceScan.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react'
import type { Paint } from '../../core/cube/paint'
import { classifyFace, SCAN_FACES, type ColorSample } from '../../core/cube/scan'
import type { Sticker } from '../../core/cube/types'
import { useT, type MessageKey } from '../../i18n'
import { STICKER_COLORS } from '../scene/cubeGeometry'
import { sampleFrame } from './sampleFrame'
import { accept, back, canAccept, retake, shutter, skip, type ScanSession } from './scanSession'

export const CameraError = { Denied: 'denied', Unavailable: 'unavailable' } as const
export type CameraErrorKind = (typeof CameraError)[keyof typeof CameraError]

const colorLabel = (id: Sticker): MessageKey => `practice.painted.color.${id}`
const faceLabel = (id: (typeof SCAN_FACES)[number]['face']): MessageKey => `practice.painted.face.${id}`

function errorKind(error: unknown): CameraErrorKind {
  if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'NotAllowedError') return CameraError.Denied
  return CameraError.Unavailable
}

function cueKey(face: (typeof SCAN_FACES)[number]['face']): MessageKey {
  if (face === 'U') return 'practice.scan.cue.U'
  if (face === 'D') return 'practice.scan.cue.D'
  return 'practice.scan.cue.side'
}

export function FaceScan({
  paint,
  session,
  onSession,
  onPaint,
  onClose,
  onError,
  grabSamples,
}: {
  paint: Paint
  session: ScanSession
  onSession(next: ScanSession): void
  onPaint(next: Paint): void
  onClose(): void
  onError(kind: CameraErrorKind): void
  grabSamples?: () => ColorSample[] | null
}) {
  const t = useT()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(grabSamples !== undefined)
  const face = SCAN_FACES[session.faceIndex]
  const pending = session.pending

  useEffect(() => {
    if (grabSamples) return
    const media = navigator.mediaDevices?.getUserMedia
    if (!media) {
      onError(CameraError.Unavailable)
      return
    }
    let stream: MediaStream | undefined
    let cancelled = false
    media
      .call(navigator.mediaDevices, { video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((next) => {
        if (cancelled) {
          next.getTracks().forEach((track) => track.stop())
          return
        }
        stream = next
        if (videoRef.current) videoRef.current.srcObject = next
      })
      .catch((error: unknown) => {
        if (!cancelled) onError(errorKind(error))
      })
    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [grabSamples, onError])

  const markReady = () => {
    if (videoRef.current && videoRef.current.videoWidth > 0) setReady(true)
  }

  const readFrame = (): ColorSample[] | null => {
    if (grabSamples) return grabSamples()
    const video = videoRef.current
    if (!video || video.videoWidth === 0) return null
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(video, 0, 0)
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const rect = video.getBoundingClientRect()
    const side = Math.min(rect.width, rect.height) * 0.8
    return sampleFrame(
      { data: image.data, width: image.width, height: image.height },
      rect.width,
      rect.height,
      { x: (rect.width - side) / 2, y: (rect.height - side) / 2, size: side },
    )
  }

  const takePhoto = () => {
    if (session.pending) return
    const samples = readFrame()
    if (!samples) return
    onSession(shutter(session, classifyFace(samples, face.center, session.observed), samples[4].rgb))
  }

  const acceptPhoto = () => {
    const step = accept(session, paint)
    if (step.paint !== paint) onPaint(step.paint)
    onSession(step.session)
    if (step.done) onClose()
  }

  const skipFace = () => {
    const step = skip(session, paint)
    onSession(step.session)
    if (step.done) onClose()
  }

  return (
    <div className="ct-scan">
      <p>{t('practice.scan.progress', { n: session.faceIndex + 1, face: t(faceLabel(face.face)) })}</p>
      <div className="ct-scan-dots" aria-hidden="true">
        {SCAN_FACES.map((entry, index) => (
          <span key={entry.face} className={index === session.faceIndex ? 'ct-scan-dot ct-scan-dot-on' : 'ct-scan-dot'} />
        ))}
      </div>
      <p>{t(cueKey(face.face))}</p>
      {grabSamples ? null : (
        <div className="ct-scan-stage">
          <video ref={videoRef} muted autoPlay playsInline aria-hidden="true" onLoadedData={markReady} />
          <div className="ct-scan-guide" />
        </div>
      )}
      {pending ? (
        <>
          <div className="ct-scan-grid">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((cell) => {
              const color = cell === 4 ? face.center : pending.classification.stickers[cell < 4 ? cell : cell - 1]
              const name = t('practice.scan.cell', { color: color ? t(colorLabel(color)) : t('practice.painted.empty') })
              return (
                <div
                  key={cell}
                  role="img"
                  aria-label={name}
                  className={color ? 'ct-scan-cell' : 'ct-scan-cell ct-net-cell-empty'}
                  style={color ? { background: STICKER_COLORS[color] } : undefined}
                />
              )
            })}
          </div>
          {!pending.classification.centerOk ? <p role="status">{t('practice.scan.wrongFace')}</p> : null}
          {pending.classification.centerOk && pending.classification.stickers.every((sticker) => sticker === null) ? (
            <p role="status">{t('practice.scan.unreadable')}</p>
          ) : null}
        </>
      ) : null}
      <div className="ct-actions">
        <button type="button" className="ct-btn" onClick={takePhoto} disabled={!ready || pending !== null}>
          {t('practice.scan.shutter')}
        </button>
        <button type="button" className="ct-btn ct-btn-secondary" onClick={() => onSession(retake(session))} disabled={!pending}>
          {t('practice.scan.retake')}
        </button>
        <button type="button" className="ct-btn" onClick={acceptPhoto} disabled={!canAccept(session)}>
          {t('practice.scan.accept')}
        </button>
        <button type="button" className="ct-btn ct-btn-secondary" onClick={skipFace}>
          {t('practice.scan.skip')}
        </button>
        <button type="button" className="ct-btn ct-btn-secondary" onClick={() => onSession(back(session))} disabled={session.faceIndex === 0}>
          {t('practice.scan.back')}
        </button>
      </div>
    </div>
  )
}
```

In `StickerPainter.tsx`:

- Add imports: `useCallback` from React; `closeSession`, `initialSession`, type `ScanSession` from `./scanSession`; `FaceScan`, `CameraError`, type `CameraErrorKind` from `./FaceScan`.
- Remove `useId` and `soonId`.
- Add state:

```tsx
  const [view, setView] = useState<'net' | 'scan'>('net')
  const [session, setSession] = useState<ScanSession>(initialSession())
  const [cameraError, setCameraError] = useState<CameraErrorKind | null>(null)
  const failCamera = useCallback((kind: CameraErrorKind) => {
    setCameraError(kind)
    setView('net')
    setSession((current) => closeSession(current))
  }, [])
```

- Replace the tab block with two buttons. The Paint it button calls `setView('net')` and `setSession((current) => closeSession(current))`. The camera button calls `setCameraError(null)` and `setView('scan')`. The active one gets `ct-painter-tab ct-painter-tab-active` and `aria-pressed`. The other gets `ct-btn ct-btn-secondary`.
- When `cameraError` is set, render `<p role="status" className="ct-field-error">{t(cameraError === CameraError.Denied ? 'practice.scan.permissionDenied' : 'practice.scan.unavailable')}</p>` above the net.
- When `view === 'scan'`, render `FaceScan` with `paint`, `session`, `onSession={setSession}`, `onPaint={onChange}`, `onClose={() => { setView('net'); setSession((current) => closeSession(current)) }}`, and `onError={failCamera}`. Do not render the palette, net, counts, or Clear in that view.
- The Clear button also calls `setSession(initialSession())`.

In `src/ui/theme.ts`, after the `.ct-painter-counts` rule, add:

```css
.ct-scan { display: flex; flex-direction: column; gap: var(--ct-space-md); }
.ct-scan-stage { position: relative; width: 100%; max-width: 24rem; aspect-ratio: 1; margin: 0 auto; background: #111; overflow: hidden; }
.ct-scan-stage video { width: 100%; height: 100%; object-fit: cover; }
.ct-scan-guide { position: absolute; inset: 10%; border: 2px solid #fff; pointer-events: none; }
.ct-scan-grid { display: grid; grid-template-columns: repeat(3, 2.5rem); gap: 4px; }
.ct-scan-cell { width: 2.5rem; height: 2.5rem; border: 1px solid var(--ct-border); border-radius: 3px; }
.ct-scan-dots { display: flex; gap: var(--ct-space-xs); }
.ct-scan-dot { width: 0.6rem; height: 0.6rem; border-radius: 50%; background: var(--ct-border); }
.ct-scan-dot-on { background: var(--ct-accent); }
```

- [x] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/ui/practice/FaceScan.test.tsx src/ui/practice/StickerPainter.test.tsx`

Expected: PASS. The permission test finds the blocked-camera message. Accept reports red at index 0, green still at index 1, yellow at index 4. The camera button is enabled.

- [x] **Step 5: Commit**

```bash
git add src/ui/practice/FaceScan.tsx src/ui/practice/FaceScan.test.tsx src/ui/practice/StickerPainter.tsx src/ui/practice/StickerPainter.test.tsx src/ui/theme.ts
git commit -m "feat(practice): scan a cube face into the paint net"
```

---

### Task 7: Browser test and roadmap line

**Files:**
- Modify: `e2e/painter.spec.ts`
- Modify: `README.md` (the Camera Input bullet only)

**Interfaces:**
- Consumes: the enabled **Scan with camera** button, **Take photo**, and **Accept** from Task 6. Net cells keep the accessible name `{face}, row {row}, column {col}: {color}`.
- Produces: a Playwright test that needs no physical camera, and a roadmap line that no longer says the control is coming soon.

- [x] **Step 1: Replace the coming-soon e2e and add the yellow-face scan**

In `e2e/painter.spec.ts`, delete `Paint it: camera scanning is locked as coming soon`. Add:

```ts
test('Paint it: a scanned yellow face fills the top stickers', async ({ page }) => {
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 90
    canvas.height = 90
    const ctx = canvas.getContext('2d')
    const draw = () => {
      if (!ctx) return
      ctx.fillStyle = 'rgb(255, 213, 0)'
      ctx.fillRect(0, 0, 90, 90)
      requestAnimationFrame(draw)
    }
    draw()
    const stream = canvas.captureStream(10)
    navigator.mediaDevices.getUserMedia = async () => stream
  })
  await openPainter(page)
  await page.getByRole('button', { name: 'Scan with camera' }).click()
  await expect(page.getByRole('button', { name: 'Take photo' })).toBeEnabled()
  await page.getByRole('button', { name: 'Take photo' }).click()
  await page.getByRole('button', { name: 'Accept' }).click()
  await expect(page.getByRole('button', { name: 'Top, row 1, column 1: Yellow' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Top, row 2, column 2: Yellow' })).toBeDisabled()
})
```

`openPainter` already calls `addInitScript` for progress and then `goto`. Call the camera `addInitScript` before `openPainter`, as written. Playwright runs every init script added before navigation.

- [x] **Step 2: Run the painter e2e**

Run: `npx playwright test e2e/painter.spec.ts`

Expected: PASS, including the new scan test. The old “Coming soon” assertion is gone.

- [x] **Step 3: Update the roadmap bullet**

In `README.md`, replace the Camera Input bullet with:

```md
- **Camera Input:** Paint it can scan six faces with the camera into the same net. Design: [Camera Scan](docs/superpowers/specs/2026-12-12-camera-scan-design.md).
```

- [x] **Step 4: Commit**

```bash
git add e2e/painter.spec.ts README.md
git commit -m "test(practice): scan a generated face into the paint net"
```
