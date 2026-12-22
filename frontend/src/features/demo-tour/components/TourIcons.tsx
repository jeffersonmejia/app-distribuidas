// SOLID: SRP — ICONOGRAFÍA VECTORIAL COMPACTA PARA LOS MODALES DEL TOUR AUTOMÁTICO.

import type { TechBadge, TourIconName } from '../types/tour'

export function TechMiniIcon({ icon }: { icon: TechBadge['icon'] }) {
  switch (icon) {
    case 'postgres':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <ellipse cx="12" cy="6" rx="7" ry="3" stroke="currentColor" strokeWidth="1.9" />
          <path d="M5 6v12c0 1.66 3.13 3 7 3s7-1.34 7-3V6M5 12c0 1.66 3.13 3 7 3s7-1.34 7-3" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      )
    case 'keycloak':
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="12" cy="11" r="2" fill="currentColor" />
          <path d="M12 13v2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'react':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2" fill="currentColor" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" stroke="currentColor" strokeWidth="1.6" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" stroke="currentColor" strokeWidth="1.6" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )
    case 'vite':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M13 2 4.5 13h6.5l-1 9L19.5 11H13l0-9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      )
    case 'ts':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 10h5m-2.5 0v6.5M14.5 14.8c.4.8 1.2 1.2 2.1 1.2 1 0 1.7-.5 1.7-1.3 0-.8-.6-1.1-1.6-1.4-.9-.2-1.7-.6-1.7-1.5 0-.8.7-1.4 1.6-1.4.8 0 1.4.3 1.8.9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      )
    case 'spring':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M19.5 4.5C12 4.5 5.5 9 5.5 16.5c0 1.2.2 2.2.5 3 7.5 0 13.5-5.2 13.5-15Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6 19.5C9.5 15.5 13 13 17 10.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    case 'azure':
    case 'docker':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6.5 19h11a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 7.6 9.5 3.5 3.5 0 0 0 6.5 19Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
        </svg>
      )
    case 'paypal':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      )
    case 'chart':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 19h16M7 16v-5M12 16V8M17 16v-8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      )
    case 'java':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4Zm11 1h2a2 2 0 0 1 0 4h-2M8 6.5c0-1 1-1.5 1-2.5M12 6.5c0-1 1-1.5 1-2.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
  }
}

export function TourStepIcon({ name }: { name: TourIconName }) {
  switch (name) {
    case 'key':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="8" cy="15" r="4" stroke="currentColor" strokeWidth="1.8" />
          <path d="M11 12 20 3m-3 3 2.5 2.5M14.5 8.5 17 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'sidebar':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9 4v16" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      )
    case 'dashboard':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      )
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="m9.2 12.2 1.9 1.9 3.8-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'users':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="9.5" cy="8" r="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M20.5 19v-1a4 4 0 0 0-3-3.87" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'inventory':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M3.27 6.96 12 12l8.73-5.04M12 22V12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'pos':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7 3h10a2 2 0 0 1 2 2v16l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M8.5 8h7M8.5 12h7M8.5 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'accounting':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 9.5 12 4l9 5.5H3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3 17.5h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'projects':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7.5 8v8M12 8v5M16.5 8v7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'marketing':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m3 11 14-6v14L3 13v-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M17 9a3 3 0 0 1 0 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'settings':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M19 12a7 7 0 0 0-.1-1l2.1-1.6-1.5-2.6-2.5 1a7.2 7.2 0 0 0-1.7-1l-.4-2.6h-3l-.4 2.6c-.6.2-1.2.6-1.7 1l-2.5-1-1.5 2.6L5.1 11a7 7 0 0 0 0 2l-2.1 1.6 1.5 2.6 2.5-1c.5.4 1.1.8 1.7 1l.4 2.6h3l.4-2.6c.6-.2 1.2-.6 1.7-1l2.5 1 1.5-2.6L18.9 13c.1-.3.1-.7.1-1Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      )
    case 'role':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="9" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 19.5a6 6 0 0 1 12 0M16 11l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'check':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path d="m8.5 12.2 2.4 2.4 4.6-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'sparkles':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      )
  }
}
