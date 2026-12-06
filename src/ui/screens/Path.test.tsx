import { render, screen, within, fireEvent } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { Path } from './Path'
import { createProgressStore } from '../state/progressStore'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import { enText } from '../../test-utils/enText'
import { localeStore } from '../../i18n/locale'

const stages = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)
const lessonIds = (i: number) => stages[i].lessons.map((l) => l.id)

function renderPath(completed: string[] = []) {
  const store = createProgressStore({
    getItem: () => JSON.stringify({ completedLessons: completed, soundOn: false }),
    setItem() {},
    removeItem() {},
  })
  const router = createMemoryRouter(
    [
      { path: '/path', element: <Path store={store} /> },
      { path: '/learn/:stageId', element: <div>learn screen</div> },
    ],
    { initialEntries: ['/path'] },
  )
  render(<RouterProvider router={router} />)
  return router
}

const items = () => screen.getAllByRole('listitem')

test('renders a heading and 7 stage titles in order', () => {
  renderPath()
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  expect(items()).toHaveLength(7)
  items().forEach((li, i) => expect(within(li).getByText(enText.stages[stages[i].id].title)).toBeInTheDocument())
  expect(within(items()[1]).getByText(enText.stages[stages[1].id].goal)).toBeInTheDocument()
})

test('stage 0 complete: stage 1 in progress (link), stage 2 locked', () => {
  renderPath(lessonIds(0))
  expect(within(items()[0]).getByText('Done')).toBeInTheDocument()
  expect(within(items()[0]).getByRole('link')).toHaveAttribute('href', '/learn/notation')
  expect(within(items()[1]).getByText('In progress')).toBeInTheDocument()
  expect(within(items()[1]).getByRole('link')).toHaveAttribute('href', '/learn/cross')
  expect(within(items()[2]).getByText('Locked')).toBeInTheDocument()
  expect(within(items()[2]).queryByRole('link')).toBeNull()
})

test('fresh start: stage 0 in progress, rest locked', () => {
  renderPath()
  expect(within(items()[0]).getByText('In progress')).toBeInTheDocument()
  for (let i = 1; i < 7; i++) expect(within(items()[i]).getByText('Locked')).toBeInTheDocument()
})

test('locked node is aria-disabled and does not navigate on click or key', () => {
  const router = renderPath()
  const locked = screen.getByText(enText.stages[stages[2].id].title).closest('[aria-disabled]') as HTMLElement
  expect(locked).toHaveAttribute('aria-disabled', 'true')
  fireEvent.click(locked)
  fireEvent.keyDown(locked, { key: 'Enter' })
  fireEvent.keyDown(locked, { key: ' ' })
  expect(router.state.location.pathname).toBe('/path')
})

test('in-progress node link navigates to the lesson', () => {
  const router = renderPath()
  fireEvent.click(within(items()[0]).getByRole('link'))
  expect(router.state.location.pathname).toBe('/learn/notation')
})

test('algorithm counts, with singular and none copy', () => {
  renderPath()
  expect(within(items()[0]).getByText('No algorithms to memorize')).toBeInTheDocument()
  expect(within(items()[2]).getByText('1 algorithm')).toBeInTheDocument()
  expect(within(items()[3]).getByText('2 algorithms')).toBeInTheDocument()
})

test('stored garbage lesson ids do not crash', () => {
  renderPath(['nope', '__proto__', ''])
  expect(items()).toHaveLength(7)
  expect(within(items()[0]).getByText('In progress')).toBeInTheDocument()
})

describe('Vietnamese', () => {
  beforeEach(() => localeStore.getState().setLocale('vi'))

  test('heading, statuses and algorithm counts are translated', () => {
    renderPath(lessonIds(0))
    expect(screen.getByRole('heading', { level: 1, name: 'Lộ trình học của bạn' })).toBeInTheDocument()
    expect(within(items()[0]).getByText('Hoàn thành')).toBeInTheDocument()
    expect(within(items()[1]).getByText('Đang học')).toBeInTheDocument()
    expect(within(items()[2]).getByText('Đã khóa')).toBeInTheDocument()
    expect(within(items()[0]).getByText('Không cần thuộc công thức')).toBeInTheDocument()
    expect(within(items()[2]).getByText('1 công thức')).toBeInTheDocument()
    expect(within(items()[3]).getByText('2 công thức')).toBeInTheDocument()
  })
})

test('every stage card carries a decorative sticker diagram, locked ones too', () => {
  renderPath()
  items().forEach((li) => {
    const svg = li.querySelector('svg.ct-node-diagram')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('aria-hidden', 'true')
  })
  // the diagram must not leak into the link's accessible name
  expect(screen.getByRole('link', { name: new RegExp(`^${enText.stages[stages[0].id].title}`) })).toBeInTheDocument()
})

test('Reset path asks first, then clears completed lessons; hidden when there is no progress', () => {
  renderPath()
  expect(screen.queryByRole('button', { name: 'Reset path' })).toBeNull()
})

test('Reset path: cancel keeps progress, confirm unlocks nothing and clears it', () => {
  const store = createProgressStore({
    getItem: () => JSON.stringify({ completedLessons: lessonIds(0), soundOn: true }),
    setItem() {},
    removeItem() {},
  })
  const router = createMemoryRouter([{ path: '/path', element: <Path store={store} /> }], { initialEntries: ['/path'] })
  render(<RouterProvider router={router} />)
  fireEvent.click(screen.getByRole('button', { name: 'Reset path' }))
  fireEvent.click(screen.getByRole('button', { name: 'Keep my progress' }))
  expect(store.getState().completedLessons).toEqual(lessonIds(0))
  fireEvent.click(screen.getByRole('button', { name: 'Reset path' }))
  expect(screen.getByRole('alertdialog')).toHaveTextContent(/clears all your completed lessons/i)
  fireEvent.click(screen.getByRole('button', { name: 'Yes, reset my path' }))
  expect(store.getState().completedLessons).toEqual([])
  expect(store.getState().soundOn).toBe(true) // only the path is reset
  expect(screen.queryByRole('button', { name: 'Reset path' })).toBeNull()
})
