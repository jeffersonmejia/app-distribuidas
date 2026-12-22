// SOLID: SRP — LECTOR DE VOZ TIPO TALKBACK CON WEB SPEECH API (COMPATIBLE CON CHROMIUM/STRICTMODE).

let enabled = false
let rate = 1
let installed = false
let speakTimer: number | null = null

function getSpeech(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  return window.speechSynthesis
}

function pickSpanishVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  try {
    const voices = synth.getVoices()
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('es-ec')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('es-419')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('es-mx')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('es')) ??
      null
    )
  } catch {
    return null
  }
}

export function stopSpeaking(): void {
  if (speakTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(speakTimer)
    speakTimer = null
  }
  const synth = getSpeech()
  if (synth) {
    try {
      synth.cancel()
    } catch {
      // Ignorar errores de navegador
    }
  }
}

export function speakText(text: string, onEnd?: () => void): void {
  const clean = text.trim()
  if (!clean) {
    onEnd?.()
    return
  }
  const synth = getSpeech()
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    onEnd?.()
    return
  }

  stopSpeaking()

  const runSpeak = () => {
    speakTimer = null
    try {
      synth.resume()
      const utterance = new SpeechSynthesisUtterance(clean)
      utterance.lang = 'es-ES'
      utterance.rate = rate
      utterance.volume = 1
      const voice = pickSpanishVoice(synth)
      if (voice) {
        utterance.voice = voice
        utterance.lang = voice.lang
      }
      if (onEnd) {
        utterance.onend = onEnd
      }
      synth.speak(utterance)
    } catch {
      onEnd?.()
    }
  }

  if (typeof window !== 'undefined') {
    speakTimer = window.setTimeout(runSpeak, 60)
  } else {
    runSpeak()
  }
}

function describeElement(el: HTMLElement): string | null {
  const target = el.closest<HTMLElement>(
    'button, a, [role="tab"], [role="switch"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], input, select, textarea, h1, h2, h3',
  )
  if (!target) return null

  const label =
    target.getAttribute('aria-label') ||
    target.getAttribute('title') ||
    (target instanceof HTMLInputElement ? target.placeholder || target.value : '') ||
    target.textContent?.replace(/\s+/g, ' ').trim() ||
    ''

  if (!label) return null

  const tag = target.tagName.toLowerCase()
  const role = target.getAttribute('role')
  if (role === 'switch') {
    const state = target.getAttribute('aria-checked') === 'true' ? 'activado' : 'desactivado'
    return `Interruptor ${label}, ${state}`
  }
  if (role === 'tab') return `Pestaña ${label}`
  if (tag === 'button') return `Botón ${label}`
  if (tag === 'a') return `Enlace ${label}`
  if (tag === 'input' || tag === 'select' || tag === 'textarea') return `Campo ${label}`
  return label
}

function handleInteraction(event: Event): void {
  if (!enabled) return
  const target = event.target
  if (!(target instanceof HTMLElement)) return
  const description = describeElement(target)
  if (description) {
    speakText(description)
  }
}

function ensureListeners(): void {
  if (installed || typeof document === 'undefined') return
  installed = true
  document.addEventListener('focusin', handleInteraction, true)
  document.addEventListener('click', handleInteraction, true)
}

export function configureTalkback(nextEnabled: boolean, nextRate: number): void {
  ensureListeners()
  const wasEnabled = enabled
  enabled = nextEnabled
  rate = Number.isFinite(nextRate) ? Math.min(1.5, Math.max(0.7, nextRate)) : 1

  if (!enabled) {
    stopSpeaking()
  } else if (!wasEnabled) {
    speakText('Modo voz TalkBack activado. Toca o navega cualquier botón para escucharlo.')
  }
}

export function readCurrentScreen(): void {
  if (typeof document === 'undefined') return
  const main = document.querySelector('main')
  const heading = main?.querySelector('h1, h2')?.textContent?.trim()
  const description = main?.querySelector('.compact-module-header__description, .page-header__description')?.textContent?.trim()
  const text = [heading, description].filter(Boolean).join('. ')
  speakText(text || 'Pantalla principal del sistema.')
}
