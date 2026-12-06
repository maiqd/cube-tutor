import { translate } from '../../i18n'
import { describeMove } from './moveCaption'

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
    expect(short).toContain('Right')
    expect(describeMove({ face: 'U', turn: '' }, tVi).long).toBe('Xoay mặt trên (U – Up) theo chiều kim đồng hồ')
  })
})
