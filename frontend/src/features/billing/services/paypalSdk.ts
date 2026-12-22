// SOLID: SRP — CARGA UNA SOLA VEZ EL SDK JS DE PAYPAL CON EL CLIENT ID PÚBLICO QUE ENTREGA EL BACKEND.

export interface PayPalButtonsActions {
  restart?: () => void
}

export interface PayPalButtonsOptions {
  style?: Record<string, string | number | boolean>
  createOrder: () => Promise<string>
  onApprove: (data: { orderID: string }, actions?: PayPalButtonsActions) => Promise<void>
  onCancel?: () => void
  onError?: (error: unknown) => void
}

export interface PayPalButtonsInstance {
  render: (container: HTMLElement) => Promise<void>
  close?: () => Promise<void>
  isEligible?: () => boolean
}

export interface PayPalNamespace {
  Buttons: (options: PayPalButtonsOptions) => PayPalButtonsInstance
}

declare global {
  interface Window {
    paypal?: PayPalNamespace
  }
}

const SCRIPT_ID = 'paypal-js-sdk'
let loading: Promise<PayPalNamespace> | null = null
let loadedFor: string | null = null

export function loadPayPalSdk(clientId: string, currency: string): Promise<PayPalNamespace> {
  const key = `${clientId}|${currency}`
  if (loading && loadedFor === key) {
    return loading
  }
  loadedFor = key
  loading = new Promise<PayPalNamespace>((resolve, reject) => {
    document.getElementById(SCRIPT_ID)?.remove()
    const params = new URLSearchParams({
      'client-id': clientId,
      currency,
      intent: 'capture',
      components: 'buttons',
      locale: 'es_EC',
    })
    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = `https://www.paypal.com/sdk/js?${params.toString()}`
    script.async = true
    script.onload = () => {
      if (window.paypal) {
        resolve(window.paypal)
      } else {
        reject(new Error('PayPal SDK no disponible'))
      }
    }
    script.onerror = () => {
      loading = null
      loadedFor = null
      reject(new Error('No se pudo cargar PayPal'))
    }
    document.head.appendChild(script)
  })
  return loading
}
