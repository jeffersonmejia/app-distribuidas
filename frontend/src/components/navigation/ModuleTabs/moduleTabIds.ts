//SOLID: SRP — GENERA IDENTIFICADORES CONSISTENTES ENTRE PESTAÑAS Y PANELES PARA ACCESIBILIDAD ARIA.

export function getModuleTabId(prefix: string, tabId: string): string {
  return `${prefix}-tab-${tabId}`
}

export function getModulePanelId(prefix: string, tabId: string): string {
  return `${prefix}-panel-${tabId}`
}
