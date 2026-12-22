import { describe, expect, it } from 'vitest'
import { containsGuideWakeWord } from './guideVoiceTrigger'

describe('guideVoiceTrigger', () => {
  it('detecta la palabra clave "guía" con o sin tilde y en frases naturales', () => {
    expect(containsGuideWakeWord('guía')).toBe(true)
    expect(containsGuideWakeWord('oye abre la guia por favor')).toBe(true)
    expect(containsGuideWakeWord('GUÍA')).toBe(true)
    expect(containsGuideWakeWord('abrir ventas')).toBe(false)
  })
})
