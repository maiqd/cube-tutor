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
