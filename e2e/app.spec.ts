import { test, expect } from '@playwright/test'

const PROGRESS_KEY = 'cube-tutor/progress/v1'

test('home shows the heading and a CTA that goes to the path', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'Cube Tutor' })).toBeVisible()
  await page.getByRole('link', { name: 'Learn the 3x3' }).click()
  await expect(page).toHaveURL(/#\/path$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('deep link to #/library mounts the library screen', async ({ page }) => {
  await page.goto('./#/library')
  await expect(page.getByRole('heading', { level: 1, name: /library/i })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: /library/i })).toBeVisible()
})

test('unknown hash route shows a friendly not-found with a link home', async ({ page }) => {
  await page.goto('./#/nope/at/all')
  await expect(page.getByRole('heading', { name: /not found/i })).toBeVisible()
  await page.getByRole('link', { name: /home/i }).last().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Cube Tutor' })).toBeVisible()
})

test('cube-type picker: 3x3 enabled, others disabled with a soon badge', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('radio', { name: /3x3/ })).toBeEnabled()
  for (const name of ['2x2', '4x4', 'Pyraminx']) {
    const radio = page.getByRole('radio', { name: new RegExp(name) })
    await expect(radio).toBeDisabled()
    await expect(radio).toHaveAccessibleName(/soon/i)
  }
  await expect(page.getByText(/soon/i)).toHaveCount(3)
})

test('with completed lessons the CTA says Continue', async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({ completedLessons: ['notation-hold'], soundOn: false }))
  }, PROGRESS_KEY)
  await page.goto('./')
  await expect(page.getByRole('link', { name: /continue/i })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Learn the 3x3' })).toHaveCount(0)
})

test('app nav links work', async ({ page }) => {
  await page.goto('./')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await nav.getByRole('link', { name: 'Practice' }).click()
  await expect(page).toHaveURL(/#\/practice$/)
})

test('path screen: seeded progress shows stage 1 as a link and stage 2 locked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({ completedLessons: ['notation-hold', 'notation-moves'], soundOn: false }))
  }, PROGRESS_KEY)
  await page.goto('./#/path')
  const items = page.getByRole('listitem')
  await expect(items).toHaveCount(7)
  await expect(items.nth(1).getByRole('link')).toHaveAttribute('href', '#/learn/cross')
  await expect(items.nth(1)).toContainText('In progress')
  await expect(items.nth(2)).toContainText('Locked')
  await expect(items.nth(2).getByRole('link')).toHaveCount(0)
})
