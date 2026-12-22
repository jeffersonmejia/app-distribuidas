import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OnboardingPage } from './OnboardingPage'
import { BillingMockRepository } from '../services/billingMock'
import type { PayPalButtonsOptions, PayPalNamespace } from '../services/paypalSdk'
import type { OnboardingStatus } from '../types/billing'

// SOLID: SRP — VERIFICA QUE EL PRIMER INGRESO EXIJA PLAN, PAGO Y DATOS DE EMPRESA ANTES DE ENTRAR AL SISTEMA.

async function fillCompany(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nombre de la empresa'), 'Andina Importaciones S.A.')
  await user.type(screen.getByLabelText('RUC (13 dígitos)'), '1790012345001999')
  await user.type(screen.getByLabelText('Nombre del responsable'), 'Ana Pérez')
  await user.type(screen.getByLabelText('Teléfono (máx. 10 dígitos)'), '099123456789')
  await user.selectOptions(screen.getByLabelText('Provincia'), 'Pichincha')
  await user.selectOptions(screen.getByLabelText('Ciudad'), 'Quito')
  await user.type(screen.getByLabelText('Dirección'), 'Av. Amazonas N24-03')
  await user.click(screen.getByLabelText('He leído y acepto los Términos y Condiciones de uso de Nexo ERP.'))
}

describe('OnboardingPage', () => {
  afterEach(() => {
    window.sessionStorage.clear()
  })

  it('muestra los tres planes con promo navideña y no permite continuar sin elegir uno', async () => {
    render(<OnboardingPage repository={new BillingMockRepository()} onCompleted={vi.fn()} onSignOut={vi.fn()} />)

    expect(await screen.findByRole('radio', { name: 'Básico' })).toBeInTheDocument()
    expect(screen.getByText(/Especial de Navidad/)).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Continuar al pago' })).toBeDisabled()
  })

  it('recorre plan → pago → empresa y solo entonces completa el registro', async () => {
    const user = userEvent.setup()
    const repository = new BillingMockRepository()
    const registerSpy = vi.spyOn(repository, 'registerCompany')
    const onCompleted = vi.fn()
    render(
      <OnboardingPage
        repository={repository}
        userEmail="ana@empresa.ec"
        onCompleted={onCompleted}
        onSignOut={vi.fn()}
      />,
    )

    await user.click(await screen.findByRole('radio', { name: 'Profesional' }))
    await user.click(screen.getByRole('button', { name: 'Continuar al pago' }))
    expect(screen.getByText('Pago del plan Profesional')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Simular pago aprobado' }))
    expect(await screen.findByText('Datos de tu empresa')).toBeInTheDocument()
    expect(screen.getByLabelText('Correo de contacto')).toHaveValue('ana@empresa.ec')

    await user.click(screen.getByRole('button', { name: 'Crear mi empresa' }))
    expect(screen.getByText('Ingresa el nombre de la empresa.')).toBeInTheDocument()
    expect(registerSpy).not.toHaveBeenCalled()

    await fillCompany(user)
    await user.click(screen.getByRole('button', { name: 'Crear mi empresa' }))

    await waitFor(() => expect(onCompleted).toHaveBeenCalledTimes(1))
    expect(registerSpy).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        companyName: 'Andina Importaciones S.A.',
        taxId: '1790012345001',
        contactPhone: '0991234567',
        province: 'Pichincha',
        city: 'Quito',
        country: 'EC',
        acceptedTerms: true,
      }),
    )
  })

  it('retoma en los datos de empresa si el pago ya estaba confirmado', async () => {
    const repository = new BillingMockRepository()
    const checkout = await repository.startCheckout('BASICO')
    await repository.captureCheckout(checkout.id)

    render(<OnboardingPage repository={repository} onCompleted={vi.fn()} onSignOut={vi.fn()} />)

    expect(await screen.findByText('Datos de tu empresa')).toBeInTheDocument()
    expect(screen.getByText(/Tu plan Básico está pagado/)).toBeInTheDocument()
  })

  it('usa los botones de PayPal y captura el pago en el backend', async () => {
    const user = userEvent.setup()
    const repository = new BillingMockRepository()
    const configured: OnboardingStatus = {
      ...(await repository.getStatus()),
      payment: { provider: 'PAYPAL', configured: true, clientId: 'sb-client', environment: 'sandbox', currency: 'USD' },
    }
    vi.spyOn(repository, 'getStatus').mockResolvedValueOnce(configured)
    const captureSpy = vi.spyOn(repository, 'captureCheckout')
    let options: PayPalButtonsOptions | null = null
    const paypal: PayPalNamespace = {
      Buttons: (buttonOptions) => {
        options = buttonOptions
        return { render: async () => undefined }
      },
    }
    const loadPayPal = vi.fn().mockResolvedValue(paypal)

    render(<OnboardingPage repository={repository} loadPayPal={loadPayPal} onCompleted={vi.fn()} onSignOut={vi.fn()} />)
    await user.click(await screen.findByRole('radio', { name: 'Empresarial' }))
    await user.click(screen.getByRole('button', { name: 'Continuar al pago' }))

    await waitFor(() => expect(loadPayPal).toHaveBeenCalledWith('sb-client', 'USD'))
    await waitFor(() => expect(options).not.toBeNull())
    const orderId = await options!.createOrder()
    expect(orderId).toBe('MOCK-ORDER')
    await options!.onApprove({ orderID: orderId })

    expect(await screen.findByText('Datos de tu empresa')).toBeInTheDocument()
    expect(captureSpy).toHaveBeenCalledTimes(1)
  })

  it('sale del registro cuando el actor ya tiene empresa', async () => {
    const repository = new BillingMockRepository()
    vi.spyOn(repository, 'getStatus').mockResolvedValue({
      ...(await repository.getStatus()),
      step: 'COMPLETED',
    })
    const onCompleted = vi.fn()

    render(<OnboardingPage repository={repository} onCompleted={onCompleted} onSignOut={vi.fn()} />)

    await waitFor(() => expect(onCompleted).toHaveBeenCalled())
  })

  it('permite cerrar sesión durante el registro', async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()
    render(<OnboardingPage repository={new BillingMockRepository()} onCompleted={vi.fn()} onSignOut={onSignOut} />)

    await user.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))

    expect(onSignOut).toHaveBeenCalled()
  })

  it('persiste el pago confirmado al recargar y bloquea volver a pagar', async () => {
    window.sessionStorage.setItem(
      'erp.billing.paid_checkout',
      JSON.stringify({
        id: 'chk-persisted-1',
        planCode: 'PROFESIONAL',
        amount: 39,
        currency: 'USD',
        status: 'PAID',
        providerOrderId: 'ORD-1',
      }),
    )

    render(<OnboardingPage repository={new BillingMockRepository()} onCompleted={vi.fn()} onSignOut={vi.fn()} />)

    expect(await screen.findByText('Datos de tu empresa')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Simular pago aprobado' })).not.toBeInTheDocument()
  })
})
