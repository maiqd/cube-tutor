import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { parseNotation } from '../../core/cube/moves'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Move } from '../../core/cube/types'
import type { TwistController } from '../scene/twistController'
import { createProgressStore } from '../state/progressStore'
import { setupStateFor } from '../lesson/tryIt'
import { goalStateFor } from '../lesson/lessonVisuals'
import { Lesson } from './Lesson'
import { localeStore } from '../../i18n/locale'
import { enText } from '../../test-utils/enText'

// jsdom has no WebGL: a stub scene that hands the controller to the test so it can drive moves.
const scene = vi.hoisted(() => ({
  controller: undefined as TwistController | undefined,
  highlight: undefined as readonly number[] | undefined,
  mounts: 0,
}))
vi.mock('../scene/CubeScene', () => ({
  CubeScene: ({ controller, highlight }: { controller: TwistController; highlight?: readonly number[] }) => {
    scene.controller = controller
    scene.highlight = highlight
    return <div data-testid="cube-scene" data-highlight-count={highlight?.length || undefined} />
  },
}))

const stages = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)
const lessonsBefore = (stageId: string) =>
  stages.slice(0, stages.findIndex((s) => s.id === stageId)).flatMap((s) => s.lessons.map((l) => l.id))

function renderLesson(stageId: string, completed: string[] = lessonsBefore(stageId)) {
  const store = createProgressStore({
    getItem: () => JSON.stringify({ completedLessons: completed, soundOn: false }),
    setItem() {},
    removeItem() {},
  })
  const spy = vi.spyOn(store.getState(), 'completeLesson')
  const router = createMemoryRouter(
    [
      { path: '/learn/:stageId', element: <Lesson store={store} /> },
      { path: '/path', element: <div>path screen</div> },
    ],
    { initialEntries: [`/learn/${stageId}`] },
  )
  render(<RouterProvider router={router} />)
  return { store, router, completeLesson: spy }
}

const controller = () => scene.controller!
/** Simulate the learner turning the cube, then let every animation finish. */
const turn = (notation: string) =>
  act(() => {
    controller().enqueue(parseNotation(notation))
    controller().tick(1e6)
  })
const drain = () => act(() => controller().tick(1e6))
const moves = (name: string) => within(screen.getByRole('list', { name: new RegExp(`${name} moves`, 'i') })).getAllByRole('listitem')

beforeEach(() => {
  scene.controller = undefined
  scene.highlight = undefined
})

describe('stage and lesson content', () => {
  test('renders stage title, goal, lesson title and body', () => {
    renderLesson('first-layer')
    const stage = stages[2]
    expect(screen.getByRole('heading', { level: 1, name: enText.stages[stage.id].title })).toBeInTheDocument()
    expect(screen.getByText(enText.stages[stage.id].goal)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: enText.lessons[stage.lessons[0].id].title })).toBeInTheDocument()
    expect(screen.getByText(/Drop each white corner into its bottom front-right slot/)).toBeInTheDocument()
  })

  test('algorithm notation renders move-by-move as separate tokens', () => {
    renderLesson('first-layer')
    expect(moves('Right hook').map((li) => li.textContent)).toEqual(['R', 'U', "R'", "U'"])
  })

  test('unknown stage id shows a friendly not-found with a link back to the path', () => {
    renderLesson('no-such-stage', [])
    expect(screen.getByRole('heading', { name: /stage not found/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to your path/i })).toHaveAttribute('href', '/path')
    expect(screen.queryByTestId('cube-scene')).toBeNull()
  })

  test('a locked stage is viewable but shows a gentle notice', () => {
    renderLesson('first-layer', [])
    expect(screen.getByText(/finish the previous stage first/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: enText.stages[stages[2].id].title })).toBeInTheDocument()
  })

  test('an unlocked stage has no locked notice', () => {
    renderLesson('first-layer')
    expect(screen.queryByText(/finish the previous stage first/i)).toBeNull()
  })

  test('a lesson with no algorithm still has a cube to look at, but no Play or Try-it', () => {
    renderLesson('notation', [])
    expect(screen.getByText(/Keep yellow on top and white on bottom/i)).toBeInTheDocument()
    expect(screen.getByTestId('cube-scene')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^play/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /try it/i })).toBeNull()
  })
})

describe('lessons without an algorithm have a visual', () => {
  test('Holding the cube: a labelled flat map of the faces beside a free cube', () => {
    renderLesson('notation', [])
    const map = screen.getByRole('img', { name: /flat map of a solved cube/i })
    expect([...map.querySelectorAll('text')].map((x) => x.textContent)).toEqual(['U', 'R', 'F', 'D', 'L', 'B'])
    expect(controller().cube).toBe(SOLVED_3x3)
  })

  test('Reading moves: pressing a move turns the cube slowly and captions it; the example plays R U R\'', () => {
    renderLesson('notation', [])
    fireEvent.click(screen.getByRole('button', { name: /got it, next lesson/i }))
    expect(screen.getByRole('heading', { level: 3, name: 'Try each move' })).toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('group', { name: 'top' })).getByRole('button', { name: "U'" }))
    expect(controller().queue).toEqual(parseNotation("U'"))
    expect(screen.getByText(/counter-clockwise|counterclockwise/i, { selector: '.ct-caption-long' })).toBeInTheDocument()
    act(() => controller().tick(1e6))
    expect(controller().cube).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation("U'")))
    fireEvent.click(screen.getByRole('button', { name: /watch R U R'/i }))
    expect(controller().queue).toEqual(parseNotation("R U R'"))
    // each move takes long enough to see: one tick of a normal 180 ms turn does not land it
    act(() => controller().tick(200))
    expect(controller().queue).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: /reset the cube/i }))
    expect(controller().cube).toBe(SOLVED_3x3)
  })

  test('Building the white cross: a jumbled practice cube, the goal picture, step hints to completion, and a reset', () => {
    renderLesson('cross')
    expect(controller().cube).not.toBe(SOLVED_3x3)
    expect(screen.getByRole('img', { name: /white cross on the bottom face/i })).toBeInTheDocument()
    expect(screen.getByText(/moves left to the white cross/i)).toBeInTheDocument()
    const jumbled = controller().cube
    for (let i = 0; i < 30; i++) {
      const hint = screen.queryByRole('button', { name: /hint: next move/i })
      if (!hint) break
      fireEvent.click(hint)
      drain()
    }
    expect(screen.getByText(/white cross complete/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /hint: next move/i })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /reset the cube/i }))
    expect(controller().cube).toBe(jumbled)
  })

  test('Building the white cross: Daisy suggestion is collapsed by default and opens to show 3 visual steps', () => {
    renderLesson('cross')
    expect(screen.queryByText(/Suggestion — the Daisy method/i)).toBeNull()
    const summary = screen.getByText(/try the daisy method/i)
    const details = summary.closest('details')!
    expect(details).not.toHaveAttribute('open')
    fireEvent.click(summary)
    expect(within(details).getAllByRole('img')).toHaveLength(3)
  })
})

describe('visual guides on algorithm and final lessons', () => {
  test.each([
    ['first-layer', 1],
    ['second-layer', 1],
    ['yellow-cross', 1],
    ['orient-corners', 1],
    ['permute-corners', 1],
  ] as const)('%s renders its expected-result diagram alongside the interactive 3D cases', (stageId, expectedImgs) => {
    renderLesson(stageId)
    expect(screen.getAllByRole('img')).toHaveLength(expectedImgs)
  })

  test('permute-corners-edges renders the solved cube expected-result diagram', () => {
    renderLesson('permute-corners')
    fireEvent.click(screen.getByRole('button', { name: /next lesson/i }))
    expect(screen.getByRole('img', { name: /fully solved 3x3 cube/i })).toBeInTheDocument()
  })
})

describe('prev/next navigation', () => {
  test('moves through the lessons of the stage; last lesson links back to the path', () => {
    renderLesson('second-layer')
    const [first, second] = stages[3].lessons
    expect(screen.getByRole('heading', { level: 2, name: enText.lessons[first.id].title })).toBeInTheDocument()
    expect(screen.getByText(/lesson 1 of 2/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /previous lesson/i })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: /next lesson/i }))
    expect(screen.getByRole('heading', { level: 2, name: enText.lessons[second.id].title })).toBeInTheDocument()
    expect(screen.getByText(/lesson 2 of 2/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /next lesson/i })).toBeNull()
    expect(screen.getByRole('link', { name: /back to your path/i })).toHaveAttribute('href', '/path')

    fireEvent.click(screen.getByRole('button', { name: /previous lesson/i }))
    expect(screen.getByRole('heading', { level: 2, name: enText.lessons[first.id].title })).toBeInTheDocument()
  })

  test('changing lesson resets the cube to the new lesson setup state', () => {
    renderLesson('second-layer')
    const secondLeft = stages[3].algorithms.find((a) => a.id === 'second-layer-left')!
    const before = controller()
    turn('R')
    fireEvent.click(screen.getByRole('button', { name: /next lesson/i }))
    expect(controller()).not.toBe(before)
    expect(controller().cube).toBe(setupStateFor(secondLeft, goalStateFor('second-layer-left')))
  })
})

describe('completion by reading', () => {
  test('a lesson without a challenge completes via the explicit Got-it action', () => {
    const { store, completeLesson } = renderLesson('notation', [])
    expect(store.getState().completedLessons).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: /got it, next lesson/i }))
    expect(completeLesson).toHaveBeenCalledWith('notation-hold')
    expect(store.getState().completedLessons).toContain('notation-hold')
    fireEvent.click(screen.getByRole('link', { name: /back to your path/i }))
    expect(store.getState().completedLessons).toContain('notation-moves')
  })

  test('a lesson with a challenge is not completed by Next', () => {
    const { store, completeLesson } = renderLesson('second-layer')
    fireEvent.click(screen.getByRole('button', { name: /^next lesson/i }))
    expect(completeLesson).not.toHaveBeenCalled()
    expect(store.getState().completedLessons).not.toContain('second-layer-right')
  })
})

describe('Play', () => {
  /** Let the playback run to its end (each tick lands a move or burns through the gap). */
  const finish = () => {
    for (let i = 0; i < 60; i++) act(() => controller().tick(1000))
  }
  const HOOK_ALG = stages[2].algorithms[0]
  const HOOK = HOOK_ALG.moves
  const HOOK_GOAL = goalStateFor('first-layer-right-hook')
  const HOOK_SETUP = setupStateFor(HOOK_ALG, HOOK_GOAL)

  test('plays the algorithm from its setup state to the stage expected result, one move at a time', () => {
    renderLesson('first-layer')
    turn('F') // learner messing around first
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    expect(controller().cube).toBe(HOOK_SETUP)
    expect(controller().queue).toEqual(HOOK.slice(0, 1))
    finish()
    expect(controller().cube).toBe(HOOK_GOAL)
    expect(controller().cube).not.toBe(SOLVED_3x3)
  })

  test('highlights the current move and keeps it through the gap between moves', () => {
    renderLesson('first-layer')
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    const current = () => moves('Right hook').findIndex((li) => li.getAttribute('aria-current') === 'step')
    expect(current()).toBe(0)
    act(() => controller().tick(360)) // move 0 lands at 0.5x; now resting in the gap
    expect(current()).toBe(0)
    act(() => controller().tick(1000)) // gap over: move 1 starts
    expect(current()).toBe(1)
    act(() => controller().tick(360))
    act(() => controller().tick(1000))
    expect(current()).toBe(2)
    finish()
    expect(current()).toBe(-1)
  })

  test('while playing, Play turns into Pause; once finished, Play replays from the start', () => {
    renderLesson('first-layer')
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    expect(screen.queryByRole('button', { name: /^play/i })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('button', { name: /^play/i })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    finish()
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    expect(controller().cube).toBe(HOOK_SETUP)
    finish()
    expect(controller().cube).toBe(HOOK_GOAL)
  })

  test('Next move plays exactly one move and pauses; Previous move undoes it', () => {
    renderLesson('first-layer')
    const previous = () => screen.getByRole('button', { name: 'Previous move' })
    expect(previous()).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Next move' }))
    finish()
    expect(controller().cube).toBe(engine3x3.applyMoves(HOOK_SETUP, HOOK.slice(0, 1)))
    fireEvent.click(screen.getByRole('button', { name: 'Next move' }))
    finish()
    expect(controller().cube).toBe(engine3x3.applyMoves(HOOK_SETUP, HOOK.slice(0, 2)))
    expect(moves('Right hook')[1]).toHaveAttribute('aria-current', 'step') // what just happened
    fireEvent.click(previous())
    expect(controller().cube).toBe(engine3x3.applyMoves(HOOK_SETUP, HOOK.slice(0, 1)))
  })

  test('Start over returns to the setup state; slow speeds are offered, default 0.5x', () => {
    renderLesson('first-layer')
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    finish()
    fireEvent.click(screen.getByRole('button', { name: /start over/i }))
    expect(controller().cube).toBe(HOOK_SETUP)
    const speed = screen.getByRole('combobox', { name: 'Speed' })
    expect(speed).toHaveValue('0.5')
    expect(within(speed).getByRole('option', { name: '0.25x' })).toBeInTheDocument()
  })
})

describe('Try it', () => {
  const HOOK_GOAL = goalStateFor('first-layer-right-hook')
  const HOOK_SETUP = setupStateFor(stages[2].algorithms[0], HOOK_GOAL)
  const start = () => fireEvent.click(screen.getByRole('button', { name: /try it/i }))
  const check = () => fireEvent.click(screen.getByRole('button', { name: /check my answer/i }))

  test('resets to setup state and success on the exact sequence completes the lesson', () => {
    const { completeLesson } = renderLesson('first-layer')
    turn('F')
    start()
    expect(controller().cube).toBe(HOOK_SETUP)
    turn("R U R' U'")
    check()
    expect(completeLesson).toHaveBeenCalledWith('first-layer-right-hook')
    expect(screen.getByRole('status')).toHaveTextContent(/you did it/i)
  })

  test('auto-checks on success once the learner input drains (no button needed)', () => {
    const { store } = renderLesson('first-layer')
    start()
    turn('R U')
    expect(store.getState().completedLessons).not.toContain('first-layer-right-hook')
    turn("R' U'")
    expect(store.getState().completedLessons).toContain('first-layer-right-hook')
    expect(screen.getByRole('status')).toHaveTextContent(/you did it/i)
  })

  test('an equivalent but different sequence succeeds (state equality)', () => {
    const { store } = renderLesson('first-layer')
    start()
    turn("R U R' U U U")
    check()
    expect(store.getState().completedLessons).toContain('first-layer-right-hook')
  })

  test('a wrong sequence shows a retry hint and a Reset button; Reset restores setup state', () => {
    const { completeLesson } = renderLesson('first-layer')
    start()
    turn('R U R')
    expect(screen.queryByText(/not quite/i)).toBeNull() // never auto-fails mid-attempt
    check()
    expect(completeLesson).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent(/not quite/i)
    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    expect(controller().cube).toBe(HOOK_SETUP)
    expect(screen.queryByText(/not quite/i)).toBeNull()
  })

  test('zero moves never succeeds', () => {
    const { completeLesson } = renderLesson('first-layer')
    start()
    drain()
    check()
    expect(completeLesson).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).not.toHaveTextContent(/you did it/i)
    expect(screen.getByRole('status')).toHaveTextContent(/make the moves/i)
  })

  test('checking while moves are still animating waits for them to land', () => {
    const { completeLesson } = renderLesson('first-layer')
    start()
    turn('R U')
    act(() => controller().enqueue([{ face: 'R', turn: "'" } as Move]))
    check()
    expect(completeLesson).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent(/checking/i)
    drain()
    expect(completeLesson).toHaveBeenCalledWith('first-layer-right-hook')
  })

  test('success is idempotent: checking again keeps the lesson completed once', () => {
    const { store } = renderLesson('first-layer')
    start()
    turn("R U R' U'")
    check()
    check()
    expect(store.getState().completedLessons.filter((id) => id === 'first-layer-right-hook')).toHaveLength(1)
    expect(screen.getByRole('status')).toHaveTextContent(/you did it/i)
  })

  test('Play leaves Try-it mode and demonstrates from the setup state', () => {
    renderLesson('first-layer')
    start()
    turn('R')
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    expect(screen.queryByRole('button', { name: /check my answer/i })).toBeNull()
    expect(controller().cube).toBe(HOOK_SETUP)
    expect(controller().queue).toHaveLength(1)
  })
})

describe('Vietnamese', () => {
  beforeEach(() => localeStore.getState().setLocale('vi'))

  test('read-only lesson buttons and navigation are Vietnamese', () => {
    renderLesson('notation', [])
    expect(screen.getByText('Chặng 1 · Bài 1/2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Đã hiểu, qua bài tiếp: / })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bài trước' })).toBeDisabled()
    expect(screen.getByRole('navigation', { name: 'Điều hướng bài học' })).toBeInTheDocument()
  })

  test('Play, Try it and the Try-it panel are Vietnamese', () => {
    renderLesson('second-layer')
    expect(screen.getAllByRole('button', { name: 'Xem mẫu' }).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Tự thực hành' }))
    expect(screen.getByRole('heading', { name: 'Đến lượt bạn' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Kiểm tra kết quả' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Đặt lại Rubik' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra kết quả' }))
    expect(screen.getByRole('status')).toHaveTextContent('Khối Rubik vẫn chưa được xoay')
  })

  test('the move caption is Vietnamese while an algorithm plays', () => {
    renderLesson('second-layer')
    fireEvent.click(screen.getAllByRole('button', { name: 'Xem mẫu' })[0])
    expect(document.querySelector('.ct-caption-long')!.textContent).toMatch(/^Xoay mặt .*\([A-Z] – \w+\)/)
  })

  test('unknown stage shows a Vietnamese not-found message', () => {
    renderLesson('nope')
    expect(screen.getByRole('heading', { name: 'Không tìm thấy chặng học' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Quay lại lộ trình' })).toHaveAttribute('href', '/path')
  })
})

describe('interactive lesson visuals (Approach B)', () => {
  beforeEach(() => localeStore.getState().setLocale('en'))

  test('clicking a spotlight chip highlights those stickers on the 3D cube and toggling or clearing restores normal', () => {
    renderLesson('second-layer')
    const chip = screen.getByRole('button', { name: /top edge with no yellow/i })
    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(scene.highlight).toEqual([7, 19])

    fireEvent.click(screen.getByRole('button', { name: 'Clear highlight' }))
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    expect(scene.highlight).toEqual([])
  })

  test('switching cases on Right hook to 3× plays 12 moves with a repeat badge while keeping 4 beat cards', () => {
    renderLesson('first-layer')
    fireEvent.click(screen.getByRole('button', { name: 'White up (3×)' }))
    expect(screen.getByText(/repeat Right hook 3 times/i)).toBeInTheDocument()
    expect(screen.getByText('12 moves')).toBeInTheDocument()

    // Beat cards remain 4 (one cycle) and show Repeat 1 of 3 once playing
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    expect(screen.getByText('Repeat 1 of 3')).toBeInTheDocument()
  })

  test('clicking a beat card from a non-canonical case switches back to canonical 1× and plays that beat', () => {
    renderLesson('first-layer')
    fireEvent.click(screen.getByRole('button', { name: 'Stuck at bottom' }))
    expect(screen.getByRole('button', { name: 'Stuck at bottom' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: /Away/i }))
    expect(screen.getByRole('button', { name: 'White right (1×)' })).toHaveAttribute('aria-pressed', 'true')
    expect(controller().queue).toHaveLength(1)
  })

  test('rotating Front (F) cycles Front/Right labels and resets active playback cleanly to the rotated state', () => {
    renderLesson('first-layer')
    expect(screen.getByText(/Front \(F\): Green · Right \(R\): Orange/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    expect(controller().queue).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: /Rotate Front/i }))
    expect(screen.getByText(/Front \(F\): Orange · Right \(R\): Blue/)).toBeInTheDocument()
    expect(controller().cube[22]).toBe('O') // F center is now Orange
    expect(controller().queue).toHaveLength(0)
  })

  test('entering Try it yourself clears spotlight, resets Front rotation to Green, and uses canonical tryInitial', () => {
    renderLesson('first-layer')
    fireEvent.click(screen.getByRole('button', { name: /white corner on top/i }))
    fireEvent.click(screen.getByRole('button', { name: /Rotate Front/i }))
    expect(controller().cube[22]).toBe('O')

    fireEvent.click(screen.getByRole('button', { name: /try it yourself/i }))
    expect(scene.highlight).toBeUndefined()
    expect(controller().cube[22]).toBe('G')
  })

  test('permute-corners-edges renders a 3D scene, Case Switcher, 4 beats, and PlayerBar', () => {
    renderLesson('permute-corners')
    fireEvent.click(screen.getByRole('button', { name: /next lesson/i }))
    expect(screen.getByRole('heading', { level: 2, name: 'Placing the top edges' })).toBeInTheDocument()
    expect(screen.getByTestId('cube-scene')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '1 solved side (at Back)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /1\. Sune/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /3\. Mirror sune/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^play/i })).toBeInTheDocument()
  })

  test('rotating Front, entering Try it, then returning via Play keeps Green in front (no stale Orange playback)', () => {
    renderLesson('first-layer')
    fireEvent.click(screen.getByRole('button', { name: /Rotate Front/i }))
    expect(controller().cube[22]).toBe('O')
    fireEvent.click(screen.getByRole('button', { name: /try it yourself/i }))
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    expect(controller().cube[22]).toBe('G')
  })

  test('clicking a spotlight chip while playback is paused activates that chip and highlights its stickers', () => {
    renderLesson('second-layer')
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    fireEvent.click(screen.getByRole('button', { name: /^pause/i }))
    const chip = screen.getByRole('button', { name: /top edge with no yellow/i })
    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(scene.highlight).toEqual([7, 19])
  })

  test('spotlight chips do not show pressed state or banner during Try it yourself', () => {
    renderLesson('second-layer')
    fireEvent.click(screen.getByRole('button', { name: /try it yourself/i }))
    const chip = screen.getByRole('button', { name: /top edge with no yellow/i })
    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByRole('button', { name: 'Clear highlight' })).toBeNull()
    expect(scene.highlight).toBeUndefined()
  })

  test('clicking a beat card after pausing on the canonical case resets main playback so Play starts fresh', () => {
    renderLesson('first-layer')
    fireEvent.click(screen.getByRole('button', { name: /next move/i }))
    drain()
    fireEvent.click(screen.getByRole('button', { name: /Away/i }))
    fireEvent.click(screen.getByRole('button', { name: /^play/i }))
    expect(screen.getByText('Move 1 of 4')).toBeInTheDocument()
  })

  test('rotating Front (F) on second-layer keeps the target UF edge visible (recolored Orange/Blue, not ghosted)', () => {
    renderLesson('second-layer')
    fireEvent.click(screen.getByRole('button', { name: /Rotate Front/i }))
    expect(controller().cube[22]).toBe('O') // F center Orange
    expect(controller().cube[13]).toBe('B') // R center Blue
    expect(controller().cube[19]).toBe('O') // F1 edge sticker matches F (Orange), not '_'
    expect(controller().cube[7]).toBe('B')  // U7 edge sticker matches R (Blue), not '_'
  })
})
