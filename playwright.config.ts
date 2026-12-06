import { defineConfig, devices } from '@playwright/test'

// Port is pinned in vite.config.ts (server.port 5173, strictPort) so this URL
// and the real dev server always agree.
export default defineConfig({
  testDir: './e2e',
  testIgnore: ['src/**', '**/pwa.spec.ts'],
  use: {
    baseURL: 'http://localhost:5173/cube-tutor/',
    // Pin English so the first-visit language chooser never shows, and pre-dismiss the walkthrough tours (e2e/tour.spec.ts overrides this); e2e/language.spec.ts overrides this.
    storageState: {
      cookies: [],
      origins: [{ origin: 'http://localhost:5173', localStorage: [{ name: 'cube-tutor/locale/v1', value: 'en' }, { name: 'cube-tutor/tour/v1', value: '{"home":true,"practice":true}' }] }],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173/cube-tutor/',
    reuseExistingServer: !process.env.CI,
  },
})
