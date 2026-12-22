import { defineConfig, devices } from '@playwright/test'

// SOLID: SRP — CONFIGURA PLAYWRIGHT AUTÓNOMO QUE LEVANTA VITE EN MODO AUTO-PRUEBA Y VERIFICA TODOS LOS MÓDULOS.
export default defineConfig({
  testDir: './e2e/self-test',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-self-test' }]],
  use: {
    baseURL: 'http://127.0.0.1:4174',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      ...process.env,
      VITE_DATA_SOURCE: 'mock',
      VITE_ENABLE_DEMO_TOUR: 'true',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
