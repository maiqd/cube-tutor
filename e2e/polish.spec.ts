import { test, expect, type Page } from '@playwright/test'

const THEMES = ['toybox', 'night'] as const
const THEME_KEY = 'cube-tutor/theme/v1'
const ROUTES = ['./', './#/path', './#/learn/first-layer', './#/practice', './#/library']

async function setTheme(page: Page, theme: string) {
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [THEME_KEY, theme] as const)
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

for (const theme of THEMES) {
  test.describe(`phone 375x667, ${theme}`, () => {
    test.use({ viewport: { width: 375, height: 667 } })

    test('no horizontal overflow on home, path, lesson, practice, library', async ({ page }) => {
      await setTheme(page, theme)
      for (const route of ROUTES) {
        await page.goto(route)
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        expect(await overflow(page), route).toBeLessThanOrEqual(0)
      }
    })
  })
}

test('keyboard tab order walks home → path → lesson', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'Cube Tutor' })).toBeVisible()
  const focused = () => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '')
  const order: string[] = []
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab')
    order.push(await focused())
    if (/learn the 3x3|continue/i.test(order.at(-1)!)) break
  }
  // Skip link, then the brand (home) link, then the main nav, then the theme, sound and language toggles, then the page's own call to action.
  expect(order.slice(0, 9)).toEqual(['Skip to content', 'Cube Tutor', 'Home', 'Path', 'Practice', 'Library', expect.stringMatching(/^Theme: /), 'Sound off', expect.stringMatching(/^Tiếng Việt/)])
  expect(order.at(-1)).toMatch(/learn the 3x3/i)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Your learning path' })).toBeVisible()
  // Route change moves focus into the new screen, so the next Tab lands on its first stage link.
  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).toContainText('Meet the cube')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Your learning path')
  await expect(page.locator('.ct-lesson')).toBeVisible()
})

test('focus-visible outline is present on keyboard focus', async ({ page }) => {
  await page.goto('./')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const style = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement!)
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }
  })
  expect(style.style).not.toBe('none')
  expect(style.width).toBeGreaterThanOrEqual(2)
})

test('theme toggle: label shows the theme, switches data-theme and the scene background, persists across reload', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'toybox')
  await expect(page.locator('.cube-scene')).toHaveAttribute('data-scene-bg', '#fff4de')
  await page.getByRole('button', { name: 'Switch theme (currently Toy Box)' }).click()
  await expect(page.getByRole('button', { name: 'Switch theme (currently Night Session)' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await expect(page.locator('.cube-scene')).toHaveAttribute('data-scene-bg', '#0f1014')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
})

test('follows prefers-color-scheme: dark when nothing is stored', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
})

test('sound toggle is labelled and exposes its pressed state', async ({ page }) => {
  await page.goto('./')
  const sound = page.getByRole('button', { name: 'Sound' })
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
})

test('reduced motion: a queued twist applies at once and the app is usable', async ({ page }) => {
  await page.goto('./#/library')
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  await page.evaluate(() => window.__cubeTutor!.enqueue([{ face: 'R', turn: '' }]))
  await expect.poll(() => page.evaluate(() => window.__cubeTutor!.cube)).not.toBe('YYYYYYYYYOOOOOOOOOGGGGGGGGGWWWWWWWWWRRRRRRRRRBBBBBBBBB')
})

