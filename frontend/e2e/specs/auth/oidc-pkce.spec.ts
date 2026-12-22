import { test, expect } from '../../fixtures/auth'

test.describe('QA-006 — Autenticación OIDC Authorization Code + PKCE', () => {
  test('completa login real con Keycloak y mantiene el token solo en memoria', async ({ authenticatedPage }) => {
    await expect(authenticatedPage.getByRole('heading', { level: 1 })).toBeVisible()
    const cookies = await authenticatedPage.context().cookies()
    expect(cookies.some((c) => /access_token|jwt/i.test(c.name))).toBe(false)
  })
})
