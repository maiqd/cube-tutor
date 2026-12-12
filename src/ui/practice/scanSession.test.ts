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
    const empty = emptyPaint()
    const skipped = skip(last, empty)
    expect(skipped.done).toBe(true)
    expect(skipped.paint).toBe(empty)
  })
})