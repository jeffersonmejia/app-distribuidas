// SOLID: ISP — CONTRATOS DE LA GUÍA INTERACTIVA ESTILO TOUR POR MÓDULO.

export interface ModuleGuideStep {
  id: string
  phase: 'Concepto' | 'Cómo usarlo' | 'Ejemplo'
  title: string
  summary: string
  targetSelector: string
}

export interface ModuleGuideDefinition {
  path: string
  moduleName: string
  steps: ModuleGuideStep[]
}
