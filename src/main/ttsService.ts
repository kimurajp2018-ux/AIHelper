import { getSettings, type TTSSettings } from './settingsStore'

// ============================================================
// TTS Test Result Types
// ============================================================
export interface TTSTestResult {
  ok: boolean
  voiceId: string
  model: string
  provider: string
  usage_characters?: number
  trace_id?: string
  audioSize?: number
  duration_ms?: number
  audioBase64?: string
  error?: string
  code?: string
}

// ============================================================
// MiniMax TTS Service
// ============================================================
export class MiniMaxTTSService {
  private config: TTSSettings

  constructor(config: TTSSettings) {
    this.config = config
  }

  private hexToBuffer(hex: string): Buffer {
    const bytes = Buffer.alloc(hex.length / 2)
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16)
    }
    return bytes
  }

  async speak(text: string): Promise<{
    audioBase64: string
    usage_characters: number
    trace_id: string
    audioSize: number
    duration_ms: number
  }> {
    console.log('[TTS Service] speak request, text length:', text.length)
    console.log('[TTS Service] voice_id:', this.config.voiceId || '(EMPTY - will fallback)'); console.log('[TTS Service] voice_setting:', JSON.stringify({ voice_id: (this.config.voiceId || 'female-tianmei'), speed: 1, vol: 1, pitch: 0 }))
    console.log('[TTS Service] provider: minimax-tts')

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30000)

    try {
      const response = await fetch(this.config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          text,
          stream: false,
          voice_setting: {
            voice_id: (this.config.voiceId || 'female-tianmei'),
            speed: 1,
            vol: 1,
            pitch: 0,
          },
          audio_setting: {
            sample_rate: 32000,
            bitrate: 128000,
            format: 'mp3',
            channel: 1,
          },
          subtitle_enable: false,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeout)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('[TTS Service] error:', response.status, errorText.slice(0, 200))
        const err = new Error(`TTS request failed: ${response.status}`)
        ;(err as any).code = 'TTS_FAILED'
        throw err
      }

      const data = await response.json()
      console.log('[TTS Service] response base_resp:', JSON.stringify(data.base_resp))

      if (data.base_resp && data.base_resp.status_code !== 0) {
        const err = new Error(data.base_resp.status_msg || `TTS 请求失败: ${data.base_resp.status_code}`)
        ;(err as any).code = 'TTS_FAILED'
        ;(err as any).trace_id = data.data?.trace_id
        throw err
      }

      if (!data.data || !data.data.audio) {
        const err = new Error('TTS 返回数据格式错误')
        ;(err as any).code = 'TTS_FAILED'
        throw err
      }

      const audioBuffer = this.hexToBuffer(data.data.audio)
      const audioBase64 = audioBuffer.toString('base64')

      const result = {
        audioBase64,
        usage_characters: data.data.usage_characters || 0,
        trace_id: data.data.trace_id || '',
        audioSize: audioBuffer.length,
        duration_ms: 0,
      }

      console.log('[TTS Service] audio hex length:', data.data.audio.length)
      console.log('[TTS Service] audio size:', result.audioSize)
      console.log('[TTS Service] usage_characters:', result.usage_characters)
      console.log('[TTS Service] trace_id:', result.trace_id)

      return result
    } catch (err) {
      clearTimeout(timeout)
      throw err
    }
  }
}

// ============================================================
// Placeholder TTS Service (for testing without real API)
// ============================================================
export class PlaceholderTTSService {
  async speak(_text: string): Promise<{
    audioBase64: string
    usage_characters: number
    trace_id: string
    audioSize: number
    duration_ms: number
  }> {
    console.log('[TTS Service] Placeholder TTS - returning empty audio')
    return {
      audioBase64: '',
      usage_characters: 0,
      trace_id: 'placeholder',
      audioSize: 0,
      duration_ms: 0,
    }
  }
}

// ============================================================
// Provider Router
// ============================================================
export function createTTSService(config: TTSSettings) {
  console.log('[TTS Service] creating service for provider:', config.provider)

  switch (config.provider) {
    case 'minimax-tts':
      return new MiniMaxTTSService(config)
    case 'placeholder-tts':
      return new PlaceholderTTSService(config)
    default:
      console.warn('[TTS Service] Unknown TTS provider:', config.provider, '- falling back to minimax-tts')
      return new MiniMaxTTSService(config)
  }
}

// ============================================================
// Export testTTS - dispatches based on current settings
// ============================================================
export async function testTTS(text?: string): Promise<TTSTestResult> {
  const settings = getSettings()

  if (!settings.tts.apiKey && settings.tts.provider !== 'placeholder-tts') {
    return {
      ok: false,
      voiceId: settings.tts.voiceId,
      model: settings.tts.model,
      provider: settings.tts.provider,
      error: 'API Key not configured',
      code: 'CONFIG_FAILED',
    }
  }

  const service = createTTSService(settings.tts)
  const testText = text || '测试。'

  try {
    const startTime = Date.now()
    const result = await service.speak(testText)
    const duration_ms = Date.now() - startTime

    return {
      ok: true,
      voiceId: settings.tts.voiceId,
      model: settings.tts.model,
      provider: settings.tts.provider,
      usage_characters: result.usage_characters,
      trace_id: result.trace_id,
      audioSize: result.audioSize,
      duration_ms,
      audioBase64: result.audioBase64,
    }
  } catch (err) {
    const error = err as Error
    return {
      ok: false,
      voiceId: settings.tts.voiceId,
      model: settings.tts.model,
      provider: settings.tts.provider,
      error: error.message,
      code: (error as any).code || 'TTS_FAILED',
      trace_id: (error as any).trace_id,
    }
  }
}

// ============================================================
// Export speakTTS - for use by conversationOrchestrator
// ============================================================
export async function speakTTS(text: string): Promise<{
  audioBase64: string
  usage_characters: number
  trace_id: string
  audioSize: number
  duration_ms: number
}> {
  const settings = getSettings()
  const service = createTTSService(settings.tts)
  return service.speak(text)
}
