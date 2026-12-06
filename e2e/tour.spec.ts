import { expect, test, type Page } from '@playwright/test'

// Walkthrough tours: only the locale is pinned, so both tours are unseen.
const withLocale = (value: string) => ({
  cookies: [],
  origins: [{ origin: 'http://localhost:5173', localStorage: [{ name: 'cube-tutor/locale/v1', value }] }],
})
test.use({ storageState: withLocale('en') })

const dialog = (page: Page, name?: string) => page.getByRole('dialog', name ? { name } : undefined)
const sceneCube = (page: Page) => page.evaluate(() => window.__cubeTutor!.cube)

test('home tour: appears, walks 4 steps, Got it dismisses, not shown after reload', async ({ page }) => {
  await page.goto('')
  await expect(dialog(page, 'Welcome to Cube Tutor')).toBeVisible()
  await expect(page.getByText('Step 1 of 4')).toBeVisible()
  for (const title of ['Path: learn in order', 'Practice: try a real cube', 'Library: look up any algorithm']) {
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(dialog(page, title)).toBeVisible()
  }
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await page.reload()
  await page.waitForTimeout(800)
  await expect(dialog(page)).toHaveCount(0)
})

test('practice tour: first visit shows the three control steps and the modes step', async ({ page }) => {
  await page.goto('./#/practice')
  await expect(dialog(page, 'Look around the cube')).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(dialog(page, 'Turn a layer')).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(dialog(page, 'Turn it with the keyboard')).toBeVisible()
  await expect(dialog(page)).toContainText("R, U', F2")
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(dialog(page, 'Pick how to set up your cube')).toBeVisible()
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(dialog(page)).toHaveCount(0)
})

test('typing moves while the tour is open never turns the cube', async ({ page }) => {
  await page.goto('')
  await expect(dialog(page)).toBeVisible()
  await page.waitForFunction(() => window.__cubeTutor !== undefined)
  const before = await sceneCube(page)
  await page.keyboard.type("ru'f2")
  await page.waitForTimeout(500)
  expect(await sceneCube(page)).toBe(before)
  // After dismissing, the same keys work again.
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await page.keyboard.type("r'")
  await expect.poll(() => sceneCube(page)).not.toBe(before)
})

test('Esc skips and the tour is gone after reload', async ({ page }) => {
  await page.goto('./#/practice')
  await expect(dialog(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await page.reload()
  await page.waitForTimeout(800)
  await expect(dialog(page)).toHaveCount(0)
})

test('Take the tour again on Practice reopens it', async ({ page }) => {
  await page.goto('./#/practice')
  await page.getByRole('button', { name: 'Skip tour' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Take the tour again' }).click()
  await expect(dialog(page, 'Look around the cube')).toBeVisible()
})

test('deep link to practice runs only the practice tour; Home still runs its tour later', async ({ page }) => {
  await page.goto('./#/practice')
  await expect(dialog(page, 'Look around the cube')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()
  await expect(dialog(page, 'Welcome to Cube Tutor')).toBeVisible()
})

test('narrow viewport: card is docked inside the viewport and Next works', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('./#/practice')
  const card = dialog(page, 'Look around the cube')
  await expect(card).toBeVisible()
  const box = (await card.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(390)
  expect(box.y + box.height).toBeLessThanOrEqual(800)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(dialog(page, 'Turn a layer')).toBeVisible()
})

test('reduced motion: the tour is fully usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/practice')
  await expect(dialog(page, 'Look around the cube')).toBeVisible()
  await expect(page.locator('.ct-tour-anim')).toHaveCount(0)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(dialog(page, 'Turn a layer')).toBeVisible()
})

test.describe('Vietnamese', () => {
  test.use({ storageState: withLocale('vi') })
  test('practice tour is in Vietnamese and keeps notation untranslated', async ({ page }) => {
    await page.goto('./#/practice')
    await expect(dialog(page, 'Quan sát quanh khối Rubik')).toBeVisible()
    await page.getByRole('button', { name: 'Tiếp theo' }).click()
    await page.getByRole('button', { name: 'Tiếp theo' }).click()
    await expect(dialog(page, 'Xoay bằng bàn phím')).toContainText("R, U', F2")
  })
})

test('storage that throws: the tour still appears and dismisses, no console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('denied') }
    Storage.prototype.setItem = () => { throw new Error('denied') }
  })
  await page.goto('')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(dialog(page, 'Welcome to Cube Tutor')).toBeVisible()
  await page.getByRole('button', { name: 'Skip tour' }).click()
  await expect(dialog(page)).toHaveCount(0)
  expect(errors).toEqual([])
})
