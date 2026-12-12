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
      [240, 240, 240], [249, 213, 0], [249, 88, 0],
      [196, 30, 58], [0, 155, 72], [0, 70, 173],
      [240, 240, 240], [0, 155, 72], [249, 88, 0],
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