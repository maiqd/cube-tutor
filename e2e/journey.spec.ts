import { test, expect } from '@playwright/test'


const PROGRESS_KEY = 'cube-tutor/progress/v1'
const SOLVED = 'YYYYYYYYYOOOOOOOOOGGGGGGGGGWWWWWWWWWRRRRRRRRRBBBBBBBBB'
// Every lesson except the first algorithm-teaching one (the right hook, in stage "first-layer").
// Stages before it are done, so its stage is the first open one that has Play / Try-it.
const ALL_BUT_HOOK = [
  'notation-hold', 'notation-moves', 'cross-build',
  'second-layer-right', 'second-layer-left', 'yellow-cross-cases',
  'orient-corners-sune', 'orient-corners-mirror', 'permute-corners-cycle', 'permute-corners-edges',
]

test('journey: home → path → lesson → Play → Try-it by keyboard → Practice → Solve it ends solved', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [PROGRESS_KEY, JSON.stringify({ completedLessons: ALL_BUT_HOOK, soundOn: false })] as const,
  )

  // Home → learning path
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'Cube Tutor' })).toBeVisible()
  await page.getByRole('link', { name: /continue/i }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your learning path' })).toBeVisible()

  // Path → the first lesson that teaches an algorithm
  await page.getByRole('link', { name: /First-layer corners/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'First-layer corners' })).toBeVisible()
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()

  // Starts in the stage's masked setup state, and Play solves it to the stage's expected result (different state, not full SOLVED)
  const beforePlay = await page.evaluate(() => window.__cubeTutor!.cube)
  expect(beforePlay).not.toBe(SOLVED)
  await page.getByRole('button', { name: 'Play' }).click()
  await expect.poll(() => page.evaluate(() => window.__cubeTutor!.cube)).not.toBe(beforePlay)

  // Try it yourself, performing R U R' U' on the keyboard
  await page.getByRole('button', { name: 'Try it yourself' }).click()
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  for (const key of ['r', 'u', 'r', "'", 'u', "'"]) await page.keyboard.press(key)
  await expect(page.getByRole('status').filter({ hasText: /you did it/i })).toBeVisible()
  await expect(page.getByText('completed')).toBeVisible()

  // Practice → Solve it → walkthrough that ends with the cube solved
  await page.getByRole('link', { name: 'Practice' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible()
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  await page.getByRole('radio', { name: /^scramble/i }).check()
  await page.getByRole('button', { name: 'Solve it' }).click()
  const walkthrough = page.getByRole('region', { name: /walkthrough/i })
  await expect(walkthrough.locator('.ct-step').first()).toBeVisible()
  await page.getByRole('button', { name: 'Play' }).click()
  await expect.poll(() => page.evaluate(() => window.__cubeTutor!.cube)).toBe(SOLVED)
  await expect(page.locator('.ct-playback-status')).toContainText(/solved/i)
})

test('fresh learner (empty storage): reading lessons unlocks the next stages', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/path')
  const items = page.getByRole('listitem')
  await expect(items).toHaveCount(7)
  await expect(items.nth(1)).toContainText('Locked')
  await expect(items.nth(1).getByRole('link')).toHaveCount(0)

  // Stage 0: two read-only lessons.
  await items.nth(0).getByRole('link').click()
  await page.getByRole('button', { name: /got it, next lesson/i }).click()
  await page.getByRole('link', { name: /got it, back to your path/i }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your learning path' })).toBeVisible()
  await expect(items.nth(1)).not.toContainText('Locked')
  await expect(items.nth(1).getByRole('link')).toHaveAttribute('href', '#/learn/cross')
  await expect(items.nth(2)).toContainText('Locked')

  // Stage 1 (cross): a single read-only lesson unlocks first-layer.
  await items.nth(1).getByRole('link').click()
  await page.getByRole('link', { name: /got it, back to your path/i }).click()
  await expect(items.nth(2)).not.toContainText('Locked')
  await expect(items.nth(2).getByRole('link')).toHaveAttribute('href', '#/learn/first-layer')
})
