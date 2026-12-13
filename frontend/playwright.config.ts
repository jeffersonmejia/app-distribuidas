import { defineConfig, devices } from '@playwright/test'

// SOLID: SRP — CONFIGURA PLAYWRIGHT E2E DE FORMA AISLADA A VITEST PARA EJECUCIÓN LOCAL EN CHROMIUM.
export default defineConfig({
  testDir: './e2e/specs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
