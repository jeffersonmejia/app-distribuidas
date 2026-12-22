// SOLID: SRP — ESCUCHA LA PALABRA CLAVE "GUÍA" CON WEB SPEECH RECOGNITION PARA ACTIVAR LA GUÍA POR VOZ.

interface SpeechRecognitionAlternativeLike {
  transcript?: string
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null
}

export function isVoiceRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null
}

function normalizeTranscript(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export type GuideVoiceCommand = 'open' | 'close' | 'repeat'

export function containsGuideWakeWord(transcript: string): boolean {
  const normalized = normalizeTranscript(transcript)
  return /\bguia\b/.test(normalized)
}

export function detectGuideVoiceCommand(transcript: string): GuideVoiceCommand | null {
  const normalized = normalizeTranscript(transcript)
  if (/\bcerrar\b/.test(normalized)) return 'close'
  if (/\brepetir\b/.test(normalized)) return 'repeat'
  if (/\bguia\b/.test(normalized)) return 'open'
  return null
}

export function startGuideCommandListener(onCommand: (cmd: GuideVoiceCommand) => void): () => void {
  const Ctor = getRecognitionCtor()
  if (!Ctor) {
    return () => undefined
  }

  let active = true
  let lastTriggerAt = 0
  const recognition = new Ctor()
  recognition.lang = 'es-ES'
  recognition.continuous = true
  recognition.interimResults = true

  recognition.onresult = (event) => {
    const now = Date.now()
    if (now - lastTriggerAt < 2000) return
    for (let i = 0; i < event.results.length; i += 1) {
      const transcript = event.results[i]?.[0]?.transcript ?? ''
      const cmd = detectGuideVoiceCommand(transcript)
      if (cmd) {
        lastTriggerAt = now
        onCommand(cmd)
        break
      }
    }
  }

  recognition.onerror = () => {
    // Evitar bucles agresivos si el usuario denegó el micrófono
  }

  recognition.onend = () => {
    if (!active) return
    try {
      recognition.start()
    } catch {
      // Ignorar si ya está reiniciando
    }
  }

  try {
    recognition.start()
  } catch {
    // Ignorar si el navegador bloquea inicio sin gesto
  }

  return () => {
    active = false
    recognition.onend = null
    recognition.onresult = null
    try {
      recognition.stop()
    } catch {
      // Ignorar al detener
    }
  }
}

export function startGuideVoiceListener(onWakeWord: () => void): () => void {
  return startGuideCommandListener((cmd) => {
    if (cmd === 'open') onWakeWord()
  })
}
