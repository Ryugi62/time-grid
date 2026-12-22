import { defineConfig } from '@playwright/test'

const url = 'http://127.0.0.1:4179'

export default defineConfig({
  testDir: 'tests/journeys',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { baseURL: url },
  webServer: { command: 'npx vite preview --host 127.0.0.1 --port 4179 --strictPort', url },
  projects: [
    { name: '1440', use: { viewport: { width: 1440, height: 900 } } },
    { name: '768', use: { viewport: { width: 768, height: 1024 } } },
    { name: '390', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
})
