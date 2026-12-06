import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { localeStore } from '../../i18n/locale'
import { tourStore } from '../state/tourStore'
import { ReplayTourButton } from './ReplayTourButton'
import { TourHost } from './TourHost'

let go: (to: string) => void = () => {}
function Nav() {
  const navigate = useNavigate()
  go = (to) => navigate(to)
  return null
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Nav />
      <Routes>
        <Route path="*" element={<TourHost />} />
      </Routes>
    </MemoryRouter>,
  )
}

const unseen = () => tourStore.setState({ seen: { home: false, practice: false }, active: null, stepIndex: 0 })

describe('TourHost', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('starts the Home tour 400ms after Home renders when unseen', () => {
    unseen()
    renderAt('/')
    expect(screen.queryByRole('dialog')).toBeNull()
    act(() => void vi.advanceTimersByTime(400))
    expect(screen.getByRole('dialog', { name: 'Welcome to Cube Tutor' })).toBeInTheDocument()
  })

  it('never starts a tour that was already seen', () => {
    renderAt('/')
    act(() => void vi.advanceTimersByTime(2000))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('deep link to /practice on first visit starts only the practice tour; home stays unseen', () => {
    unseen()
    renderAt('/practice')
    act(() => void vi.advanceTimersByTime(400))
    expect(screen.getByRole('dialog', { name: 'Look around the cube' })).toBeInTheDocument()
    expect(tourStore.getState().active).toBe('practice')
    fireEvent.click(screen.getByRole('button', { name: 'Skip tour' }))
    expect(tourStore.getState().seen).toEqual({ home: false, practice: true })
  })

  it('does not start while the language chooser is showing (locale null)', () => {
    unseen()
    localeStore.setState({ locale: null })
    renderAt('/')
    act(() => void vi.advanceTimersByTime(2000))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('has no tour on other routes', () => {
    unseen()
    renderAt('/library')
    act(() => void vi.advanceTimersByTime(2000))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('navigating away mid-tour closes it and marks it seen', () => {
    unseen()
    renderAt('/')
    act(() => void vi.advanceTimersByTime(400))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    act(() => go('/library'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(tourStore.getState().seen.home).toBe(true)
  })

  it('the Replay button starts the tour even when it was seen', () => {
    render(<ReplayTourButton tour="practice" />)
    fireEvent.click(screen.getByRole('button', { name: 'Take the tour again' }))
    expect(tourStore.getState().active).toBe('practice')
    expect(tourStore.getState().seen.practice).toBe(true)
  })
})
