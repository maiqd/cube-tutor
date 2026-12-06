import { defineConfig, devices } from '@playwright/test'

// Serves the production build from dist/ so service worker registration and offline caching can be tested.
export default defineConfig({
  testDir: './e2e',
  testMatch: /pwa\.spec\.ts/,
  use: {
    baseURL: 'http://localhost:4173/cube-tutor/',
    storageState: {
      cookies: [],
      origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'cube-tutor/locale/v1', value: 'en' }, { name: 'cube-tutor/tour/v1', value: '{"home":true,"practice":true}' }] }],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/cube-tutor/',
    reuseExistingServer: !process.env.CI,
  },
})
