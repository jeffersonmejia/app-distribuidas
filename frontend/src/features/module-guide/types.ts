// SOLID: ISP — CONTRATOS PARA LAS GUÍAS INTERACTIVAS POR MÓDULO (CONCEPTO → USO → EJEMPLO).

export type GuideStepKind = 'concept' | 'howto' | 'example'

export interface ModuleGuideStep {
  kind: GuideStepKind
  badge: string
  title: string
  body: string
  bullets: string[]
  exampleBox?: {
    label: string
    content: string
  }
}

export interface ModuleGuideDefinition {
  path: string
  moduleName: string
  tagline: string
  steps: ModuleGuideStep[]
}
