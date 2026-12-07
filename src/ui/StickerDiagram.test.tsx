import { render } from '@testing-library/react'
import { SOLVED_3x3 } from '../core/cube/cube3'
import { beginnerCurriculum } from '../core/curriculum/beginner'
import { STAGE_DIAGRAMS } from './path/stageDiagrams'
import { GHOST, StickerDiagram } from './StickerDiagram'

describe('StickerDiagram', () => {
  test('draws 54 stickers in the engine colours; decorative by default', () => {
    const { container } = render(<StickerDiagram state={SOLVED_3x3} />)
    const rects = container.querySelectorAll('rect.ct-sticker')
    expect(rects).toHaveLength(54)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    // the D face (white) sits below F in the net
    const d = container.querySelectorAll('[data-face="D"] rect')
    expect([...d].every((r) => r.getAttribute('data-sticker') === 'W')).toBe(true)
    expect(container.querySelectorAll('[data-face="U"] [data-sticker="Y"]')).toHaveLength(9)
  })

  test('ghost stickers are greyed; a label makes it an image; face letters are opt-in', () => {
    const state = GHOST.repeat(54)
    const { container, getByRole } = render(<StickerDiagram state={state} label="Empty cube" showFaceLetters />)
    expect(container.querySelectorAll('rect[data-sticker="ghost"]')).toHaveLength(54)
    expect(getByRole('img', { name: 'Empty cube' })).toBeInTheDocument()
    expect([...container.querySelectorAll('text')].map((t) => t.textContent)).toEqual(['U', 'R', 'F', 'D', 'L', 'B'])
  })

  test('highlight marks the listed facelet indices with a highlight class and attribute', () => {
    const { container } = render(<StickerDiagram state={SOLVED_3x3} highlight={[1, 19, 28]} />)
    const highlighted = container.querySelectorAll('rect.ct-sticker-highlight[data-highlight="true"]')
    expect(highlighted).toHaveLength(3)
    expect(container.querySelectorAll('[data-face="U"] rect[data-highlight="true"]')).toHaveLength(1)
    expect(container.querySelectorAll('[data-face="F"] rect[data-highlight="true"]')).toHaveLength(1)
    expect(container.querySelectorAll('[data-face="D"] rect[data-highlight="true"]')).toHaveLength(1)
  })
})

describe('stage diagrams', () => {
  test('every beginner stage has a 54-char picture built only from solved colours and ghosts', () => {
    for (const stage of beginnerCurriculum.stages) {
      const d = STAGE_DIAGRAMS[stage.id]
      expect(d, stage.id).toBeDefined()
      expect(d.state).toHaveLength(54)
      for (let i = 0; i < 54; i++) expect([GHOST, SOLVED_3x3[i]], `${stage.id}[${i}]`).toContain(d.state[i])
    }
  })

  test('pictures grow stage by stage: the white cross shows a bottom cross, the last shows everything', () => {
    const lit = (id: string) => [...STAGE_DIAGRAMS[id].state].filter((c) => c !== GHOST).length
    expect(STAGE_DIAGRAMS.cross.state.slice(27, 36)).toBe(`${GHOST}W${GHOST}WWW${GHOST}W${GHOST}`)
    const order = ['cross', 'first-layer', 'second-layer', 'yellow-cross', 'orient-corners', 'permute-corners']
    for (let i = 1; i < order.length; i++) expect(lit(order[i])).toBeGreaterThan(lit(order[i - 1]))
    expect(STAGE_DIAGRAMS['permute-corners'].state).toBe(SOLVED_3x3)
  })
})
