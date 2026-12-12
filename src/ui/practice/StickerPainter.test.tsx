import { fireEvent, render, screen } from '@testing-library/react'
import { SOLVED_3x3 } from '../../core/cube/cube3'
import { emptyPaint, paintFromState, unpainted, type Paint } from '../../core/cube/paint'
import { StickerPainter } from './StickerPainter'

function setup(paint: Paint = emptyPaint()) {
  const onChange = vi.fn()
  render(<StickerPainter paint={paint} onChange={onChange} />)
  return onChange
}
const cell = (name: RegExp) => screen.getByRole('button', { name })

describe('StickerPainter', () => {
  test('painting a non-center sticker reports the new paint', () => {
    const onChange = setup()
    fireEvent.click(screen.getByRole('radio', { name: /red/i }))
    fireEvent.click(cell(/Top, row 1, column 1/))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect((onChange.mock.calls[0][0] as Paint)[0]).toBe('R')
  })

  test('centers cannot be painted', () => {
    const onChange = setup()
    fireEvent.click(screen.getByRole('radio', { name: /red/i }))
    const center = cell(/Front, row 2, column 2/)
    expect(center).toBeDisabled()
    fireEvent.click(center)
    expect(onChange).not.toHaveBeenCalled()
  })

  test('shows per-color counters and the number of stickers left', () => {
    setup()
    expect(screen.getByText('Orange 1/9')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('48 stickers left to paint.')
  })

  test('a complete valid net says it is ready', () => {
    setup(paintFromState(SOLVED_3x3))
    expect(screen.getByRole('status')).toHaveTextContent(/ready to solve/i)
  })

  test('a complete but impossible net shows the validator message', () => {
    const s = SOLVED_3x3.split('')
    ;[s[9], s[19]] = [s[19], s[9]] // a corner sticker and an edge sticker swapped
    setup(paintFromState(s.join('')))
    expect(screen.getByRole('status')).toHaveTextContent(/real cube|can't be solved/i)
    expect(screen.getByRole('status')).not.toHaveTextContent(/ready to solve/i)
  })

  test('the camera control is enabled and has no coming-soon badge', () => {
    setup()
    expect(screen.getByRole('button', { name: /scan with camera/i })).toBeEnabled()
    expect(screen.queryByText('Coming soon')).not.toBeInTheDocument()
  })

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

  test('the palette is a roving-tabindex radio group with arrow-key navigation', () => {
    setup()
    const radios = screen.getAllByRole('radio')
    expect(radios.filter((r) => r.tabIndex === 0)).toHaveLength(1)
    const white = screen.getByRole('radio', { name: /white/i })
    expect(white).toBeChecked()
    fireEvent.keyDown(white, { key: 'ArrowRight' })
    const yellow = screen.getByRole('radio', { name: /yellow/i })
    expect(yellow).toBeChecked()
    expect(yellow.tabIndex).toBe(0)
    expect(white.tabIndex).toBe(-1)
    fireEvent.keyDown(yellow, { key: 'ArrowLeft' })
    fireEvent.keyDown(white, { key: 'ArrowLeft' })
    expect(screen.getByRole('radio', { name: /blue/i })).toBeChecked() // wraps around
  })

  test('Clear resets to centers only', () => {
    const onChange = setup(paintFromState(SOLVED_3x3))
    fireEvent.click(screen.getByRole('button', { name: /clear all/i }))
    expect(unpainted(onChange.mock.calls[0][0] as Paint)).toBe(48)
  })
})
