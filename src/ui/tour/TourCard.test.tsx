import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tourStore } from '../state/tourStore'
import { TourCard } from './TourCard'

function begin(id: 'home' | 'practice') {
  act(() => {
    tourStore.setState({ seen: { home: false, practice: false } })
    tourStore.getState().start(id)
  })
}

function mockReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
}

describe('TourCard', () => {
  const original = window.matchMedia
  beforeEach(() => mockReducedMotion(false))
  afterEach(() => {
    window.matchMedia = original
    document.body.innerHTML = ''
  })

  it('renders nothing when no tour is active', () => {
    render(<TourCard />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows step title, body and progress', () => {
    render(<TourCard />)
    begin('practice')
    expect(screen.getByRole('dialog', { name: 'Look around the cube' })).toBeInTheDocument()
    expect(screen.getByText(/empty space around the cube/)).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument()
  })

  it('Next advances, Back returns, and Back is hidden on the first step', () => {
    render(<TourCard />)
    begin('practice')
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('dialog', { name: 'Turn a layer' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('dialog', { name: 'Look around the cube' })).toBeInTheDocument()
  })

  it('the last step reads "Got it" and closes and marks seen', () => {
    render(<TourCard />)
    begin('home')
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(tourStore.getState().seen.home).toBe(true)
  })

  it('Esc closes and marks seen', () => {
    render(<TourCard />)
    begin('practice')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(tourStore.getState().seen.practice).toBe(true)
  })

  it('Skip closes and marks seen', () => {
    render(<TourCard />)
    begin('practice')
    fireEvent.click(screen.getByRole('button', { name: 'Skip tour' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(tourStore.getState().seen.practice).toBe(true)
  })

  it('Tab from the last button wraps to the first (focus trap)', () => {
    render(<TourCard />)
    begin('practice')
    const buttons = screen.getAllByRole('button')
    const last = buttons[buttons.length - 1]
    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(buttons[0])
    fireEvent.keyDown(buttons[0], { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
  })

  it('moves focus to the dialog on open and restores it on close', () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    render(<TourCard />)
    begin('practice')
    expect(screen.getByRole('dialog')).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(outside).toHaveFocus()
  })

  it('still renders and advances when the target is not in the DOM', () => {
    render(<TourCard />)
    begin('home')
    expect(document.querySelector('[data-tour="hero"]')).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Welcome to Cube Tutor' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('dialog', { name: 'Path: learn in order' })).toBeInTheDocument()
  })

  it('shows the keyboard illustration with its alt text on the keys step', () => {
    render(<TourCard />)
    begin('practice')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('img', { name: /Keyboard keys R/ })).toBeInTheDocument()
  })

  it('animates the illustration normally and not under reduced motion', () => {
    const { unmount } = render(<TourCard />)
    begin('practice')
    expect(screen.getByRole('img').getAttribute('class')).toContain('ct-tour-anim')
    unmount()
    mockReducedMotion(true)
    render(<TourCard />)
    begin('practice')
    expect(screen.getByRole('img').getAttribute('class') ?? '').not.toContain('ct-tour-anim')
  })

  it('highlights a visible target and omits the cut-out otherwise', () => {
    const target = document.createElement('div')
    target.setAttribute('data-tour', 'hero')
    target.getBoundingClientRect = () => ({ x: 10, y: 10, left: 10, top: 10, width: 100, height: 50, right: 110, bottom: 60, toJSON: () => ({}) })
    document.body.append(target)
    vi.stubGlobal('innerWidth', 1200)
    render(<TourCard />)
    begin('home')
    expect(document.querySelector('.ct-tour-spot')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(document.querySelector('.ct-tour-spot')).toBeNull()
    vi.unstubAllGlobals()
  })
})

describe('TourCard placement', () => {
  const rect = (top: number, height: number, width: number) => ({ x: 0, y: top, left: 0, top, width, height, right: width, bottom: top + height, toJSON: () => ({}) })
  let spy: ReturnType<typeof vi.spyOn>
  afterEach(() => {
    spy?.mockRestore()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  function setup(vw: number, vh: number, targetTop: number, targetH: number) {
    const target = document.createElement('div')
    target.setAttribute('data-tour', 'cube')
    target.getBoundingClientRect = () => rect(targetTop, targetH, vw - 36) as DOMRect
    document.body.append(target)
    const real = HTMLElement.prototype.getBoundingClientRect
    spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.getAttribute('role') === 'dialog') return rect(0, 434, 340) as DOMRect
      if (this.classList?.contains('ct-tour-ill')) return rect(0, 173, 308) as DOMRect
      return real.call(this)
    })
    vi.stubGlobal('innerWidth', vw)
    vi.stubGlobal('innerHeight', vh)
    render(<TourCard />)
    begin('practice')
    return screen.getByRole('dialog')
  }

  it('wide viewport: parks the full card at the side, clear of the centred cube', () => {
    const d = setup(1280, 1150, 440, 380)
    expect(d.style.right).toBe('24px')
    expect(d.className).not.toContain('compact')
  })

  it('never leaves the card hanging below the viewport (uses the measured height)', () => {
    const d = setup(1280, 1000, 600, 50)
    // below would put top at 668 and the 434px card past 1000: it must not be anchored there.
    expect(d.style.top === '' || Number.parseFloat(d.style.top) + 434 <= 1000).toBe(true)
  })

  it('medium width: goes compact (no illustration) instead of covering the cube', () => {
    const d = setup(820, 900, 260, 380)
    expect(d.className).toContain('ct-tour-card-compact')
  })
})
