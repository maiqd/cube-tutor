import { defineConfig, devices } from '@playwright/test'

// Port is pinned in vite.config.ts (server.port 5173, strictPort) so this URL
// and the real dev server always agree.
export default defineConfig({
  testDir: './e2e',
  testIgnore: ['src/**'],
  use: {
    baseURL: 'http://localhost:5173/cube-tutor/',
    // Pin English so the first-visit language chooser never shows; e2e/language.spec.ts overrides this.
    storageState: {
      cookies: [],
      origins: [{ origin: 'http://localhost:5173', localStorage: [{ name: 'cube-tutor/locale/v1', value: 'en' }] }],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173/cube-tutor/',
    reuseExistingServer: !process.env.CI,
  },
})
