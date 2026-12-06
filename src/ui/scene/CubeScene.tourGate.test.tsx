import { fireEvent, render } from '@testing-library/react'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TwistController } from './twistController'

vi.mock('@react-three/fiber', () => ({
  Canvas: () => <div data-testid="canvas" />,
  useFrame: () => {},
}))
vi.mock('@react-three/drei', () => ({ OrbitControls: () => null }))
vi.mock('./CubeMesh', () => ({ CubeMesh: () => null }))

import { CubeScene } from './CubeScene'
import { tourStore } from '../state/tourStore'
import { createTwistController } from './twistController'

function setup() {
  const controller: TwistController = createTwistController()
  const enqueue = vi.spyOn(controller, 'enqueue')
  render(<CubeScene controller={controller} />)
  return enqueue
}

const press = (...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(window, { key }))

describe('CubeScene keyboard vs the walkthrough', () => {
  afterEach(() => act(() => tourStore.setState({ active: null })))

  it('turns the cube from typed keys when no tour is open', () => {
    const enqueue = setup()
    press('r', "'")
    expect(enqueue).toHaveBeenCalledWith([{ face: 'R', turn: "'" }])
  })

  it('ignores typed keys while a tour is open', () => {
    const enqueue = setup()
    act(() => tourStore.getState().start('practice'))
    press('r', "'", 'u', '2', 'Escape')
    expect(enqueue).not.toHaveBeenCalled()
  })
})
