import { test, expect, type Page } from '@playwright/test'
import { PerspectiveCamera, Vector3 } from 'three'
import { engine3x3 } from '../src/core/cube/cube3'

type Hook = { cube: string; enqueue(moves: { face: string; turn: string }[]): void }
declare global {
  interface Window {
    __cubeTutor?: Hook
  }
}

const SOLVED = 'YYYYYYYYYOOOOOOOOOGGGGGGGGGWWWWWWWWWRRRRRRRRRBBBBBBBBB'
const getCube = (page: Page) => page.evaluate(() => window.__cubeTutor!.cube)

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('canvas')).toBeVisible()
  // Set after the first rendered frame: stickers are then hit-testable.
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  await page.waitForFunction(() => window.__cubeTutor !== undefined)
})

test('renders a canvas with the solved cube', async ({ page }) => {
  expect(await getCube(page)).toBe(SOLVED)
})

test('enqueue via the debug hook applies the move after the animation', async ({ page }) => {
  await page.evaluate(() => window.__cubeTutor!.enqueue([{ face: 'R', turn: '' }]))
  await expect.poll(() => getCube(page)).not.toBe(SOLVED)
  // R moves F's right column up to U: U's right column becomes green.
  const cube = await getCube(page)
  expect([cube[2], cube[5], cube[8]]).toEqual(['G', 'G', 'G'])
})

test('keyboard: r then a non-move key commits R', async ({ page }) => {
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  await page.keyboard.press('r')
  await page.keyboard.press('j')
  await expect.poll(() => getCube(page)).not.toBe(SOLVED)
  const cube = await getCube(page)
  expect([cube[2], cube[5], cube[8]]).toEqual(['G', 'G', 'G'])
})

test('keyboard: r then a pointer press anywhere commits R', async ({ page }) => {
  await page.keyboard.press('r')
  await page.getByRole('heading', { level: 1 }).click()
  await expect.poll(() => getCube(page)).not.toBe(SOLVED)
  const cube = await getCube(page)
  expect([cube[2], cube[5], cube[8]]).toEqual(['G', 'G', 'G'])
})

test('keyboard: r then \' commits R prime, and R then R\' returns to solved', async ({ page }) => {
  await page.keyboard.press('r')
  await page.keyboard.press("'")
  await expect.poll(() => getCube(page)).not.toBe(SOLVED)
  const cube = await getCube(page)
  // R' moves B's stickers to U's right column: blue.
  expect([cube[2], cube[5], cube[8]]).toEqual(['B', 'B', 'B'])
  await page.keyboard.press('r')
  await page.keyboard.press('j')
  await expect.poll(() => getCube(page)).toBe(SOLVED)
})

test('keyboard input is ignored with modifiers', async ({ page }) => {
  await page.keyboard.press('Control+r')
  await page.keyboard.press('Meta+j')
  await page.waitForTimeout(400)
  expect(await getCube(page)).toBe(SOLVED)
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('moves apply without animation and the app stays usable', async ({ page }) => {
    await page.evaluate(() =>
      window.__cubeTutor!.enqueue([
        { face: 'R', turn: '' },
        { face: 'U', turn: '' },
      ]),
    )
    await expect.poll(() => getCube(page)).not.toBe(SOLVED)
  })
})

// Replica of CubeScene's default camera, to turn cube-space points into screen pixels.
async function projector(page: Page) {
  const box = (await page.locator('canvas').boundingBox())!
  const camera = new PerspectiveCamera(40, box.width / box.height, 0.1, 100)
  camera.position.set(4.2, 3.6, 5.4)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  return (x: number, y: number, z: number) => {
    const v = new Vector3(x, y, z).project(camera)
    return { x: box.x + ((v.x + 1) / 2) * box.width, y: box.y + ((1 - v.y) / 2) * box.height }
  }
}

async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 5 })
  await page.mouse.move(to.x, to.y, { steps: 5 })
  await page.mouse.up()
}

// Geometry specs hit-test against a fixed camera, so rotation must be off. Reduced motion
// suppresses Home's autoRotate; the assertion below proves the camera is static.
test.describe('drag geometry (static camera)', () => {
  test.use({ reducedMotion: 'reduce' })
  test.beforeEach(async ({ page }) => {
    await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
    await expect(page.locator('.cube-scene')).not.toHaveAttribute('data-auto-rotate', /.*/)
  })

  test('dragging the F face right column upward turns R', async ({ page }) => {
    const at = await projector(page)
    // Sticker on F (z = +1.49) of cubie (1, 0, 1), dragged up along the face.
    await drag(page, at(1, 0, 1.49), at(1, 0.9, 1.49))
    await expect.poll(() => getCube(page)).not.toBe(SOLVED)
    const cube = await getCube(page)
    expect([cube[2], cube[5], cube[8]]).toEqual(['G', 'G', 'G'])
  })

  test('dragging the U face front row rightward turns F, and the view did not orbit', async ({ page }) => {
    const at = await projector(page)
    await drag(page, at(-1, 1.49, 1), at(0.2, 1.49, 1))
    await expect.poll(() => getCube(page)).not.toBe(SOLVED)
    // F moves U's front row (indices 6,7,8) to R: U's bottom row now shows L's colour (red).
    const cube = await getCube(page)
    expect([cube[6], cube[7], cube[8]]).toEqual(['R', 'R', 'R'])
    // If OrbitControls had rotated the camera during the face drag, this projected drag would miss.
    await drag(page, at(1, 0, 1.49), at(1, -0.9, 1.49))
    const expected = engine3x3.applyMoves(SOLVED, [
      { face: 'F', turn: '' },
      { face: 'R', turn: "'" },
    ])
    await expect.poll(() => getCube(page)).toBe(expected)
  })

  test('dragging from a middle band shows a polite hint and turns nothing; face and orbit drags do not', async ({ page }) => {
    const at = await projector(page)
    const hint = page.getByRole('status', { name: 'Hint' })
    // Centre sticker of F dragged up: the middle slice, so no face move maps to it.
    await drag(page, at(0, 0, 1.49), at(0, 0.9, 1.49))
    await expect(hint).toContainText(/middle layer can't be turned/i)
    await expect(hint).toHaveAttribute('aria-live', 'polite')
    expect(await getCube(page)).toBe(SOLVED)
    await page.getByRole('button', { name: /dismiss hint/i }).click()
    await expect(hint).toBeEmpty()
    // A valid face drag and a camera orbit (last: it moves the camera) show no hint.
    await drag(page, at(1, 0, 1.49), at(1, 0.9, 1.49))
    await expect.poll(() => getCube(page)).not.toBe(SOLVED)
    const box = (await page.locator('canvas').boundingBox())!
    await drag(page, { x: box.x + 20, y: box.y + 20 }, { x: box.x + 120, y: box.y + 30 })
    await page.waitForTimeout(300)
    await expect(hint).toBeEmpty()
  })

  test('M, E and S keys show the hint; focus keeps it up, blur lets it auto-dismiss', async ({ page }) => {
    test.setTimeout(45000)
    const hint = page.getByRole('status', { name: 'Hint' })
    await page.keyboard.press('m')
    await expect(hint).toContainText(/middle layer can't be turned/i)
    expect(await getCube(page)).toBe(SOLVED)
    // Keyboard users reach the dismiss button; while it has focus the timer is paused (longer than the 8s key delay).
    const close = page.getByRole('button', { name: /dismiss hint/i })
    await close.focus()
    await page.waitForTimeout(9000)
    await expect(hint).toContainText(/middle layer can't be turned/i)
    await close.blur()
    await expect(hint).toBeEmpty({ timeout: 12000 })
    await page.keyboard.press('E')
    await expect(hint).toContainText(/middle layer can't be turned/i)
  })

  test('dragging the background orbits the view and does not turn the cube', async ({ page }) => {
    const box = (await page.locator('canvas').boundingBox())!
    await drag(page, { x: box.x + 20, y: box.y + 20 }, { x: box.x + 200, y: box.y + 40 })
    await page.waitForTimeout(400)
    expect(await getCube(page)).toBe(SOLVED)
  })
})
