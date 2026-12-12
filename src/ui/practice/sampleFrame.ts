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
          if (
            (pr >= 250 && pr < 255) ||
            (pg >= 250 && pg < 255) ||
            (pb >= 250 && pb < 255)
          )
            blown += 1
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