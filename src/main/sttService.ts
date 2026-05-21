import { getSettings, type STTSettings } from './settingsStore'
import FormData from 'form-data'

// ============================================================
// STT Transcript Result Types
// ============================================================
export interface STTTranscriptResult {
  ok: boolean
  text: string
  provider: string
  audioSize?: number
  mimeType?: string
  durationMs?: number
  error?: string
  code?: string
  trace_id?: string
}

// ============================================================
// Abstract STT Service Interface
// ============================================================
interface STTService {
  transcribe(audioBase64: string, mimeType: string, language: string, audioSize?: number, durationMs?: number): Promise<STTTranscriptResult>
}

// ============================================================
// Manual Text STT (passthrough - no actual transcription)
// ============================================================
class ManualTextSTTService implements STTService {
  async transcribe(_audioBase64: string, _mimeType: string, _language: string, _audioSize?: number, _durationMs?: number): Promise<STTTranscriptResult> {
    return {
      ok: true,
      text: '',
      provider: 'manual-text',
    }
  }
}

// ============================================================
// Placeholder STT Service (for testing - returns fixed transcript)
// ============================================================
class PlaceholderSTTService implements STTService {
  async transcribe(_audioBase64: string, mimeType: string, _language: string, audioSize?: number, durationMs?: number): Promise<STTTranscriptResult> {
    console.log('[Aura STT] Placeholder STT')
    console.log('[Aura STT] provider: placeholder-stt')
    console.log('[Aura STT] audio size:', audioSize)
    console.log('[Aura STT] mimeType:', mimeType)
    console.log('[Aura STT] durationMs:', durationMs)
    if (mimeType === 'audio/wav') {
      console.log('[Aura STT] WAV audio detected')
    }

    return {
      ok: true,
      text: '这是一次语音输入测试。',
      provider: 'placeholder-stt',
      audioSize,
      mimeType,
      durationMs,
    }
  }
}

// ============================================================
// Whisper Compatible STT Service
// ============================================================
class WhisperCompatibleSTTService implements STTService {
  private config: STTSettings

  constructor(config: STTSettings) {
    this.config = config
  }

  async transcribe(audioBase64: string, mimeType: string, language: string, audioSize?: number, durationMs?: number): Promise<STTTranscriptResult> {
    console.log('[STT Service] WhisperCompatibleSTTService.transcribe')
    console.log('[STT Service] audio size:', audioSize)
    console.log('[STT Service] mimeType:', mimeType)

    if (!this.config.apiKey) {
      return { ok: false, text: '', provider: 'whisper-compatible', error: 'API Key not configured', code: 'STT_CONFIG_FAILED' }
    }
    if (!this.config.baseUrl) {
      return { ok: false, text: '', provider: 'whisper-compatible', error: 'Base URL not configured', code: 'STT_CONFIG_FAILED' }
    }

    const endpoint = `${this.config.baseUrl}/v1/audio/transcriptions`
    console.log('[STT Service] Whisper endpoint:', endpoint)

    try {
      // Decode base64 to buffer
      const audioBuffer = Buffer.from(audioBase64, 'base64')

      // Create form data
      const formData = new FormData()
      const blob = new Blob([audioBuffer], { type: mimeType || 'audio/webm' })
      formData.append('file', blob, 'audio.webm')
      formData.append('model', this.config.model || 'whisper-1')
      if (language) {
        formData.append('language', language.split('-')[0])
      }

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 60000)

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: formData,
        signal: controller.signal,
      })

      clearTimeout(timeout)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('[STT Service] Whisper error:', response.status, errorText.slice(0, 200))
        return { ok: false, text: '', provider: 'whisper-compatible', error: `HTTP ${response.status}`, code: 'STT_FAILED' }
      }

      const data = await response.json()
      console.log('[STT Service] Whisper response:', JSON.stringify(data).slice(0, 200))

      return {
        ok: true,
        text: data.text || '',
        provider: 'whisper-compatible',
        audioSize,
        mimeType,
        durationMs,
        trace_id: data.trace_id,
      }
    } catch (err) {
      const error = err as Error
      console.error('[STT Service] Whisper exception:', error.message)
      return { ok: false, text: '', provider: 'whisper-compatible', error: error.message, code: 'STT_FAILED' }
    }
  }
}

// ============================================================
// OpenAI Compatible STT Service (using form-data package)
// ============================================================
class OpenAICompatibleSTTService implements STTService {
  private config: STTSettings

  constructor(config: STTSettings) {
    this.config = config
  }

  async transcribe(audioBase64: string, mimeType: string, language: string, audioSize?: number, durationMs?: number): Promise<STTTranscriptResult> {
    console.log('[Aura STT] OpenAICompatibleSTTService.transcribe')
    console.log('[Aura STT] audio format:', mimeType)
    console.log('[Aura STT] audio size:', audioSize)
    console.log('[Aura STT] durationMs:', durationMs)

    if (!this.config.baseUrl) {
      return { ok: false, text: '', provider: 'openai-compatible-stt', error: 'Base URL not configured', code: 'STT_PROVIDER_NOT_CONFIGURED' }
    }
    if (!this.config.model) {
      return { ok: false, text: '', provider: 'openai-compatible-stt', error: 'Model not configured', code: 'STT_PROVIDER_NOT_CONFIGURED' }
    }

    const endpointPath = this.config.endpointPath || '/v1/audio/transcriptions'
    const endpoint = `${this.config.baseUrl}${endpointPath}`
    console.log('[Aura STT] endpoint:', endpoint)

    try {
      // Decode base64 to buffer
      const audioBuffer = Buffer.from(audioBase64, 'base64')
      console.log('[Aura STT] audio buffer size:', audioBuffer.length, 'bytes')

      // Create form-data using the form-data package (Node.js compatible)
      const form = new FormData()
      form.append('file', audioBuffer, {
        filename: 'audio.wav',
        contentType: 'audio/wav',
      })
      form.append('model', this.config.model)
      if (language) {
        form.append('language', language.split('-')[0])
      }

      // Build headers - include Authorization only if apiKey exists
      const headers: Record<string, string> = {
        ...form.getHeaders(),
      }
      if (this.config.apiKey) {
        headers['Authorization'] = `Bearer ${this.config.apiKey}`
      }
      console.log('[Aura STT] Authorization header present:', !!headers['Authorization'])

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 60000)

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: form,
        signal: controller.signal,
      })

      clearTimeout(timeout)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('[Aura STT] HTTP error:', response.status, errorText.slice(0, 200))
        return { ok: false, text: '', provider: 'openai-compatible-stt', error: `HTTP ${response.status}`, code: 'STT_REQUEST_FAILED' }
      }

      const data = await response.json() as { text?: string; trace_id?: string }
      console.log('[Aura STT] response text:', data.text ? data.text.slice(0, 100) : '(empty)')

      if (!data.text || data.text.trim() === '') {
        return { ok: false, text: '', provider: 'openai-compatible-stt', error: 'Empty transcript', code: 'STT_EMPTY_TRANSCRIPT' }
      }

      return {
        ok: true,
        text: data.text,
        provider: 'openai-compatible-stt',
        audioSize,
        mimeType,
        durationMs,
        trace_id: data.trace_id,
      }
    } catch (err) {
      const error = err as Error
      console.error('[Aura STT] exception:', error.message)
      return { ok: false, text: '', provider: 'openai-compatible-stt', error: error.message, code: 'STT_REQUEST_FAILED' }
    }
  }
}

// ============================================================
// WebSpeech Disabled Strict (always fails - for documentation)
// ============================================================
class WebSpeechDisabledStrictSTTService implements STTService {
  async transcribe(_audioBase64: string, _mimeType: string, _language: string, _audioSize?: number, _durationMs?: number): Promise<STTTranscriptResult> {
    return {
      ok: false,
      text: '',
      provider: 'webspeech-disabled-strict',
      error: 'WebSpeech STT is disabled in STRICT_STEINBERG_ONLY mode. Please use manual text input or configure NVIDIA Parakeet ASR.',
      code: 'STT_DISABLED',
    }
  }
}

// ============================================================
// NVIDIA Parakeet ASR Service (placeholder - requires gRPC bridge)
// ============================================================
class NvidiaParakeetASRService implements STTService {
  private config: STTSettings

  constructor(config: STTSettings) {
    this.config = config
  }

  async transcribe(_audioBase64: string, _mimeType: string, _language: string, _audioSize?: number, _durationMs?: number): Promise<STTTranscriptResult> {
    console.log('[Aura STT] NvidiaParakeetASRService.transcribe called')
    console.log('[Aura STT] server:', this.config.server)
    console.log('[Aura STT] functionId:', this.config.functionId)

    if (!this.config.apiKey) {
      console.error('[Aura STT] NVIDIA API Key not configured')
      return { ok: false, text: '', provider: 'nvidia-parakeet-asr', error: 'NVIDIA API Key not configured', code: 'STT_CONFIG_FAILED' }
    }
    if (!this.config.server || !this.config.functionId) {
      console.error('[Aura STT] NVIDIA server/functionId not configured')
      return { ok: false, text: '', provider: 'nvidia-parakeet-asr', error: 'NVIDIA server/functionId not configured', code: 'STT_CONFIG_FAILED' }
    }

    console.error('[Aura STT] Provider not implemented: nvidia-parakeet-asr requires gRPC bridge')
    return {
      ok: false,
      text: '',
      provider: 'nvidia-parakeet-asr',
      error: 'NVIDIA Parakeet ASR requires gRPC bridge. This provider is not yet implemented.',
      code: 'STT_PROVIDER_NOT_IMPLEMENTED',
    }
  }
}

// ============================================================
// Provider Router
// ============================================================
export function createSTTService(config: STTSettings): STTService {
  console.log('[Aura STT] creating service, provider:', config.provider)

  switch (config.provider) {
    case 'manual-text':
      return new ManualTextSTTService()
    case 'placeholder-stt':
      return new PlaceholderSTTService()
    case 'whisper-compatible':
      return new WhisperCompatibleSTTService(config)
    case 'openai-compatible-stt':
      return new OpenAICompatibleSTTService(config)
    case 'webspeech-disabled-strict':
      return new WebSpeechDisabledStrictSTTService()
    case 'nvidia-parakeet-asr':
      return new NvidiaParakeetASRService(config)
    default:
      console.warn('[STT Service] Unknown STT provider:', config.provider, '- falling back to manual-text')
      return new ManualTextSTTService()
  }
}

// ============================================================
// Main transcribe function (called via IPC)
// ============================================================
export async function transcribeAudio(
  audioBase64: string,
  mimeType: string,
  language: string,
  audioSize?: number,
  durationMs?: number
): Promise<STTTranscriptResult> {
  const settings = getSettings()
  console.log('[Aura STT] transcribeAudio called')
  console.log('[Aura STT] provider:', settings.stt.provider)
  console.log('[Aura STT] hasApiKey:', !!settings.stt.apiKey)
  console.log('[Aura STT] audioBase64 length:', audioBase64?.length || 0)
  console.log('[Aura STT] audioSize:', audioSize)
  console.log('[Aura STT] durationMs:', durationMs)
  console.log('[Aura STT] language:', language)
  console.log('[Aura STT] audio format:', mimeType)
  if (mimeType === 'audio/wav') {
    console.log('[Aura STT] sampleRate:', (audioSize && durationMs) ? Math.round((audioSize - 44) / (durationMs / 1000) / 2) : 'unknown')
  }

  // For manual-text provider, no transcription needed
  if (settings.stt.provider === 'manual-text') {
    console.log('[STT Service] manual-text provider - skipping transcription')
    return { ok: true, text: '', provider: 'manual-text' }
  }

  const service = createSTTService(settings.stt)
  return service.transcribe(audioBase64, mimeType, language, audioSize, durationMs)
}

// ============================================================
// Test STT function
// ============================================================
export async function testSTT(_text?: string): Promise<STTTranscriptResult> {
  const settings = getSettings()

  if (!settings.stt.apiKey && settings.stt.provider !== 'placeholder-stt' && settings.stt.provider !== 'manual-text') {
    return { ok: false, text: '', provider: settings.stt.provider, error: 'API Key not configured', code: 'CONFIG_FAILED' }
  }

  const service = createSTTService(settings.stt)
  const result = await service.transcribe('', 'audio/webm', settings.stt.language)

  // If it's manual-text, treat as success
  if (settings.stt.provider === 'manual-text') {
    return { ok: true, text: 'manual-text provider ready', provider: 'manual-text' }
  }

  return result
}