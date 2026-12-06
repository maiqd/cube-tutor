import { act, fireEvent, render, screen } from '@testing-library/react'
import { HINT_KEY_MS, HINT_MS, MiddleLayerHint, useTransientHint } from './MiddleLayerHint'
import { isSliceKey } from './inputMap'
import { localeStore } from '../../i18n/locale'

function Harness() {
  const h = useTransientHint()
  return (
    <>
      <button onClick={() => h.show()}>trigger</button>
      <button onClick={() => h.show(HINT_KEY_MS)}>trigger-key</button>
      <MiddleLayerHint visible={h.visible} onDismiss={h.dismiss} onPause={h.pause} onResume={h.resume} />
    </>
  )
}

const region = () => screen.getByRole('status', { name: 'Hint' })
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('MiddleLayerHint', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('polite status region is always mounted; the text appears and auto-dismisses inside it', () => {
    render(<Harness />)
    expect(region()).toHaveAttribute('aria-live', 'polite')
    expect(region()).toBeEmptyDOMElement()
    fireEvent.click(screen.getByText('trigger'))
    expect(region()).toHaveTextContent(/middle layer can't be turned/i)
    advance(HINT_MS + 10)
    expect(region()).toBeEmptyDOMElement()
    expect(region()).toBeInTheDocument()
  })

  test('can be dismissed by hand', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('trigger'))
    fireEvent.click(screen.getByRole('button', { name: /dismiss hint/i }))
    expect(region()).toBeEmptyDOMElement()
  })

  test('a key-triggered hint stays longer', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('trigger-key'))
    advance(HINT_MS + 10)
    expect(region()).toHaveTextContent(/middle layer/i)
    advance(HINT_KEY_MS - HINT_MS)
    expect(region()).toBeEmptyDOMElement()
  })

  test('focus pauses the countdown and blur resumes it in full', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('trigger'))
    const close = screen.getByRole('button', { name: /dismiss hint/i })
    fireEvent.focus(close)
    advance(HINT_MS * 5)
    expect(region()).toHaveTextContent(/middle layer/i)
    fireEvent.blur(close)
    advance(HINT_MS - 100)
    expect(region()).toHaveTextContent(/middle layer/i)
    advance(200)
    expect(region()).toBeEmptyDOMElement()
  })

  test('hover pauses the countdown and leaving resumes it', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('trigger'))
    const box = region().firstElementChild as HTMLElement
    fireEvent.mouseEnter(box)
    advance(HINT_MS * 3)
    expect(region()).toHaveTextContent(/middle layer/i)
    fireEvent.mouseLeave(box)
    advance(HINT_MS + 10)
    expect(region()).toBeEmptyDOMElement()
  })
})

describe('MiddleLayerHint in Vietnamese', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localeStore.getState().setLocale('vi')
  })
  afterEach(() => vi.useRealTimers())

  test('the hint text and buttons are Vietnamese and the live region stays mounted', () => {
    render(<Harness />)
    const live = screen.getByRole('status', { name: 'Gợi ý' })
    expect(live).toHaveAttribute('aria-live', 'polite')
    expect(live).toBeEmptyDOMElement()
    fireEvent.click(screen.getByText('trigger'))
    expect(live).toHaveTextContent('Không xoay trực tiếp tầng giữa ở đây')
    expect(screen.getByRole('button', { name: 'Đóng gợi ý' })).toHaveTextContent('Đã hiểu')
    advance(HINT_MS + 10)
    expect(live).toBeEmptyDOMElement()
    expect(live).toBeInTheDocument()
  })
})

test('isSliceKey: M/E/S in either case only', () => {
  for (const k of ['m', 'M', 'e', 'E', 's', 'S']) expect(isSliceKey(k)).toBe(true)
  for (const k of ['r', 'U', 'ms', "'", '2', 'x']) expect(isSliceKey(k)).toBe(false)
})
