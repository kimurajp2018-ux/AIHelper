import type { STTConfig, LLMConfig } from '../../types/providers'

export interface ProviderConfigs {
  stt: STTConfig
  llm: LLMConfig
  tts: {
    apiKey: string
    voiceId: string
  }
}

export const defaultProviderConfigs: ProviderConfigs = {
  stt: {
    language: 'zh-CN',
  },
  llm: {
    baseUrl: 'https://api.minimaxi.com/v1',
    apiKey: '',
    model: 'MiniMax-M2.7',
  },
  tts: {
    apiKey: '',
    voiceId: 'female-tianmei',
  },
}