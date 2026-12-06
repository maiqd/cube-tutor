import { test, expect, type Page } from '@playwright/test'

// Vietnamese counterpart of practice.spec.ts (acceptance invariants 2-5 in Vietnamese).
test.use({
  storageState: {
    cookies: [],
    origins: [{ origin: 'http://localhost:5173', localStorage: [{ name: 'cube-tutor/locale/v1', value: 'vi' }] }],
  },
})

const PROGRESS_KEY = 'cube-tutor/progress/v1'
const PARTIAL = [
  'notation-hold', 'notation-moves', 'cross-build', 'first-layer-right-hook', 'second-layer-right', 'second-layer-left',
]

async function seed(page: Page, completedLessons: string[]) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [PROGRESS_KEY, JSON.stringify({ completedLessons, soundOn: false })] as const,
  )
}

async function open(page: Page) {
  await page.goto('./#/practice')
  await expect(page.getByRole('heading', { level: 1, name: 'Luyện tập' })).toBeVisible()
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('refresh on #/practice keeps Vietnamese and renders the screen', async ({ page }) => {
  await open(page)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Luyện tập' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
})

test("typo'd scramble: inline Vietnamese error, Solve disabled, app still usable", async ({ page }) => {
  await open(page)
  await page.getByRole('radio', { name: /nhập nước xoay/i }).check()
  await page.getByRole('textbox', { name: /chuỗi xáo trộn của bạn/i }).fill('zzz')
  await expect(page.getByText(/"zzz" không phải là một nước xoay/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Giải khối này' })).toBeDisabled()
  await page.getByRole('navigation', { name: 'Điều hướng chính' }).getByRole('link', { name: 'Lộ trình' }).click()
  await expect(page).toHaveURL(/#\/path$/)
})

test('partial progress: Vietnamese celebration and only the learned stages', async ({ page }) => {
  await seed(page, PARTIAL)
  await open(page)
  await page.getByRole('radio', { name: /^xáo trộn/i }).check()
  await page.getByRole('button', { name: 'Giải khối này' }).click()
  await expect(page.getByRole('status').filter({ hasText: /cố lên nào/ })).toContainText(
    'Bạn đã có thể giải xong hai tầng đầu — cố lên nào!',
  )
  await expect(page.getByRole('region', { name: 'Hướng dẫn giải' }).locator('.ct-step')).toHaveCount(3)
})

test('no learned stages: Vietnamese pointer to the journey, no walkthrough', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Giải khối này' }).click()
  await expect(page.getByRole('link', { name: 'Bắt đầu lộ trình' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Hướng dẫn giải' })).toHaveCount(0)
})

test('reduced motion with empty storage: chooser and app are usable', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('cube-tutor/locale/v1'))
  await page.goto('')
  const chooser = page.getByRole('dialog', { name: 'Choose your language / Chọn ngôn ngữ' })
  await expect(chooser).toBeVisible()
  await page.getByRole('button', { name: 'Tiếng Việt' }).click()
  await expect(chooser).toHaveCount(0)
  await page.getByRole('navigation', { name: 'Điều hướng chính' }).getByRole('link', { name: 'Luyện tập' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Luyện tập' })).toBeVisible()
})

test('an impossible cube shows the friendly Vietnamese message, never a walkthrough', async ({ page }) => {
  await seed(page, PARTIAL)
  await open(page)
  await page.waitForFunction(() => (window as any).__cubeTutorPractice !== undefined)
  const SOLVED = 'YYYYYYYYYOOOOOOOOOGGGGGGGGGWWWWWWWWWRRRRRRRRRBBBBBBBBB'
  const bad = SOLVED.split('')
  ;[bad[9], bad[19]] = [bad[19], bad[9]]
  await page.evaluate((s) => (window as any).__cubeTutorPractice.loadCube(s), bad.join(''))
  await page.getByRole('button', { name: 'Giải khối này' }).click()
  await expect(page.getByRole('alert')).toContainText(/không thể giải bằng cách xoay/i)
  await expect(page.locator('.ct-step')).toHaveCount(0)
})
