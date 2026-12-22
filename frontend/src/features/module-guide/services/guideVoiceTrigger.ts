// SOLID: SRP — RECONOCEDOR DE VOZ ÚNICO (SINGLETON) PARA COMANDOS "GUÍA", "REPETIR" Y "CERRAR".

interface SpeechRecognitionAlternativeLike {
  transcript?: string
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
  resultIndex?: number
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event?: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort?: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike
export type GuideVoiceCommand = 'open' | 'close' | 'repeat'

const commandListeners = new Set<(cmd: GuideVoiceCommand) => void>()
let activeRecognition: SpeechRecognitionLike | null = null
let restartTimer: number | null = null
let lastTriggerAt = 0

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

function stopSingleton(): void {
  if (restartTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(restartTimer)
    restartTimer = null
  }
  if (!activeRecognition) return
  const rec = activeRecognition
  activeRecognition = null
  rec.onend = null
  rec.onresult = null
  rec.onerror = null
  try {
    if (rec.abort) {
      rec.abort()
    } else {
      rec.stop()
    }
  } catch {
    // Ignorar al detener
  }
}

function ensureSingletonStarted(): void {
  if (activeRecognition || commandListeners.size === 0) return
  const Ctor = getRecognitionCtor()
  if (!Ctor) return

  const rec = new Ctor()
  rec.lang = 'es-ES'
  rec.continuous = true
  rec.interimResults = true
  activeRecognition = rec

  rec.onresult = (event) => {
    const now = Date.now()
    if (now - lastTriggerAt < 1800) return
    const startIdx = typeof event.resultIndex === 'number' ? event.resultIndex : 0
    for (let i = startIdx; i < event.results.length; i += 1) {
      const transcript = event.results[i]?.[0]?.transcript ?? ''
      const cmd = detectGuideVoiceCommand(transcript)
      if (cmd) {
        lastTriggerAt = now
        commandListeners.forEach((fn) => fn(cmd))
        break
      }
    }
  }

  rec.onerror = (ev) => {
    const err = ev?.error
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      stopSingleton()
    }
  }

  rec.onend = () => {
    if (activeRecognition !== rec) return
    activeRecognition = null
    if (commandListeners.size === 0 || typeof window === 'undefined') return
    restartTimer = window.setTimeout(() => {
      restartTimer = null
      ensureSingletonStarted()
    }, 350)
  }

  try {
    rec.start()
  } catch {
    activeRecognition = null
  }
}

export function startGuideCommandListener(onCommand: (cmd: GuideVoiceCommand) => void): () => void {
  commandListeners.add(onCommand)
  ensureSingletonStarted()
  return () => {
    commandListeners.delete(onCommand)
    if (commandListeners.size === 0) {
      stopSingleton()
    }
  }
}

export function startGuideVoiceListener(onWakeWord: () => void): () => void {
  return startGuideCommandListener((cmd) => {
    if (cmd === 'open') onWakeWord()
  })
}
