import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { TwistController } from '../scene/twistController'
import { createProgressStore } from '../state/progressStore'
import { Library } from './Library'
import { enText } from '../../test-utils/enText'
import { localeStore } from '../../i18n/locale'

const scene = vi.hoisted(() => ({ controller: undefined as TwistController | undefined }))
vi.mock('../scene/CubeScene', () => ({
  CubeScene: ({ controller }: { controller: TwistController }) => {
    scene.controller = controller
    return <div data-testid="cube-scene" />
  },
}))

const stages = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)
const stage = (id: string) => stages.find((s) => s.id === id)!
const lessonIds = (...ids: string[]) => ids.flatMap((id) => stage(id).lessons.map((l) => l.id))
const algorithms = stages.flatMap((s) => s.algorithms.map((a) => ({ a, stage: s })))

function setup(completed: string[] = []) {
  const store = createProgressStore({
    getItem: () => JSON.stringify({ completedLessons: completed, soundOn: false }),
    setItem() {},
    removeItem() {},
  })
  const router = createMemoryRouter(
    [
      { path: '/library', element: <Library store={store} /> },
      { path: '/learn/:stageId', element: <div>learn screen</div> },
    ],
    { initialEntries: ['/library'] },
  )
  render(<RouterProvider router={router} />)
  return { store, router }
}

const cards = () => Array.from(screen.getByRole('list', { name: /algorithms/i }).children) as HTMLElement[]
const card = (name: string) => cards().find((c) => within(c).queryByRole('heading', { name, level: 2 }))!
const play = (name: string) => screen.queryByRole('button', { name: `Play ${name}` })

beforeEach(() => {
  scene.controller = undefined
})

describe('library cards', () => {
  test('heading and 7 cards in stage order, one scene', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1, name: /library/i })).toBeInTheDocument()
    expect(cards()).toHaveLength(7)
    expect(cards().map((c) => within(c).getByRole('heading', { level: 2 }).textContent)).toEqual(algorithms.map((x) => enText.algorithms[x.a.id].name))
    expect(screen.getAllByTestId('cube-scene')).toHaveLength(1)
  })

  test('each card shows notation as separate move tokens and its description', () => {
    setup(lessonIds('first-layer'))
    for (const { a } of algorithms) {
      const c = card(enText.algorithms[a.id].name)
      const tokens = within(within(c).getByRole('list', { name: `${enText.algorithms[a.id].name} moves` })).getAllByRole('listitem')
      expect(tokens.map((t) => t.textContent)).toEqual(a.notation.split(' '))
      expect(within(c).getByText(enText.algorithms[a.id].description)).toBeInTheDocument()
    }
  })

  test('empty progress: all 7 locked with unlock text naming the stage, no Play, no lesson link', () => {
    setup()
    for (const { a, stage: st } of algorithms) {
      const c = card(enText.algorithms[a.id].name)
      expect(within(c).getByText(`Unlock at stage: ${enText.stages[st.id].title}`)).toBeInTheDocument()
      expect(within(c).getByText('Locked')).toBeInTheDocument()
      expect(within(c).queryByText('Learned')).toBeNull()
      expect(play(enText.algorithms[a.id].name)).toBeNull()
      expect(within(c).queryByRole('link')).toBeNull()
    }
  })

  test('stage 2 done: right hook learned (Play + lesson link), stage 3 cards say unlock', () => {
    setup(lessonIds('first-layer'))
    const hook = card('Right hook')
    expect(within(hook).queryByText(/unlock/i)).toBeNull()
    expect(within(hook).getByText('Learned')).toBeInTheDocument()
    expect(play('Right hook')).toBeInTheDocument()
    expect(within(hook).getByRole('link', { name: /see it in a lesson/i })).toHaveAttribute('href', '/learn/first-layer')
    for (const a of stage('second-layer').algorithms) {
      expect(within(card(enText.algorithms[a.id].name)).getByText(`Unlock at stage: ${enText.stages['second-layer'].title}`)).toBeInTheDocument()
      expect(play(enText.algorithms[a.id].name)).toBeNull()
    }
  })

  test('lesson link navigates to the stage', () => {
    const { router } = setup(lessonIds('first-layer'))
    fireEvent.click(within(card('Right hook')).getByRole('link', { name: /see it in a lesson/i }))
    expect(router.state.location.pathname).toBe('/learn/first-layer')
  })

  test('both sune algorithms (same stage) become learned together', () => {
    setup(lessonIds('orient-corners'))
    expect(play('Sune')).toBeInTheDocument()
    expect(play('Mirror sune')).toBeInTheDocument()
  })

  test('learned state follows progress changes', () => {
    const { store } = setup()
    expect(play('Right hook')).toBeNull()
    act(() => store.getState().completeLesson('first-layer-right-hook'))
    expect(play('Right hook')).toBeInTheDocument()
    expect(within(card('Right hook')).getByText('Learned')).toBeInTheDocument()
    act(() => store.getState().reset())
    expect(play('Right hook')).toBeNull()
  })
})

describe('playing', () => {
  test('Play enqueues exactly that algorithm on the shared scene from a clean cube', () => {
    setup(lessonIds('first-layer', 'orient-corners'))
    fireEvent.click(play('Right hook')!)
    const c = scene.controller!
    expect([...c.queue]).toEqual(stage('first-layer').algorithms[0].moves)
    act(() => c.tick(1e6))
    fireEvent.click(play('Sune')!)
    expect([...scene.controller!.queue]).toEqual(stage('orient-corners').algorithms[0].moves)
    expect(scene.controller).not.toBe(c)
    expect(screen.getAllByTestId('cube-scene')).toHaveLength(1)
  })

  test('Play is disabled while animating (no double-press), and highlights the current move', () => {
    setup(lessonIds('first-layer', 'orient-corners'))
    fireEvent.click(play('Right hook')!)
    const first = scene.controller!
    expect(play('Right hook')).toBeDisabled()
    expect(play('Sune')).toBeDisabled()
    fireEvent.click(play('Right hook')!)
    expect(scene.controller).toBe(first)
    expect(first.queue).toHaveLength(4)
    const items = within(screen.getByRole('list', { name: 'Right hook moves' })).getAllByRole('listitem')
    expect(items[0]).toHaveAttribute('aria-current', 'step')
    act(() => first.tick(1e6))
    expect(play('Right hook')).toBeEnabled()
    expect(items.some((i) => i.hasAttribute('aria-current'))).toBe(false)
  })
})

describe('Vietnamese', () => {
  beforeEach(() => localeStore.getState().setLocale('vi'))

  test('heading, states, unlock hint and buttons are translated', () => {
    setup(lessonIds('first-layer'))
    expect(screen.getByRole('heading', { level: 1, name: 'Thư viện thuật toán' })).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Thuật toán' })
    const vcards = Array.from(list.children) as HTMLElement[]
    const first = vcards[0]
    expect(within(first).getByText('Đã học')).toBeInTheDocument()
    expect(within(first).getByRole('button', { name: /^Phát / })).toBeInTheDocument()
    expect(within(first).getByRole('link', { name: /^Xem trong bài học: / })).toHaveTextContent('Xem trong bài học')
    expect(within(first).getByRole('list', { name: /^Các nước xoay của / })).toBeInTheDocument()
    const locked = vcards[1]
    expect(within(locked).getByText('Đã khóa')).toBeInTheDocument()
    expect(within(locked).getByText(/^Mở khóa ở chặng: /)).toBeInTheDocument()
  })
})
