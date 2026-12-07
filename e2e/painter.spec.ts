import { test, expect, type Page } from '@playwright/test'
import { engine3x3, SOLVED_3x3 } from '../src/core/cube/cube3'
import { parseNotation } from '../src/core/cube/moves'

const PROGRESS_KEY = 'cube-tutor/progress/v1'
const ALL_LESSONS = [
  'notation-hold', 'notation-moves', 'cross-build', 'first-layer-right-hook', 'second-layer-right', 'second-layer-left',
  'yellow-cross-cases', 'orient-corners-sune', 'orient-corners-mirror', 'permute-corners-cycle', 'permute-corners-edges',
]
const FACES = ['Top', 'Right', 'Front', 'Bottom', 'Left', 'Back']
const COLORS: Record<string, string> = { Y: 'Yellow', O: 'Orange', G: 'Green', W: 'White', R: 'Red', B: 'Blue' }
const scrambled = engine3x3.applyMoves(SOLVED_3x3, parseNotation("R U F' D2 L B' U2"))

async function openPainter(page: Page) {
  test.setTimeout(90_000) // painting 48 stickers is ~100 clicks; leave headroom for parallel workers
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [PROGRESS_KEY, JSON.stringify({ completedLessons: ALL_LESSONS, soundOn: false })] as const,
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/practice')
  await page.getByRole('radio', { name: 'Paint it' }).check()
}

async function paint(page: Page, state: string) {
  let current = ''
  for (let i = 0; i < 54; i++) {
    if (i % 9 === 4) continue
    const k = i % 9
    if (state[i] !== current) {
      current = state[i]
      await page.getByRole('radio', { name: COLORS[current], exact: true }).click()
    }
    await page
      .getByRole('button', { name: new RegExp(`^${FACES[Math.floor(i / 9)]}, row ${Math.floor(k / 3) + 1}, column ${(k % 3) + 1}:`) })
      .click()
  }
}

test('Paint it: Solve is disabled until the net is complete', async ({ page }) => {
  await openPainter(page)
  await expect(page.getByRole('button', { name: 'Solve it' })).toBeDisabled()
  await expect(page.getByText('48 stickers left to paint.')).toBeVisible()
})

test('Paint it: a painted scramble is solved with the learned stages', async ({ page }) => {
  await openPainter(page)
  await paint(page, scrambled)
  await expect(page.getByText(/ready to solve/i)).toBeVisible()
  await page.getByRole('button', { name: 'Solve it' }).click()
  await expect(page.getByRole('region', { name: 'Walkthrough' })).toBeVisible()
})

test('Paint it: an impossible cube shows the validator message and cannot be solved', async ({ page }) => {
  await openPainter(page)
  const s = SOLVED_3x3.split('')
  ;[s[9], s[19]] = [s[19], s[9]]
  await paint(page, s.join(''))
  await expect(page.locator('.ct-painter [role="status"]')).toContainText(/real cube/i)
  await expect(page.getByRole('button', { name: 'Solve it' })).toBeDisabled()
})

test('Paint it: camera scanning is locked as coming soon', async ({ page }) => {
  await openPainter(page)
  await expect(page.getByRole('button', { name: 'Scan with camera' })).toBeDisabled()
  await expect(page.getByText('Coming soon')).toBeVisible()
})
