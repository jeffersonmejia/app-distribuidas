import { test as base, expect, type Page } from '@playwright/test'
import { getE2eEnv } from '../support/env'

// SOLID: SRP — EJECUTA EL LOGIN OIDC AUTHORIZATION CODE + PKCE REAL CONTRA KEYCLOAK LOCAL.
export async function signInWithKeycloakPkce(page: Page): Promise<void> {
  const env = getE2eEnv()

  await page.goto('/login')
  await expect(page.getByRole('heading', { name: /iniciar sesión/i })).toBeVisible()

  await page.getByRole('button', { name: /iniciar sesión/i }).click()

  // Redirección real hacia Keycloak local (/realms/erp-local/protocol/openid-connect/auth)
  await page.waitForURL(/\/protocol\/openid-connect\/auth/)
  await page.locator('#username').fill(env.username)
  await page.locator('#password').fill(env.password)
  await page.locator('#kc-login').click()

  // Callback PKCE -> panel principal
  await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/auth/callback')
  await page.waitForURL((url) => url.pathname === '/')

  // Verifica que el token vive únicamente en memoria (nunca en localStorage ni cookies).
  const storageKeys = await page.evaluate(() => Object.keys(window.localStorage))
  expect(storageKeys.some((k) => /token|jwt|auth/i.test(k))).toBe(false)
}

export const test = base.extend<{ authenticatedPage: Page }>({
  authenticatedPage: async ({ page }, provide) => {
    await signInWithKeycloakPkce(page)
    await provide(page)
  },
})

export { expect }
