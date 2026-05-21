import { app } from 'electron'
import path from 'path'
import fs from 'fs'

// ============================================================
// LLM Settings
// ============================================================
export interface LLMSettings {
  provider: 'minimax' | 'openai-compatible' | 'ollama-cloud'
  baseUrl: string
  model: string
  apiKey: string
}

// ============================================================
// TTS Settings
// ============================================================
export interface TTSSettings {
  provider: 'minimax-tts' | 'nvidia-magpie-multilingual' | 'edge-tts' | 'local-openai-tts' | 'placeholder-tts'
  endpoint: string
  model: string
  voiceId: string
  apiKey: string
}

// ============================================================
// STT Settings
// ============================================================
export interface STTSettings {
  provider: 'manual-text' | 'nvidia-parakeet-asr' | 'whisper-compatible' | 'openai-compatible-stt' | 'placeholder-stt' | 'webspeech-disabled-strict'
  baseUrl: string
  model: string
  apiKey: string
  language: string
  server?: string
  functionId?: string
  endpointPath?: string
}

// ============================================================
// Window Settings
// ============================================================
export type WindowMode = 'compact' | 'dashboard'
export type DockEdge = 'left' | 'right' | 'top' | 'bottom' | null

export interface WindowSettings {
  mode: WindowMode
  compactBounds: { x: number; y: number; width: number; height: number } | null
  dashboardBounds: { x: number; y: number; width: number; height: number } | null
  dockEdge: DockEdge
}

// ============================================================
// Root Settings
// ============================================================
export interface AuraSettings {
  llm: LLMSettings
  tts: TTSSettings
  stt: STTSettings
  window: WindowSettings
}

const defaultSettings: AuraSettings = {
  llm: {
    provider: 'minimax',
    baseUrl: 'https://api.minimaxi.com/v1',
    model: 'MiniMax-M2.7',
    apiKey: '',
  },
  tts: {
    provider: 'minimax-tts',
    endpoint: 'https://api.minimaxi.com/v1/t2a_v2',
    model: 'speech-2.8-hd',
    voiceId: 'female-tianmei',
    apiKey: '',
  },
  stt: {
    provider: 'manual-text',
    baseUrl: '',
    model: '',
    apiKey: '',
    language: 'zh-CN',
  },
  window: {
    mode: 'compact',
    compactBounds: null,
    dashboardBounds: null,
    dockEdge: null,
  },
}

export interface SafeSettings {
  llm: {
    provider: string
    baseUrl: string
    model: string
    apiKeySuffix: string
  }
  tts: {
    provider: string
    endpoint: string
    model: string
    voiceId: string
    apiKeySuffix: string
  }
  stt: {
    provider: string
    baseUrl: string
    model: string
    language: string
    server?: string
    functionId?: string
    endpointPath?: string
    apiKeySuffix: string
  }
  window: WindowSettings
}

function getSettingsPath(): string {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'aura-settings.json')
}

export function getSettings(): AuraSettings {
  const settingsPath = getSettingsPath()
  console.log('[SettingsStore] getSettings called, path:', settingsPath)
  try {
    if (fs.existsSync(settingsPath)) {
      console.log('[SettingsStore] settings file exists, reading...')
      const data = fs.readFileSync(settingsPath, 'utf-8')
      const parsed = JSON.parse(data)
      console.log('[SettingsStore] settings parsed successfully')
      return { ...defaultSettings, ...parsed }
    } else {
      console.log('[SettingsStore] settings file not found, using defaults')
    }
  } catch (err) {
    console.warn('[SettingsStore] failed to read/parse settings, using defaults:', err)
  }
  return { ...defaultSettings }
}

export function saveSettings(settings: AuraSettings): void {
  const settingsPath = getSettingsPath()
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
}

export function getSafeSettings(): SafeSettings {
  const settings = getSettings()
  console.log('[SettingsStore] returning safe settings')

  const maskKey = (key: string): string => {
    if (!key || key.length < 6) return ''
    return '******' + key.slice(-6)
  }

  return {
    llm: {
      provider: settings.llm.provider,
      baseUrl: settings.llm.baseUrl,
      model: settings.llm.model,
      apiKeySuffix: maskKey(settings.llm.apiKey),
    },
    tts: {
      provider: settings.tts.provider,
      endpoint: settings.tts.endpoint,
      model: settings.tts.model,
      voiceId: settings.tts.voiceId,
      apiKeySuffix: maskKey(settings.tts.apiKey),
    },
    stt: {
      provider: settings.stt.provider,
      baseUrl: settings.stt.baseUrl,
      model: settings.stt.model,
      language: settings.stt.language,
      server: settings.stt.server,
      functionId: settings.stt.functionId,
      endpointPath: settings.stt.endpointPath,
      apiKeySuffix: maskKey(settings.stt.apiKey),
    },
    window: settings.window,
  }
}

export function updateSetting<K extends keyof AuraSettings>(
  section: K,
  updates: Partial<AuraSettings[K]>
): AuraSettings {
  const settings = getSettings()
  settings[section] = { ...settings[section], ...updates }
  saveSettings(settings)
  return settings
}

export function updateWindowMode(mode: WindowMode): AuraSettings {
  return updateSetting('window', { mode })
}

export function updateWindowBounds(
  mode: 'compact' | 'dashboard',
  bounds: { x: number; y: number; width: number; height: number }
): AuraSettings {
  const settings = getSettings()
  if (mode === 'compact') {
    settings.window.compactBounds = bounds
  } else {
    settings.window.dashboardBounds = bounds
  }
  saveSettings(settings)
  return settings
}

export function updateDockEdge(dockEdge: DockEdge): AuraSettings {
  return updateSetting('window', { dockEdge })
}
