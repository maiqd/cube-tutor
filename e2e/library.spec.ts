import { test, expect } from '@playwright/test'

const PROGRESS_KEY = 'cube-tutor/progress/v1'

test('library: finished stage 2 unlocks the right hook, stage 3 stays locked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({ completedLessons: ['first-layer-right-hook'], soundOn: false }))
  }, PROGRESS_KEY)
  await page.goto('./#/library')
  await expect(page.locator('.cube-scene[data-scene-ready]')).toBeAttached()
  const hook = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Right hook' }) })
  await expect(hook.getByText('Learned')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Play Right hook' })).toBeEnabled()
  const edge = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Edge to the right' }) })
  await expect(edge.getByText(/unlock at stage/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /play/i })).toHaveCount(1)
  await page.getByRole('button', { name: 'Play Right hook' }).click()
  await expect(page.getByRole('button', { name: 'Play Right hook' })).toBeEnabled()
})
