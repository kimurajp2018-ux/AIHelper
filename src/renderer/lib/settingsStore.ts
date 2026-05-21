import type { LLMConfig, STTConfig } from '../types/providers'

export interface TTSConfig {
  apiKey: string
  endpoint: string
  model: string
  voiceId: string
}

export interface FullSettings {
  llm: LLMConfig
  tts: TTSConfig
  stt: STTConfig
}

export const defaultSettings: FullSettings = {
  llm: {
    baseUrl: 'https://api.minimaxi.com/v1',
    apiKey: '',
    model: 'MiniMax-M2.7',
  },
  tts: {
    apiKey: '',
    endpoint: 'https://api.minimaxi.com/v1/t2a_v2',
    model: 'speech-2.8-hd',
    voiceId: 'female-tianmei',
  },
  stt: {
    language: 'zh-CN',
  },
}

export function getStoredSettings(): FullSettings {
  try {
    const stored = localStorage.getItem('aura_settings')
    if (stored) {
      return { ...defaultSettings, ...JSON.parse(stored) }
    }
  } catch {
    // ignore
  }
  return { ...defaultSettings }
}

export function saveSettings(settings: FullSettings): void {
  localStorage.setItem('aura_settings', JSON.stringify(settings))
}

export function maskApiKey(key: string): string {
  if (!key || key.length < 6) return '******'
  return '******' + key.slice(-6)
}