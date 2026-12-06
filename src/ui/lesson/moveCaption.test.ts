import { translate } from '../../i18n'
import type { Face, Turn } from '../../core/cube/types'
import { describeMove } from './moveCaption'

const FACES: Face[] = ['U', 'D', 'L', 'R', 'F', 'B']
const TURNS: Turn[] = ['', "'", '2']

const tEn = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) => translate('en', key, params)
const tVi = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) => translate('vi', key, params)

describe('describeMove', () => {
  test('English text is unchanged', () => {
    expect(describeMove({ face: 'R', turn: "'" }, tEn)).toEqual({
      long: 'Turn the right layer counter-clockwise',
      short: 'right · counter-clockwise',
    })
    expect(describeMove({ face: 'U', turn: '' }, tEn).long).toBe('Turn the top layer clockwise')
    expect(describeMove({ face: 'F', turn: '2' }, tEn).long).toBe('Turn the front layer a half turn')
  })

  test('Vietnamese names the face with its letter', () => {
    const { long, short } = describeMove({ face: 'R', turn: "'" }, tVi)
    expect(long).toContain('R')
    expect(long).toContain('Right')
    expect(long).toContain('ngược chiều kim đồng hồ')
    expect(short).toBe('Mặt phải · ngược chiều kim')
    expect(describeMove({ face: 'U', turn: '' }, tVi).long).toBe('Xoay mặt trên (U – Up) theo chiều kim đồng hồ')
  })

  test('English short and long are unchanged for all 18 face x turn combinations', () => {
    const face = { U: 'top', D: 'bottom', L: 'left', R: 'right', F: 'front', B: 'back' }
    const dir = { '': 'clockwise', "'": 'counter-clockwise', '2': 'a half turn' }
    for (const f of FACES) {
      for (const turn of TURNS) {
        expect(describeMove({ face: f, turn }, tEn)).toEqual({
          long: `Turn the ${face[f]} layer ${dir[turn]}`,
          short: `${face[f]} · ${dir[turn]}`,
        })
      }
    }
  })

  test('Vietnamese short caption is shorter than the long one for every face x turn', () => {
    for (const face of FACES) {
      for (const turn of TURNS) {
        const { long, short } = describeMove({ face, turn }, tVi)
        expect(short.length, `${face}${turn}`).toBeLessThan(long.length * 0.75)
      }
    }
    expect(describeMove({ face: 'U', turn: '' }, tVi).short).toBe('Mặt trên · cùng chiều kim')
  })
})
