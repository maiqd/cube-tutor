import { fireEvent, render, screen } from '@testing-library/react'
import App from '../App'
import { LanguageSwitch } from './LanguageSwitch'
import { LOCALE_KEY, localeStore } from '../i18n/locale'
import { LanguageChooser } from './LanguageChooser'

vi.mock('./scene/CubeScene', () => ({ CubeScene: () => <div data-testid="cube-scene" /> }))

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

function stubLanguage(language: string) {
  vi.stubGlobal('navigator', { ...window.navigator, language })
}

test('chooser is a labelled modal dialog with both language buttons', () => {
  localeStore.setState({ locale: null })
  render(<LanguageChooser />)
  const dialog = screen.getByRole('dialog', { name: 'Choose your language / Chọn ngôn ngữ' })
  expect(dialog).toHaveAttribute('aria-modal', 'true')
  expect(screen.getByRole('button', { name: 'English' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Tiếng Việt' })).toBeInTheDocument()
})

test('the browser-language match is focused and highlighted; choosing persists', () => {
  stubLanguage('vi-VN')
  localeStore.setState({ locale: null })
  render(<LanguageChooser />)
  const vi_ = screen.getByRole('button', { name: 'Tiếng Việt' })
  expect(vi_).toHaveFocus()
  expect(vi_).toHaveAttribute('data-suggested', 'true')
  expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('data-suggested', 'false')
  fireEvent.click(vi_)
  expect(localeStore.getState().locale).toBe('vi')
  expect(window.localStorage.getItem(LOCALE_KEY)).toBe('vi')
})

test('a non-Vietnamese browser suggests English', () => {
  stubLanguage('fr-FR')
  localeStore.setState({ locale: null })
  render(<LanguageChooser />)
  expect(screen.getByRole('button', { name: 'English' })).toHaveFocus()
})

test('App shows the chooser instead of the nav until a language is chosen', () => {
  localeStore.setState({ locale: null })
  render(<App />)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'English' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('navigation')).toBeInTheDocument()
})

test('header switch shows the other language and flips the locale', () => {
  render(<LanguageSwitch />)
  fireEvent.click(screen.getByRole('button', { name: 'Switch language to Tiếng Việt (VI)' }))
  expect(localeStore.getState().locale).toBe('vi')
  const back = screen.getByRole('button', { name: 'Chuyển ngôn ngữ sang English (EN)' })
  expect(back).toHaveTextContent('English')
  fireEvent.click(back)
  expect(localeStore.getState().locale).toBe('en')
})

test('after choosing, focus lands on main; a header switch afterwards does not move it', () => {
  localeStore.setState({ locale: null })
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'English' }))
  const main = document.getElementById('main')
  expect(main).toHaveFocus()
  ;(screen.getByRole('link', { name: 'Path' }) as HTMLElement).focus()
  fireEvent.click(screen.getByRole('button', { name: /Switch language to/ }))
  expect(main).not.toHaveFocus()
})

test('with a stored locale on load, focus is not moved to main', () => {
  render(<App />)
  expect(document.getElementById('main')).not.toHaveFocus()
})
