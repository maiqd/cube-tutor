import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { Home } from './Home'
import { createProgressStore } from '../state/progressStore'

const sceneProps = vi.hoisted(() => ({ last: undefined as { autoRotate?: boolean } | undefined }))
vi.mock('../scene/CubeScene', () => ({
  CubeScene: (p: { autoRotate?: boolean }) => {
    sceneProps.last = p
    return <div data-testid="cube-scene" />
  },
}))

function renderHome(completed: string[] = []) {
  const store = createProgressStore({ getItem: () => JSON.stringify({ completedLessons: completed, soundOn: false }), setItem() {}, removeItem() {} })
  const router = createMemoryRouter([{ path: '/', element: <Home store={store} /> }])
  render(<RouterProvider router={router} />)
}

test('CTA is "Learn the 3x3" linking to /path with no progress', () => {
  renderHome()
  const cta = screen.getByRole('link', { name: 'Learn the 3x3' })
  expect(cta).toHaveAttribute('href', '/path')
})

test('CTA switches to Continue with stored progress', () => {
  renderHome(['notation-hold'])
  expect(screen.getByRole('link', { name: /continue/i })).toHaveAttribute('href', '/path')
})

test('picker: 3x3 enabled, others disabled and marked soon', () => {
  renderHome()
  expect(screen.getByRole('radio', { name: /3x3/ })).toBeEnabled()
  for (const n of ['2x2', '4x4', 'Pyraminx']) {
    expect(screen.getByRole('radio', { name: new RegExp(`${n}.*soon`, 'i') })).toBeDisabled()
  }
})

describe('autoRotate honours prefers-reduced-motion', () => {
  const stub = (matches: boolean) =>
    vi.stubGlobal('matchMedia', (q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} }))
  afterEach(() => vi.unstubAllGlobals())

  test('off when reduced motion is requested', () => {
    stub(true)
    renderHome()
    expect(sceneProps.last?.autoRotate).toBe(false)
  })
  test('on otherwise', () => {
    stub(false)
    renderHome()
    expect(sceneProps.last?.autoRotate).toBe(true)
  })
})
