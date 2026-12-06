import { act, fireEvent, render, screen } from '@testing-library/react'
import { HINT_MS, MiddleLayerHint, useTransientHint } from './MiddleLayerHint'
import { isSliceKey } from './inputMap'

function Harness() {
  const h = useTransientHint()
  return (
    <>
      <button onClick={h.show}>trigger</button>
      <MiddleLayerHint visible={h.visible} onDismiss={h.dismiss} />
    </>
  )
}

describe('MiddleLayerHint', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('appears in a polite status region, then auto-dismisses', () => {
    render(<Harness />)
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.click(screen.getByText('trigger'))
    expect(screen.getByRole('status')).toHaveTextContent(/middle layer can't be turned/i)
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    act(() => void vi.advanceTimersByTime(HINT_MS + 10))
    expect(screen.queryByRole('status')).toBeNull()
  })

  test('can be dismissed by hand', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('trigger'))
    fireEvent.click(screen.getByRole('button', { name: /dismiss hint/i }))
    expect(screen.queryByRole('status')).toBeNull()
  })
})

test('isSliceKey: M/E/S in either case only', () => {
  for (const k of ['m', 'M', 'e', 'E', 's', 'S']) expect(isSliceKey(k)).toBe(true)
  for (const k of ['r', 'U', 'ms', "'", '2', 'x']) expect(isSliceKey(k)).toBe(false)
})
