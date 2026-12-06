import { test, expect } from '@playwright/test'

interface ManifestIcon {
  src: string
  sizes?: string
  type?: string
  purpose?: string
}

interface WebAppManifest {
  id?: string
  name?: string
  short_name?: string
  display?: string
  start_url?: string
  scope?: string
  icons?: ManifestIcon[]
}

test('manifest and icons are valid and reachable', async ({ page, request }) => {
  await page.goto('./')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBe('/cube-tutor/manifest.webmanifest')

  const manifestUrl = new URL(href!, page.url()).toString()
  const res = await request.get(manifestUrl)
  expect(res.status()).toBe(200)

  const manifest = (await res.json()) as WebAppManifest
  expect(manifest.name).toBe('Cube Tutor')
  expect(manifest.display).toBe('standalone')
  expect(manifest.start_url).toBe('/cube-tutor/')
  expect(manifest.scope).toBe('/cube-tutor/')

  const icons = manifest.icons ?? []
  expect(icons.some((i) => i.sizes === '192x192')).toBe(true)
  expect(icons.some((i) => i.sizes === '512x512' && i.purpose !== 'maskable')).toBe(true)
  expect(icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true)

  for (const icon of icons) {
    const iconUrl = new URL(icon.src, manifestUrl).toString()
    const iconRes = await request.get(iconUrl)
    expect(iconRes.status(), icon.src).toBe(200)
    expect(iconRes.headers()['content-type'], icon.src).toContain('image/png')
  }
})

test('theme-color meta follows OS dark preference and live theme toggles', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0f1014')

  await page.getByRole('button', { name: 'Switch theme (currently Night Session)' }).click()
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#fff4de')
})

test('service worker registers under /cube-tutor/ scope', async ({ page }) => {
  await page.goto('./')
  const sw = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    const active = reg.active
    if (active && active.state !== 'activated') {
      await new Promise<void>((resolve) => {
        active.addEventListener('statechange', () => {
          if (active.state === 'activated') resolve()
        })
      })
    }
    return { scope: reg.scope, state: reg.active?.state }
  })
  expect(sw.scope).toMatch(/\/cube-tutor\/$/)
  expect(sw.state).toBe('activated')
})

test('app loads a hash route offline after service worker activates', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    const active = reg.active
    if (active && active.state !== 'activated') {
      await new Promise<void>((resolve) => {
        active.addEventListener('statechange', () => {
          if (active.state === 'activated') resolve()
        })
      })
    }
  })
  const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller))
  if (!controlled) {
    await page.reload()
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
  }

  await context.setOffline(true)
  await page.goto('./#/practice')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: /practice/i })).toBeVisible()
  await context.setOffline(false)
})
