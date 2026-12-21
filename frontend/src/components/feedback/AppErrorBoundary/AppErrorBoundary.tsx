// SOLID: SRP — CAPTURA ERRORES INESPERADOS EN TIEMPO DE EJECUCIÓN SIN EXPONER CÓDIGOS NI TRAZAS.

import { Component, type ErrorInfo, type ReactNode } from 'react'
import { StatusPage } from '../StatusPage/StatusPage'

interface AppErrorBoundaryProps {
  children: ReactNode
}

interface AppErrorBoundaryState {
  hasError: boolean
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intencionalmente no exponemos trazas ni detalles técnicos al usuario final.
  }

  private handleReset = () => {
    this.setState({ hasError: false })
  }

  override render() {
    if (this.state.hasError) {
      return <StatusPage variant="server_error" onRetry={this.handleReset} />
    }
    return this.props.children
  }
}
