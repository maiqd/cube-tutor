import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('deep link to #/learn/first-layer renders the stage with a live scene, and survives reload', async ({ page }) => {
  await page.goto('./#/learn/first-layer')
  await expect(page.getByRole('heading', { level: 1, name: 'First-layer corners' })).toBeVisible()
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  await expect(page.getByRole('list', { name: /right hook moves/i }).getByRole('listitem')).toHaveCount(4)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'First-layer corners' })).toBeVisible()
})

test('Try-it by keyboard: a trailing plain move still pending when Check is clicked counts', async ({ page }) => {
  // second-layer-right ends in a plain F, which the key buffer holds until the next key or a click.
  await page.goto('./#/learn/second-layer')
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  await page.getByRole('button', { name: 'Try it yourself' }).click()
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  for (const key of ['u', 'r', 'u', "'", 'r', "'", 'u', "'", 'f', "'", 'u', 'f']) await page.keyboard.press(key)
  await page.getByRole('button', { name: 'Check my answer' }).click()
  await expect(page.getByRole('status').filter({ hasText: /you did it/i })).toContainText(/you did it/i)
})
