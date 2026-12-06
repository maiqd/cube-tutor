import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './Layout'
import { progressStore } from './state/progressStore'
import { themeStore } from './state/themeStore'

function renderLayout() {
  return render(
    <MemoryRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<h1>Hi</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  themeStore.getState().setTheme('toybox')
  progressStore.getState().reset()
})

test('theme toggle shows the current theme in text and switches it', () => {
  renderLayout()
  const btn = screen.getByRole('button', { name: 'Switch theme (currently Toy Box)' })
  fireEvent.click(btn)
  expect(themeStore.getState().theme).toBe('night')
  expect(screen.getByRole('button', { name: 'Switch theme (currently Night Session)' })).toBeInTheDocument()
})

test('sound toggle is a labelled pressed-state button wired to the store', () => {
  renderLayout()
  const btn = screen.getByRole('button', { name: 'Sound' })
  expect(btn).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(btn)
  expect(progressStore.getState().soundOn).toBe(true)
  expect(btn).toHaveAttribute('aria-pressed', 'true')
})
