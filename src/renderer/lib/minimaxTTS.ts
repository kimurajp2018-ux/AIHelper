import { audioPlayer } from './audio/audioPlayer'
import { getStoredConfig } from './minimaxConfig'

const TTS_ENDPOINT = 'https://api.minimaxi.com/v1/t2a_v2'
const TTS_MODEL = 'speech-2.8-hd'

export interface TTSOptions {
  text: string
  voiceId?: string
  groupId?: string
}

let currentAbortController: AbortController | null = null

function hexToArrayBuffer(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16)
  }
  return bytes.buffer
}

function validateTTSRequest(endpoint: string, model: string, apiKey: string, voiceId: string) {
  if (!endpoint.includes('/t2a_v2')) {
    throw new Error(`MiniMax TTS endpoint must be /t2a_v2, got: ${endpoint}`)
  }
  if (!model.startsWith('speech-')) {
    throw new Error(`MiniMax TTS model must be speech-* model, got: ${model}`)
  }
  if (!apiKey) {
    throw new Error('Missing MiniMax TTS API Key')
  }
  if (!voiceId) {
    throw new Error('Missing MiniMax voice_id')
  }
  if (voiceId.includes('_')) {
    throw new Error(`MiniMax TTS voice_id must use dash (female-tianmei), not underscore (female_tianmei). Got: ${voiceId}`)
  }
}

export async function speakText(options: TTSOptions): Promise<void> {
  const config = getStoredConfig()
  const text = options.text
  const voiceId = options.voiceId || config.voiceId || 'female-tianmei'
  const groupId = options.groupId
  const apiKey = config.apiKey

  validateTTSRequest(TTS_ENDPOINT, TTS_MODEL, apiKey, voiceId)

  console.log('[MiniMax TTS] endpoint:', TTS_ENDPOINT)
  console.log('[MiniMax TTS] model:', TTS_MODEL)
  console.log('[MiniMax TTS] text length:', text.length)
  console.log('[MiniMax TTS] voice_id:', voiceId)
  if (groupId) console.log('[MiniMax TTS] group_id:', groupId)

  if (currentAbortController) {
    currentAbortController.abort()
  }

  currentAbortController = new AbortController()
  const signal = currentAbortController.signal

  const requestBody: Record<string, unknown> = {
    model: TTS_MODEL,
    text,
    stream: false,
    voice_setting: {
      voice_id: voiceId,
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
  }

  if (groupId) {
    requestBody.group_id = groupId
  }

  try {
    const response = await fetch(TTS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
      signal,
    })

    const data = await response.json()
    console.log('[MiniMax TTS] response base_resp:', JSON.stringify(data.base_resp))

    if (data.base_resp && data.base_resp.status_code !== 0) {
      const err = new Error(data.base_resp.status_msg || `TTS 请求失败: ${data.base_resp.status_code}`)
      ;(err as any).code = 'TTS_FAILED'
      ;(err as any).trace_id = data.data?.trace_id
      ;(err as any).provider = 'MiniMaxTTSProvider'
      throw err
    }

    if (!data.data || !data.data.audio) {
      const err = new Error(data.base_msg || 'TTS 返回数据格式错误')
      ;(err as any).code = 'TTS_FAILED'
      ;(err as any).trace_id = data.data?.trace_id
      ;(err as any).provider = 'MiniMaxTTSProvider'
      throw err
    }

    const audioBuffer = hexToArrayBuffer(data.data.audio)
    const blob = new Blob([audioBuffer], { type: 'audio/mpeg' })

    console.log('[MiniMax TTS] audio hex length:', data.data.audio.length)
    console.log('[MiniMax TTS] usage_characters:', data.data.usage_characters)
    console.log('[MiniMax TTS] trace_id:', data.data.trace_id)

    await audioPlayer.play(blob)
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return
    }
    throw error
  } finally {
    currentAbortController = null
  }
}

export function abortSpeech(): void {
  if (currentAbortController) {
    currentAbortController.abort()
    currentAbortController = null
  }
}

export async function getAvailableVoices(apiKey: string): Promise<Record<string, unknown>> {
  if (!apiKey) {
    throw new Error('Missing API Key for getAvailableVoices')
  }

  console.log('[MiniMax TTS] getAvailableVoices called')
  console.log('[MiniMax TTS] key suffix:', apiKey.slice(-6))

  const response = await fetch('https://api.minimaxi.com/v1/get_voice', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ voice_type: 'all' }),
  })

  const data = await response.json()
  console.log('[MiniMax TTS] getAvailableVoices response:', JSON.stringify(data).slice(0, 200))

  if (data.base_resp && data.base_resp.status_code !== 0) {
    throw new Error(data.base_resp.status_msg || `获取音色列表失败: ${data.base_resp.status_code}`)
  }

  return data
}