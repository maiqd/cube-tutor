import { expect, test } from '@playwright/test'

// No locale (the chooser must show) but the walkthrough tours are pre-dismissed.
test.use({
  storageState: {
    cookies: [],
    origins: [{ origin: 'http://localhost:5173', localStorage: [{ name: 'cube-tutor/tour/v1', value: '{"home":true,"practice":true}' }] }],
  },
})

const chooser = (page: import('@playwright/test').Page) => page.getByRole('dialog', { name: 'Choose your language / Chọn ngôn ngữ' })

test('first visit: choose Vietnamese, persists across reload, switch flips back', async ({ page }) => {
  await page.goto('')
  await expect(chooser(page)).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await page.getByRole('button', { name: 'Tiếng Việt' }).click()
  await expect(page.getByRole('link', { name: 'Trang chủ' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  await page.reload()
  await expect(chooser(page)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Trang chủ' })).toBeVisible()
  await page.getByRole('button', { name: 'Chuyển ngôn ngữ sang English (EN)' }).click()
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('a deep link on first visit lands on the lesson after choosing', async ({ page }) => {
  await page.goto('#/learn/cross')
  await expect(chooser(page)).toBeVisible()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page).toHaveURL(/#\/learn\/cross$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/cross/i)
})

test('storage that throws: chooser shows, choice works, no console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('denied') }
    Storage.prototype.setItem = () => { throw new Error('denied') }
  })
  await page.goto('')
  await expect(chooser(page)).toBeVisible()
  await page.getByRole('button', { name: 'Tiếng Việt' }).click()
  const nav = page.getByRole('navigation', { name: 'Điều hướng chính' })
  await expect(nav.getByRole('link', { name: 'Luyện tập' })).toBeVisible()
  await nav.getByRole('link', { name: 'Lộ trình' }).click()
  await expect(page).toHaveURL(/#\/path$/)
  expect(errors).toEqual([])
})

test('a garbage stored value shows the chooser', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cube-tutor/locale/v1', 'klingon'))
  await page.goto('')
  await expect(chooser(page)).toBeVisible()
})

test('375px wide in Vietnamese: no horizontal scroll, switch reachable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto('')
  await page.getByRole('button', { name: 'Tiếng Việt' }).click()
  const sw = page.getByRole('button', { name: 'Chuyển ngôn ngữ sang English (EN)' })
  await expect(sw).toBeVisible()
  expect(await sw.evaluate((el) => (el as HTMLElement).innerText)).toBe('EN')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await sw.click()
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible()
})

test('choosing a language moves focus to main; a stored locale load does not', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('#main')).toBeFocused()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible()
  await expect(page.locator('#main')).not.toBeFocused()
})
