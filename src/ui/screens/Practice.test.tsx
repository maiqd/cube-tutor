import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { routes } from '../../App'
import { engine3x3, SOLVED_3x3 } from '../../core/cube/cube3'
import { parseNotation } from '../../core/cube/moves'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { TwistController } from '../scene/twistController'
import { createProgressStore } from '../state/progressStore'
import { localeStore } from '../../i18n/locale'
import { Practice } from './Practice'

// jsdom has no WebGL: a stub scene that hands the controller to the test so it can drive moves.
const scene = vi.hoisted(() => ({ controller: undefined as TwistController | undefined }))
vi.mock('../scene/CubeScene', () => ({
  CubeScene: ({ controller }: { controller: TwistController }) => {
    scene.controller = controller
    return <div data-testid="cube-scene" />
  },
}))

const stages = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)
/** Lesson ids for every stage up to and including `lastStageId`. */
const lessonsThrough = (lastStageId: string) =>
  stages.slice(0, stages.findIndex((s) => s.id === lastStageId) + 1).flatMap((s) => s.lessons.map((l) => l.id))
const ALL_LESSONS = lessonsThrough('permute-corners')

import { translate } from '../../i18n'
const translateNote = () => translate('vi', 'solver.note.cross')
const SCRAMBLE = "R U F' D2 L B' U2 R' F L2 D' B"
const scrambled = engine3x3.applyMoves(SOLVED_3x3, parseNotation(SCRAMBLE))

function renderPractice(completed: string[] = ALL_LESSONS) {
  const store = createProgressStore({
    getItem: () => JSON.stringify({ completedLessons: completed, soundOn: false }),
    setItem() {},
    removeItem() {},
  })
  const router = createMemoryRouter(
    [
      { path: '/practice', element: <Practice store={store} /> },
      { path: '/path', element: <div>path screen</div> },
      { path: '/learn/:stageId', element: <div>lesson screen</div> },
    ],
    { initialEntries: ['/practice'] },
  )
  render(<RouterProvider router={router} />)
  return { router }
}

const controller = () => scene.controller!
const solveButton = () => screen.getByRole('button', { name: 'Solve it' })
const chooseMode = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }))
function typeScramble(text: string) {
  chooseMode(/type moves/i)
  fireEvent.change(screen.getByRole('textbox', { name: /your scramble/i }), { target: { value: text } })
}
const walkthrough = () => screen.queryByRole('region', { name: /walkthrough|hướng dẫn giải/i })
const groups = () => within(walkthrough()!).getAllByRole('listitem').filter((li) => li.matches('.ct-step'))
/** Tick the scene until the playback is done (each tick lets one move land). */
function runToEnd() {
  for (let i = 0; i < 400; i++) act(() => controller().tick(1e6))
}

let matchMediaReduce = false
beforeEach(() => {
  scene.controller = undefined
  matchMediaReduce = false
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: matchMediaReduce && q.includes('reduce'), media: q }))
})
afterEach(() => vi.unstubAllGlobals())

describe('screen', () => {
  test('deep link /practice mounts the Practice screen through the app routes', () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/practice'] })
    render(<RouterProvider router={router} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Practice' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Solve it' })).toBeInTheDocument()
  })

  test('offers three ways to set up a cube and a scene', () => {
    renderPractice()
    for (const name of [/scramble/i, /type moves/i, /twist it/i]) expect(screen.getByRole('radio', { name })).toBeInTheDocument()
    expect(screen.getByTestId('cube-scene')).toBeInTheDocument()
  })
})

describe('typed input (invariant 2)', () => {
  test('bad typed text shows the inline parse error and Solve it is disabled', () => {
    renderPractice()
    typeScramble('R zzz U')
    expect(screen.getByText(/"zzz"/)).toBeInTheDocument()
    expect(solveButton()).toBeDisabled()
    expect(walkthrough()).toBeNull()
  })

  test("empty / whitespace text → 'type a scramble first' and Solve it is disabled", () => {
    renderPractice()
    typeScramble('   ')
    expect(screen.getByText(/type a scramble first/i)).toBeInTheDocument()
    expect(solveButton()).toBeDisabled()
  })

  test('lowercase input works (normalized before parsing)', () => {
    renderPractice()
    typeScramble("r u r' f")
    expect(solveButton()).toBeEnabled()
    fireEvent.click(solveButton())
    expect(walkthrough()).not.toBeNull()
    expect(controller().cube).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U R' F")))
  })

  test('typographic apostrophes work', () => {
    renderPractice()
    typeScramble('R’ U′ F')
    expect(solveButton()).toBeEnabled()
    fireEvent.click(solveButton())
    expect(controller().cube).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R' U' F")))
  })
})

describe('walkthrough', () => {
  test('all stages learned: full solve plays from the typed scramble to the solved cube', () => {
    renderPractice()
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    expect(controller().cube).toBe(scrambled)
    expect(groups()).toHaveLength(6)
    expect(screen.queryByText(/keep going/i)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
    runToEnd()
    expect(controller().cube).toBe(SOLVED_3x3)
    expect(screen.getByText(/solved/i, { selector: '.ct-playback-status' })).toBeInTheDocument()
  })

  test('steps are grouped by goal with moves, the verbatim note and a link back to the stage lesson', () => {
    renderPractice()
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    const first = groups()[0]
    expect(within(first).getByRole('heading', { name: 'Make the white cross on the bottom' })).toBeInTheDocument()
    expect(within(first).getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(within(first).getByRole('link', { name: /review this stage/i })).toHaveAttribute('href', '/learn/cross')
    const last = groups()[5]
    expect(within(last).getByText(/The top is all yellow/)).toBeInTheDocument()
    expect(within(last).getByRole('link', { name: /review this stage/i })).toHaveAttribute('href', '/learn/permute-corners')
    // The merged permute-corners moves are not the taught notation: never shown side by side as if they matched.
    expect(within(last).queryByText("R' F R' B2 R F' R' B2 R2", { selector: '.ct-taught' })).toBeNull()
  })

  test('empty-move steps are collapsed to "Already done", never a blank step', () => {
    renderPractice()
    typeScramble('U') // first two layers and the yellow top are untouched
    fireEvent.click(solveButton())
    const all = groups()
    expect(all).toHaveLength(6)
    const done = all.filter((g) => within(g).queryByText(/already done/i))
    expect(done.length).toBe(5)
    for (const g of done) expect(g.querySelector('ol.ct-moves')).toBeNull()
    for (const ol of walkthrough()!.querySelectorAll('ol.ct-moves')) expect(ol.children.length).toBeGreaterThan(0)
  })

  test('Step plays exactly the next step; Pause keeps the rest', () => {
    renderPractice()
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    fireEvent.click(screen.getByRole('button', { name: 'Step' }))
    const firstStepMoves = within(groups()[0]).getAllByRole('listitem').length
    expect(controller().queue).toHaveLength(firstStepMoves)
    runToEnd()
    expect(controller().cube).not.toBe(SOLVED_3x3)
    expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled()
  })

  test('Next move plays exactly one move and Previous move undoes it', () => {
    renderPractice()
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    expect(screen.getByRole('button', { name: 'Previous move' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Next move' }))
    expect(controller().queue).toHaveLength(1)
    runToEnd()
    expect(controller().cube).not.toBe(scrambled)
    fireEvent.click(screen.getByRole('button', { name: 'Previous move' }))
    expect(controller().cube).toBe(scrambled)
    expect(screen.getByRole('button', { name: 'Previous move' })).toBeDisabled()
  })

  test('offers slow speeds', () => {
    renderPractice()
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    const select = screen.getByRole('combobox', { name: 'Speed' })
    expect(select).toHaveValue('0.5')
    expect(within(select).getByRole('option', { name: '0.25x' })).toBeInTheDocument()
  })

  test('learner twists are ignored while watching the walkthrough', () => {
    renderPractice()
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    act(() => controller().enqueue(parseNotation('R')))
    expect(controller().queue).toHaveLength(0)
  })

  test('reduced motion: Play applies instantly and the app stays usable (invariant 5)', () => {
    matchMediaReduce = true
    renderPractice()
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    act(() => controller().tick(16))
    expect(controller().cube).toBe(SOLVED_3x3)
  })

  test('Start over resets the scene to the scramble', () => {
    renderPractice()
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    runToEnd()
    fireEvent.click(screen.getByRole('button', { name: /start over/i }))
    expect(controller().cube).toBe(scrambled)
  })
})

describe('partial learning (invariant 3)', () => {
  test("learned only the cross → exactly the cross step, celebration banner, no later stages", () => {
    renderPractice(lessonsThrough('cross'))
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    expect(groups()).toHaveLength(1)
    expect(within(groups()[0]).getByRole('heading', { name: 'Make the white cross on the bottom' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('You can make the white cross — keep going!')
    expect(screen.queryByText(/Finish the white layer/)).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('solvedStages < 6 → the celebration banner is visible (first two layers)', () => {
    renderPractice(lessonsThrough('second-layer'))
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    expect(groups()).toHaveLength(3)
    expect(screen.getByRole('status')).toHaveTextContent('You can solve the first two layers — keep going!')
    expect(screen.getByRole('link', { name: /the yellow cross/i })).toHaveAttribute('href', '/learn/yellow-cross')
  })

  test('no learned stages → the journey pointer renders instead of a walkthrough', () => {
    renderPractice(lessonsThrough('notation')) // notation is not a solving stage
    typeScramble(SCRAMBLE)
    expect(solveButton()).toBeEnabled()
    fireEvent.click(solveButton())
    expect(walkthrough()).toBeNull()
    expect(screen.getByRole('link', { name: /start the journey/i })).toHaveAttribute('href', '/path')
  })

  test('learned stages that cannot start here (first layer without the cross) → a pointer to the missing stage, not an empty walkthrough', () => {
    renderPractice(['first-layer-right-hook'])
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    expect(walkthrough()).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('link', { name: /the white cross/i })).toHaveAttribute('href', '/learn/cross')
  })

  test('no progress at all → journey pointer as well', () => {
    renderPractice([])
    typeScramble('R U')
    fireEvent.click(solveButton())
    expect(walkthrough()).toBeNull()
    expect(screen.getByRole('link', { name: /start the journey/i })).toBeInTheDocument()
  })
})

describe('other input modes', () => {
  test('scramble mode: Scramble shows a random cube; Solve it walks through that exact cube', () => {
    renderPractice()
    chooseMode(/scramble/i)
    fireEvent.click(screen.getByRole('button', { name: 'Scramble' }))
    const shown = controller().cube
    expect(shown).not.toBe(SOLVED_3x3)
    fireEvent.click(solveButton())
    expect(walkthrough()).not.toBeNull()
    expect(controller().cube).toBe(shown)
  })

  test('scramble mode: Solve it without pressing Scramble first scrambles and solves', () => {
    renderPractice()
    chooseMode(/scramble/i)
    fireEvent.click(solveButton())
    expect(walkthrough()).not.toBeNull()
    expect(controller().cube).not.toBe(SOLVED_3x3)
  })

  test('twisted mode: the learner twists the scene cube, and the walkthrough starts there', () => {
    renderPractice()
    chooseMode(/twist it/i)
    act(() => {
      controller().enqueue(parseNotation("R U F'"))
      controller().tick(1e6)
    })
    const twisted = controller().cube
    expect(twisted).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U F'")))
    fireEvent.click(solveButton())
    expect(walkthrough()).not.toBeNull()
    expect(controller().cube).toBe(twisted)
  })

  test('twisted mode: a queued, not-yet-landed move is included in the solve', () => {
    renderPractice()
    chooseMode(/twist it/i)
    act(() => controller().enqueue(parseNotation("R U F'"))) // no tick: nothing has landed
    expect(controller().cube).toBe(SOLVED_3x3)
    fireEvent.click(solveButton())
    expect(walkthrough()).not.toBeNull()
    expect(controller().cube).toBe(engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U F'")))
  })

  test('impossible state (dev seam) → friendly message and no steps (invariant 1)', () => {
    renderPractice()
    const s = SOLVED_3x3.split('')
    ;[s[9], s[19]] = [s[19], s[9]]
    act(() => window.__cubeTutorPractice!.loadCube(s.join('')))
    expect(screen.getByRole('radio', { name: /twist it/i })).toBeChecked()
    fireEvent.click(solveButton())
    expect(screen.getByRole('alert')).toHaveTextContent(/can't be solved by turning/i)
    expect(walkthrough()).toBeNull()
  })
})

describe('Vietnamese', () => {
  beforeEach(() => localeStore.getState().setLocale('vi'))

  const viSolve = () => screen.getByRole('button', { name: 'Giải khối này' })
  const viTyped = (text: string) => {
    fireEvent.click(screen.getByRole('radio', { name: 'Nhập ký hiệu' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Chuỗi xáo của bạn' }), { target: { value: text } })
  }

  test('chrome is translated: heading, modes, solve button', () => {
    renderPractice()
    expect(screen.getByRole('heading', { level: 1, name: 'Luyện tập' })).toBeInTheDocument()
    for (const name of ['Xáo ngẫu nhiên', 'Nhập ký hiệu', 'Tự xoay']) expect(screen.getByRole('radio', { name })).toBeInTheDocument()
    expect(viSolve()).toBeInTheDocument()
    expect(screen.queryByText('Solve it')).toBeNull()
  })

  test('invariant 1: impossible state → friendly Vietnamese message, no steps', () => {
    renderPractice()
    const s = SOLVED_3x3.split('')
    ;[s[9], s[19]] = [s[19], s[9]]
    act(() => window.__cubeTutorPractice!.loadCube(s.join('')))
    fireEvent.click(viSolve())
    const alert = screen.getByRole('alert')
    expect(within(alert).getByRole('heading', { name: 'Khối Rubik này không thể giải bằng cách xoay thông thường' })).toBeInTheDocument()
    expect(alert).toHaveTextContent('Màu trên các viên góc (corner) không hợp lệ')
    expect(alert).not.toHaveTextContent(/can't be solved/i)
    expect(walkthrough()).toBeNull()
    expect(document.querySelector('.ct-step')).toBeNull()
  })

  test('invariant 2: typing "R Q" → inline Vietnamese error naming Q, Solve disabled', () => {
    renderPractice()
    viTyped('R Q')
    expect(screen.getByText(/"Q" không phải ký hiệu xoay hợp lệ/)).toBeInTheDocument()
    expect(viSolve()).toBeDisabled()
  })

  test('invariant 2: empty input → Vietnamese hint, Solve disabled', () => {
    renderPractice()
    viTyped('  ')
    expect(screen.getByText(/Hãy nhập chuỗi xáo trước/)).toBeInTheDocument()
    expect(viSolve()).toBeDisabled()
  })

  test('valid typed input shows a Vietnamese move count', () => {
    renderPractice()
    viTyped("R U R'")
    expect(screen.getByText('3 bước xoay. Bạn gõ chữ thường cũng được.')).toBeInTheDocument()
  })

  test('invariant 3: learned only the cross → one group, Vietnamese banner, no later stages', () => {
    renderPractice(lessonsThrough('cross'))
    viTyped(SCRAMBLE)
    fireEvent.click(viSolve())
    expect(groups()).toHaveLength(1)
    expect(screen.getByRole('status')).toHaveTextContent('Bạn đã giải được chữ thập trắng rồi — tiếp tục phát huy nhé!')
    expect(screen.getByRole('region', { name: 'Hướng dẫn giải' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Phát' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ôn lại chặng này' })).toHaveAttribute('href', '/learn/cross')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('journey pointer is translated', () => {
    renderPractice([])
    viTyped('R U')
    fireEvent.click(viSolve())
    expect(screen.getByRole('link', { name: 'Bắt đầu lộ trình' })).toHaveAttribute('href', '/path')
  })
})

describe('switching language while a solution is on screen', () => {
  afterEach(() => act(() => localeStore.getState().setLocale('en')))

  test('goal, note and celebration banner re-render in Vietnamese; the English is gone', () => {
    renderPractice(lessonsThrough('cross'))
    typeScramble(SCRAMBLE)
    fireEvent.click(solveButton())
    const goalEn = 'Make the white cross on the bottom'
    const bannerEn = 'You can make the white cross — keep going!'
    const noteEn = /Bring each white edge down/
    expect(within(groups()[0]).getByRole('heading', { name: goalEn })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(bannerEn)
    expect(screen.getByText(noteEn)).toBeInTheDocument()

    act(() => localeStore.getState().setLocale('vi'))

    expect(within(groups()[0]).getByRole('heading', { level: 3 })).not.toHaveTextContent(goalEn)
    expect(screen.getByRole('status')).toHaveTextContent('Bạn đã giải được chữ thập trắng rồi — tiếp tục phát huy nhé!')
    expect(document.body).not.toHaveTextContent(goalEn)
    expect(document.body).not.toHaveTextContent(bannerEn)
    expect(screen.queryByText(noteEn)).toBeNull()
    const note = document.querySelector('.ct-note')!
    expect(note.textContent).toBe(translateNote())
  })
})

describe('paint it mode', () => {
  const FACE_NAMES = ['Top', 'Right', 'Front', 'Bottom', 'Left', 'Back']
  const COLOR_NAMES: Record<string, string> = { Y: 'Yellow', O: 'Orange', G: 'Green', W: 'White', R: 'Red', B: 'Blue' }
  /** Paint every non-center sticker of `state` by clicking, as a learner would. */
  function paintCube(state: string) {
    const palette = screen.getByRole('radiogroup', { name: 'Color to paint with' })
    const net = document.querySelector('.ct-net')
    if (!(net instanceof HTMLElement)) throw new Error('paint net missing')
    for (let i = 0; i < 54; i++) {
      if (i % 9 === 4) continue
      const k = i % 9
      fireEvent.click(within(palette).getByRole('radio', { name: COLOR_NAMES[state[i]] }))
      fireEvent.click(
        within(net).getByRole('button', { name: new RegExp(`^${FACE_NAMES[Math.floor(i / 9)]}, row ${Math.floor(k / 3) + 1}, column ${(k % 3) + 1}:`) }),
      )
    }
  }

  test('is offered as a fourth mode and shows the painter', () => {
    renderPractice()
    chooseMode(/paint it/i)
    expect(screen.getByRole('button', { name: /scan with camera/i })).toBeEnabled()
  })

  test('Solve it is disabled until the net is complete and valid', () => {
    renderPractice()
    chooseMode(/paint it/i)
    expect(solveButton()).toBeDisabled()
  })

  test('a painted scramble can be solved with the learned stages', () => {
    renderPractice()
    chooseMode(/paint it/i)
    paintCube(scrambled)
    expect(solveButton()).toBeEnabled()
    expect(controller().cube).toBe(scrambled)
    fireEvent.click(solveButton())
    expect(walkthrough()).not.toBeNull()
  }, 15_000)

  test('a complete but impossible paint keeps Solve it disabled and the preview solved', () => {
    renderPractice()
    chooseMode(/paint it/i)
    const s = SOLVED_3x3.split('')
    ;[s[9], s[19]] = [s[19], s[9]]
    paintCube(s.join(''))
    expect(solveButton()).toBeDisabled()
    expect(controller().cube).toBe(SOLVED_3x3)
  }, 15_000)

  test('the painted net survives switching modes', () => {
    renderPractice()
    chooseMode(/paint it/i)
    fireEvent.click(screen.getByRole('radio', { name: 'Red' }))
    fireEvent.click(screen.getByRole('button', { name: /^Top, row 1, column 1:/ }))
    chooseMode(/scramble/i)
    chooseMode(/paint it/i)
    expect(screen.getByRole('button', { name: /^Top, row 1, column 1: Red/ })).toBeInTheDocument()
  })
})
