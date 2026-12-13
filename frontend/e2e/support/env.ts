// SOLID: SRP — CENTRALIZA LAS VARIABLES EFÍMERAS DEL ENTORNO LOCAL QA-006 SIN SECRETOS DE PRODUCCIÓN.

export interface E2eEnv {
  baseUrl: string
  username: string
  password: string
  searchCustomer: string
  searchProduct: string
}

export function getE2eEnv(): E2eEnv {
  return {
    baseUrl: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173',
    username: process.env.E2E_USERNAME ?? 'admin@erp-local.test',
    password: process.env.E2E_PASSWORD ?? 'ErpLocal2026!',
    searchCustomer: process.env.E2E_CUSTOMER_SEARCH ?? 'Cliente',
    searchProduct: process.env.E2E_PRODUCT_SEARCH ?? 'Producto',
  }
}
