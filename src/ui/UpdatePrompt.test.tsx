import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { localeStore } from '../i18n/locale'
import { themeCss } from './theme'
import { UpdatePrompt } from './UpdatePrompt'
import { updatePromptStore } from './state/updatePromptStore'

afterEach(() => {
  cleanup()
  localeStore.getState().setLocale('en')
  updatePromptStore.setState({ visible: false, dismissed: false, apply: null })
})

test('renders nothing while no update is waiting', () => {
  render(<UpdatePrompt />)
  expect(screen.queryByRole('region', { name: 'A new version is ready.' })).not.toBeInTheDocument()
})

test('shows the spec copy and Reload calls the updater', () => {
  const apply = vi.fn().mockResolvedValue(undefined)
  updatePromptStore.getState().show(apply)
  render(<UpdatePrompt />)
  expect(screen.getByRole('region', { name: 'A new version is ready.' })).toHaveClass('ct-update')
  fireEvent.click(screen.getByRole('button', { name: 'Reload' }))
  expect(apply).toHaveBeenCalledOnce()
})

test('Later hides the strip', () => {
  updatePromptStore.getState().show(async () => {})
  render(<UpdatePrompt />)
  fireEvent.click(screen.getByRole('button', { name: 'Later' }))
  expect(screen.queryByRole('region', { name: 'A new version is ready.' })).not.toBeInTheDocument()
})

test('Vietnamese copy', () => {
  localeStore.getState().setLocale('vi')
  updatePromptStore.getState().show(async () => {})
  render(<UpdatePrompt />)
  expect(screen.getByRole('region', { name: 'Đã có phiên bản mới.' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Tải lại' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Để sau' })).toBeInTheDocument()
})

test('showing the strip does not move focus', () => {
  const previous = document.createElement('button')
  document.body.append(previous)
  previous.focus()
  try {
    updatePromptStore.getState().show(async () => {})
    render(<UpdatePrompt />)
    expect(document.activeElement).toBe(previous)
  } finally {
    previous.remove()
  }
})

test('the strip rule does not animate', () => {
  const start = themeCss.indexOf('.ct-update {')
  expect(start).toBeGreaterThan(-1)
  const rule = themeCss.slice(start, themeCss.indexOf('}', start) + 1)
  expect(rule).not.toMatch(/animation|transition/)
})
