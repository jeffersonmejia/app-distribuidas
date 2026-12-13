import { useEffect } from 'react'
import { RouterProvider, useRouter } from './app/router'
import { AppLayout, PlaceholderPage } from './app/layouts'
import LoginPage from './features/identity/pages/LoginPage'
import { AuthCallbackPage } from './features/identity/pages/AuthCallbackPage'
import { OnboardingPage } from './features/onboarding/pages/OnboardingPage'
import { AdminApprovalsPage } from './features/onboarding/pages/AdminApprovalsPage'
import { DemoTourOverlay } from './features/demo-tour'
import { CustomersPage } from './features/crm/pages/CustomersPage'
import { InventoryPage } from './features/inventory/pages/InventoryPage'
import { PosPage } from './features/pos/pages/PosPage'
import { NewSalePage } from './features/pos/pages/NewSalePage'
import { ProjectsPage } from './features/projects/pages'
import { AccountingPage } from './features/accounting/pages'
import { MarketingPage } from './features/marketing/pages'
import { SettingsPage } from './features/settings/pages'
import { DashboardPage } from './features/dashboard/pages'
import { Card } from './components/ui/Card'
import { EmptyState } from './components/feedback/EmptyState'
import { SessionProvider } from './features/identity/context'
import { useSession } from './features/identity/hooks'

//SOLID: SRP — ORQUESTA EL RENDERIZADO DE RUTAS BASE DEL SISTEMA DENTRO O FUERA DE APPLAYOUT.

export const MODULE_DESCRIPTIONS: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Panel general',
    description: 'Resumen operativo y estado general de la organización.',
  },
  '/accounting': {
    title: 'Contabilidad',
    description: 'Cuentas y movimientos contables de la organización.',
  },
  '/crm': {
    title: 'Clientes',
    description: 'Cartera comercial activa y seguimiento de cuentas.',
  },
  '/inventory': {
    title: 'Inventario',
    description: 'Control de productos, existencias y movimientos.',
  },
  '/pos': {
    title: 'Ventas',
    description: 'Flujo de ventas y emisión de comprobantes comerciales.',
  },
  '/pos/new': {
    title: 'Nueva venta',
    description: 'Emisión de comprobante comercial y registro contable en tiempo real.',
  },
  '/projects': {
    title: 'Proyectos',
    description: 'Seguimiento y ejecución de entregables y tareas.',
  },
  '/marketing': {
    title: 'Marketing',
    description: 'Campañas y seguimiento de contactos comerciales.',
  },
  '/settings': {
    title: 'Configuración',
    description: 'Ajustes generales del sistema y preferencias.',
  },
  '/admin': {
    title: 'Administración de cuentas',
    description: 'Aprobación de nuevas organizaciones y pagos en PayPal Sandbox.',
  },
}

export function AppContent() {
  const { pathname, route, navigate } = useRouter()
  const { user, isLoading } = useSession()

  useEffect(() => {
    if (!isLoading && !user && route.path !== '/login' && route.path !== '/auth/callback') {
      navigate('/login', { replace: true })
    } else if (!isLoading && user && !user.tenantId && route.path !== '/onboarding') {
      navigate('/onboarding', { replace: true })
    }
  }, [isLoading, user, route.path, navigate])

  // Rutas que se renderizan fuera del layout (Login, callback OIDC y registro aislado)
  if (route.path === '/login') {
    return <LoginPage />
  }

  if (route.path === '/auth/callback') {
    return <AuthCallbackPage />
  }

  if (isLoading) {
    return null
  }

  if (!user) {
    return null
  }

  if (route.path === '/onboarding' || !user.tenantId) {
    return <OnboardingPage />
  }

  // Si la ruta no está registrada en la tabla de rutas
  if (route.path === '*') {
    return (
      <AppLayout currentPath={pathname}>
        <Card>
          <EmptyState
            title="Página no encontrada"
            description="La ruta solicitada no existe o no se encuentra disponible."
          />
        </Card>
      </AppLayout>
    )
  }

  // Rutas base registradas dentro de AppLayout
  const moduleInfo = MODULE_DESCRIPTIONS[route.path] ?? {
    title: route.label,
    description: `Módulo de ${route.label.toLowerCase()} conforme a arquitectura.`,
  }

  return (
    <AppLayout currentPath={pathname}>
      {route.path === '/' ? (
        <DashboardPage />
      ) : route.path === '/crm' ? (
        <CustomersPage />
      ) : route.path === '/inventory' ? (
        <InventoryPage />
      ) : route.path === '/pos' ? (
        <PosPage />
      ) : route.path === '/pos/new' ? (
        <NewSalePage />
      ) : route.path === '/projects' ? (
        <ProjectsPage />
      ) : route.path === '/accounting' ? (
        <AccountingPage />
      ) : route.path === '/marketing' ? (
        <MarketingPage />
      ) : route.path === '/settings' ? (
        <SettingsPage />
      ) : route.path === '/admin' ? (
        <AdminApprovalsPage />
      ) : (
        <PlaceholderPage
          title={moduleInfo.title}
          description={moduleInfo.description}
        />
      )}
    </AppLayout>
  )
}

function App() {
  return (
    <SessionProvider>
      <RouterProvider>
        <AppContent />
        <DemoTourOverlay />
      </RouterProvider>
    </SessionProvider>
  )
}

export default App
