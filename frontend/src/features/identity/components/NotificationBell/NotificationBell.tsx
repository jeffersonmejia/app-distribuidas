import { useEffect, useRef, useState } from 'react'
import './NotificationBell.css'

// SOLID: SRP - MUESTRA NOTIFICACIONES SIMULADAS EN UN MENU ACCESIBLE DEL CARRIL LATERAL.

interface NotificationItem {
  id: string
  title: string
  meta: string
  unread: boolean
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    title: 'Stock bajo en 3 productos',
    meta: 'Inventario · hace 10 min',
    unread: true,
  },
  {
    id: 'n2',
    title: 'Nueva venta registrada',
    meta: 'Ventas · hace 1 h',
    unread: true,
  },
  {
    id: 'n3',
    title: 'Campaña de temporada activa',
    meta: 'Marketing · hace 3 h',
    unread: false,
  },
]

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const hasUnread = items.some((item) => item.unread)

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return
      }
      setIsOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  function handleToggle() {
    const nextOpen = !isOpen
    setIsOpen(nextOpen)
    if (nextOpen && hasUnread) {
      setItems((current) => current.map((item) => ({ ...item, unread: false })))
    }
  }

  return (
    <div className={`notification-bell${isOpen ? ' notification-bell--open' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        className="notification-bell__trigger"
        aria-label={hasUnread ? 'Notificaciones, hay nuevas' : 'Notificaciones'}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls="notification-bell-panel"
        title="Notificaciones"
        onClick={handleToggle}
      >
        <svg className="notification-bell__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 4a4 4 0 0 0-4 4v2.5l-1.5 2.5v1h11v-1L16 10.5V8a4 4 0 0 0-4-4Zm0 16a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 20Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {hasUnread ? <span className="notification-bell__dot" aria-hidden="true" /> : null}
      </button>

      {isOpen ? (
        <div
          ref={panelRef}
          id="notification-bell-panel"
          className="notification-bell__panel"
          role="menu"
          aria-label="Notificaciones"
        >
          <p className="notification-bell__title">Notificaciones</p>
          <ul className="notification-bell__list">
            {items.map((item) => (
              <li key={item.id} className="notification-bell__item" role="menuitem">
                <span className="notification-bell__item-title">{item.title}</span>
                <span className="notification-bell__item-meta">{item.meta}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
