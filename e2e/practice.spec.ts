import { test, expect, type Page } from '@playwright/test'

declare global {
  interface Window {
    /** Dev-only Practice hook (see src/ui/screens/Practice.tsx); absent from production builds. */
    __cubeTutorPractice?: { loadCube(state: string): void }
  }
}

const PROGRESS_KEY = 'cube-tutor/progress/v1'
const SOLVED = 'YYYYYYYYYOOOOOOOOOGGGGGGGGGWWWWWWWWWRRRRRRRRRBBBBBBBBB'
// Every lesson id in the beginner curriculum, by stage (src/core/curriculum/beginner.ts).
const LESSONS = {
  notation: ['notation-hold', 'notation-moves'],
  cross: ['cross-build'],
  'first-layer': ['first-layer-right-hook'],
  'second-layer': ['second-layer-right', 'second-layer-left'],
  'yellow-cross': ['yellow-cross-cases'],
  'orient-corners': ['orient-corners-sune', 'orient-corners-mirror'],
  'permute-corners': ['permute-corners-cycle', 'permute-corners-edges'],
}
const ALL = Object.values(LESSONS).flat()

async function seed(page: Page, completedLessons: string[]) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [PROGRESS_KEY, JSON.stringify({ completedLessons, soundOn: false })] as const,
  )
}

async function open(page: Page) {
  await page.goto('./#/practice')
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible()
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
}

const sceneCube = (page: Page) => page.evaluate(() => window.__cubeTutor!.cube)

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('deep link #/practice renders and survives reload', async ({ page }) => {
  await open(page)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible()
})

test('typed scramble: Solve it produces grouped steps and Play solves the cube', async ({ page }) => {
  await seed(page, ALL)
  await open(page)
  await page.getByRole('radio', { name: /type moves/i }).check()
  await page.getByRole('textbox', { name: /your scramble/i }).fill("r u f' d2 l b' u2 r' f l2")
  await page.getByRole('button', { name: 'Solve it' }).click()
  const walkthrough = page.getByRole('region', { name: /walkthrough/i })
  await expect(walkthrough.locator('.ct-step')).toHaveCount(6)
  await expect(walkthrough.getByRole('heading', { name: 'Make the white cross on the bottom' })).toBeVisible()
  await expect.poll(() => sceneCube(page)).not.toBe(SOLVED)
  await page.getByRole('button', { name: 'Play' }).click()
  await expect.poll(() => sceneCube(page)).toBe(SOLVED)
  await expect(page.locator('.ct-playback-status')).toContainText(/solved/i)
})

test('partial progress: a celebration, and only the learned stages', async ({ page }) => {
  await seed(page, [...LESSONS.notation, ...LESSONS.cross, ...LESSONS['first-layer'], ...LESSONS['second-layer']])
  await open(page)
  await page.getByRole('radio', { name: /^scramble/i }).check()
  await page.getByRole('button', { name: 'Solve it' }).click()
  await expect(page.getByRole('status').filter({ hasText: /keep going/ })).toContainText('You can solve the first two layers — keep going!')
  await expect(page.getByRole('region', { name: /walkthrough/i }).locator('.ct-step')).toHaveCount(3)
})

test('no learned stages: points to the journey', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Solve it' }).click()
  await expect(page.getByRole('link', { name: /start the journey/i })).toBeVisible()
  await expect(page.getByRole('region', { name: /walkthrough/i })).toHaveCount(0)
})

test("typed 'zzz' shows the inline error and disables Solve it", async ({ page }) => {
  await open(page)
  await page.getByRole('radio', { name: /type moves/i }).check()
  await page.getByRole('textbox', { name: /your scramble/i }).fill('zzz')
  await expect(page.getByText(/"zzz"/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Solve it' })).toBeDisabled()
})

test('an impossible cube shows the friendly message, never a walkthrough', async ({ page }) => {
  await seed(page, ALL)
  await open(page)
  await page.waitForFunction(() => window.__cubeTutorPractice !== undefined)
  // Swap two stickers of different colors (an R corner sticker and an F edge sticker).
  const bad = SOLVED.split('')
  ;[bad[9], bad[19]] = [bad[19], bad[9]]
  await page.evaluate((s) => window.__cubeTutorPractice!.loadCube(s), bad.join(''))
  await page.getByRole('button', { name: 'Solve it' }).click()
  await expect(page.getByRole('alert')).toContainText(/can't be solved by turning/i)
  await expect(page.getByRole('region', { name: /walkthrough/i })).toHaveCount(0)
})
