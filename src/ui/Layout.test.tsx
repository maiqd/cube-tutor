import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './Layout'
import { progressStore } from './state/progressStore'
import { themeStore } from './state/themeStore'
import { updatePromptStore } from './state/updatePromptStore'
import { localeStore } from '../i18n/locale'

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
  localeStore.getState().setLocale('en')
  themeStore.getState().setTheme('toybox')
  progressStore.getState().reset()
})

test('the brand is a link to the home route', () => {
  renderLayout()
  expect(screen.getByRole('link', { name: 'Cube Tutor' })).toHaveAttribute('href', '/')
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

test('in Vietnamese the nav, skip link and tool buttons are translated', () => {
  localeStore.getState().setLocale('vi')
  renderLayout()
  expect(screen.getByRole('link', { name: 'Chuyển đến nội dung chính' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Trang chủ' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Lộ trình' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Luyện tập' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Thư viện' })).toBeInTheDocument()
  expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Toy Box/ })).toHaveAccessibleName(/Đổi giao diện/)
  expect(screen.getByRole('button', { name: 'Âm thanh' })).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(screen.getByRole('button', { name: /Toy Box/ }))
  expect(screen.getByRole('button', { name: /Night Session/ })).toBeInTheDocument()
})

test('a dismissed update stays dismissed after a route change', () => {
  updatePromptStore.getState().show(async () => {})
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<h1>Hi</h1>} />
          <Route path="/practice" element={<h1>Practice</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Later' }))
  fireEvent.click(screen.getByRole('link', { name: 'Practice' }))
  expect(screen.queryByRole('region', { name: 'A new version is ready.' })).not.toBeInTheDocument()
})
