import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NotificationBell, type NotificationItem } from './NotificationBell'

describe('NotificationBell', () => {
  it('no muestra punto rojo con lista vacía y muestra estado vacío al abrir', async () => {
    const user = userEvent.setup()
    render(<NotificationBell />)

    const trigger = screen.getByRole('button', { name: 'Notificaciones' })
    expect(trigger.querySelector('.notification-bell__dot')).not.toBeInTheDocument()

    await user.click(trigger)
    expect(screen.getByRole('menu', { name: 'Notificaciones' })).toBeInTheDocument()
    expect(screen.getByText('Sin notificaciones nuevas')).toBeInTheDocument()
  })

  it('muestra punto rojo cuando hay notificaciones no leídas y lo limpia al abrir', async () => {
    const user = userEvent.setup()
    const items: NotificationItem[] = [
      {
        id: 'noti-1',
        title: 'Factura emitida al SRI',
        meta: 'Ventas · recién',
        unread: true,
      },
      {
        id: 'noti-2',
        title: 'Cierre diario completado',
        meta: 'Contabilidad · ayer',
        unread: false,
      },
    ]

    render(<NotificationBell notifications={items} />)

    const trigger = screen.getByRole('button', { name: 'Notificaciones, 1 sin leer' })
    expect(trigger.querySelector('.notification-bell__dot')).toBeInTheDocument()

    await user.click(trigger)
    expect(screen.getAllByRole('menuitem')).toHaveLength(2)
    expect(screen.getByText('Factura emitida al SRI')).toBeInTheDocument()
    expect(trigger.querySelector('.notification-bell__dot')).not.toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-label', 'Notificaciones')
  })
})
