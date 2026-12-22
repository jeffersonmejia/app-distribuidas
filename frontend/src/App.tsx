import { useEffect } from 'react'
import { RouterProvider, useRouter } from './app/router'
import { AppLayout, ModuleLayout, PlaceholderPage } from './app/layouts'
import LoginPage from './features/identity/pages/LoginPage'
import { AuthCallbackPage } from './features/identity/pages/AuthCallbackPage'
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
import { StatusPage } from './components/feedback/StatusPage/StatusPage'
import { AppErrorBoundary } from './components/feedback/AppErrorBoundary/AppErrorBoundary'
import { SessionProvider } from './features/identity/context'
import { useSession } from './features/identity/hooks'
import { OnboardingPage } from './features/billing/pages/OnboardingPage'
import { isPathIncludedInPlan } from './features/billing/utils/planAccess'
import { getAuthSession } from './lib/sessionStore'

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
  const { user, isLoading, refreshSession, signOut } = useSession()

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

  if (route.path === '/sesion-expirada') {
    return <StatusPage variant="unauthorized" />
  }

  if (isLoading) {
    return null
  }

  if (!user) {
    return null
  }

  // Primer ingreso: sin empresa activa no se entra al sistema hasta elegir plan, pagar y registrar la empresa.
  if (!user.tenantId) {
    return (
      <OnboardingPage
        userEmail={user.email}
        onCompleted={refreshSession}
        onSignOut={async () => {
          await signOut()
          navigate('/login', { replace: true })
        }}
      />
    )
  }

  // Módulos que el plan contratado no incluye.
  if (!isPathIncludedInPlan(route.path, getAuthSession().permissions)) {
    return (
      <AppLayout currentPath={pathname}>
        <ModuleLayout>
          <Card>
            <EmptyState
              title="Módulo no incluido en tu plan"
              description="Este módulo está disponible en un plan superior. Contacta al administrador de tu empresa para mejorar el plan."
            />
          </Card>
        </ModuleLayout>
      </AppLayout>
    )
  }

  // Si la ruta no está registrada en la tabla de rutas (sin exponer código numérico)
  if (route.path === '*') {
    return (
      <AppLayout currentPath={pathname}>
        <StatusPage variant="not_found" />
      </AppLayout>
    )
  }

  if (route.path === '/no-autorizado') {
    return (
      <AppLayout currentPath={pathname}>
        <StatusPage variant="forbidden" />
      </AppLayout>
    )
  }

  if (route.path === '/solicitud-invalida') {
    return (
      <AppLayout currentPath={pathname}>
        <StatusPage variant="bad_request" />
      </AppLayout>
    )
  }

  if (route.path === '/limite-solicitudes') {
    return (
      <AppLayout currentPath={pathname}>
        <StatusPage variant="rate_limited" />
      </AppLayout>
    )
  }

  if (route.path === '/error') {
    return (
      <AppLayout currentPath={pathname}>
        <StatusPage variant="server_error" />
      </AppLayout>
    )
  }

  if (route.path === '/no-disponible') {
    return (
      <AppLayout currentPath={pathname}>
        <StatusPage variant="service_unavailable" />
      </AppLayout>
    )
  }

  const activePermissions = user.permissions?.length ? user.permissions : getAuthSession().permissions
  const canManageOnboarding = activePermissions.includes('tenancy:onboarding:manage')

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
        canManageOnboarding ? <AdminApprovalsPage /> : <StatusPage variant="forbidden" />
      ) : (
        <ModuleLayout>
          <PlaceholderPage
            title={moduleInfo.title}
            description={moduleInfo.description}
          />
        </ModuleLayout>
      )}
    </AppLayout>
  )
}

function App() {
  return (
    <SessionProvider>
      <RouterProvider>
        <AppErrorBoundary>
          <AppContent />
        </AppErrorBoundary>
        <DemoTourOverlay />
      </RouterProvider>
    </SessionProvider>
  )
}

export default App
