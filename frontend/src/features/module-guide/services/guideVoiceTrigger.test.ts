import { describe, expect, it } from 'vitest'
import { containsGuideWakeWord, detectGuideVoiceCommand } from './guideVoiceTrigger'

describe('guideVoiceTrigger', () => {
  it('detecta la palabra clave "guía" y los comandos "cerrar" y "repetir"', () => {
    expect(containsGuideWakeWord('guía')).toBe(true)
    expect(containsGuideWakeWord('oye abre la guia por favor')).toBe(true)
    expect(containsGuideWakeWord('abrir ventas')).toBe(false)

    expect(detectGuideVoiceCommand('guía')).toBe('open')
    expect(detectGuideVoiceCommand('por favor cerrar')).toBe('close')
    expect(detectGuideVoiceCommand('quiero repetir')).toBe('repeat')
    expect(detectGuideVoiceCommand('hola mundo')).toBeNull()
  })
})
