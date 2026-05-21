import type { STTProvider, STTConfig } from '../../types/providers'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const window: Window & { SpeechRecognition: any; webkitSpeechRecognition: any }

const ALLOWED_MIC_KEYWORDS = ['steinberg', 'ur22']
const STRICT_STEINBERG_ONLY = true

export function isWebSpeechSupported(): boolean {
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
}

export function isAllowedMicDevice(label: string): boolean {
  const normalized = label.toLowerCase()
  return ALLOWED_MIC_KEYWORDS.some(keyword => normalized.includes(keyword))
}

export class WebSpeechSTTProvider implements STTProvider {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private recognition: any = null
  private config: STTConfig
  private resultCallback: ((text: string) => void) | null = null
  private errorCallback: ((error: Error) => void) | null = null
  private interimTranscript: string = ''
  private finalTranscript: string = ''

  constructor(config: STTConfig = {}) {
    this.config = {
      language: config.language || 'zh-CN',
    }
  }

  start(): Promise<void> {
    return new Promise((resolve, reject) => {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!SpeechRecognition) {
        const err = new Error('Web Speech API not supported in this environment')
        ;(err as any).code = 'STT_FAILED'
        ;(err as any).provider = 'WebSpeechSTTProvider'
        reject(err)
        return
      }

      // In strict Steinberg-only mode, WebSpeech cannot bind to a specific device
      // Web Speech API uses browser's default audio input, which cannot be constrained
      // to a specific device ID
      if (STRICT_STEINBERG_ONLY) {
        const err = new Error('STRICT_DEVICE_MODE: WebSpeech API cannot bind to Steinberg UR22mkII. To ensure input device whitelist compliance, voice recognition is disabled. Please use manual text input, or await future cloud STT integration.')
        ;(err as any).code = 'STT_FAILED'
        ;(err as any).provider = 'WebSpeechSTTProvider'
        ;(err as any).strictMode = true
        console.error('[STT] strict device mode: true')
        console.error('[STT] blocked WebSpeech - cannot bind to Steinberg device')
        this.errorCallback?.(err)
        reject(err)
        return
      }

      this.recognition = new SpeechRecognition()
      this.recognition.lang = this.config.language || 'zh-CN'
      this.recognition.continuous = false
      this.recognition.interimResults = true
      this.recognition.maxAlternatives = 1

      this.interimTranscript = ''
      this.finalTranscript = ''

      console.log('[STT] provider: WebSpeechSTTProvider')
      console.log('[STT] language:', this.recognition.lang)
      console.log('[STT] strict device mode: false')
      console.log('[STT] WARNING: Using default microphone - not Steinberg!')

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.recognition.onresult = (event: any) => {
        let interimText = ''
        let finalText = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalText += transcript
          } else {
            interimText += transcript
          }
        }

        if (interimText) {
          this.interimTranscript = interimText
          console.log('[STT] interim:', interimText)
        }

        if (finalText) {
          this.finalTranscript += finalText
          console.log('[STT] final:', finalText)
        }
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.recognition.onerror = (event: any) => {
        console.error('[STT] error:', event.error)
        const err = new Error(event.error)
        ;(err as any).code = 'STT_FAILED'
        ;(err as any).provider = 'WebSpeechSTTProvider'
        ;(err as any).errorType = event.error
        this.errorCallback?.(err)
      }

      this.recognition.onend = () => {
        console.log('[STT] ended')
        let transcript = this.finalTranscript
        if (!transcript && this.interimTranscript.length >= 2) {
          transcript = this.interimTranscript
          console.log('[STT] using interim as fallback:', transcript)
        }

        if (this.resultCallback) {
          if (transcript) {
            console.log('[STT] sending result:', transcript)
            this.resultCallback(transcript)
          } else {
            console.log('[STT] no speech detected')
            this.resultCallback('')
          }
        }
      }

      try {
        this.recognition.start()
        resolve()
      } catch (err) {
        const error = err as Error
        ;(error as any).code = 'STT_FAILED'
        ;(error as any).provider = 'WebSpeechSTTProvider'
        reject(error)
      }
    })
  }

  stop(): Promise<string> {
    return new Promise((resolve) => {
      if (this.recognition) {
        this.recognition.stop()
      }

      let transcript = this.finalTranscript
      if (!transcript && this.interimTranscript.length >= 2) {
        transcript = this.interimTranscript
      }

      console.log('[STT] stop returning:', transcript || '(empty)')
      resolve(transcript || '')
    })
  }

  abort(): void {
    if (this.recognition) {
      this.recognition.abort()
      this.recognition = null
    }
    this.interimTranscript = ''
    this.finalTranscript = ''
  }

  onResult(callback: (text: string) => void): void {
    this.resultCallback = callback
  }

  onError(callback: (error: Error) => void): void {
    this.errorCallback = callback
  }
}

export class ManualTextSTTProvider implements STTProvider {
  private resultCallback: ((text: string) => void) | null = null
  private manualText: string = ''

  constructor(_config: STTConfig = {}) {}

  setManualText(text: string): void {
    this.manualText = text
  }

  start(): Promise<void> {
    return Promise.resolve()
  }

  stop(): Promise<string> {
    const text = this.manualText
    this.manualText = ''
    console.log('[Manual STT] returning text:', text)
    this.resultCallback?.(text)
    return Promise.resolve(text)
  }

  abort(): void {
    this.manualText = ''
  }

  onResult(callback: (text: string) => void): void {
    this.resultCallback = callback
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onError(_callback: (error: Error) => void): void {
    // Not used in manual mode
  }
}