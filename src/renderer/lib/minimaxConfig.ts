export interface MiniMaxConfig {
  apiKey: string
  voiceId: string
}

export const defaultMiniMaxConfig: MiniMaxConfig = {
  apiKey: '',
  voiceId: 'female-tianmei',
}

export function getStoredConfig(): MiniMaxConfig {
  try {
    const stored = localStorage.getItem('minimax_config')
    if (stored) {
      return JSON.parse(stored)
    }
  } catch {
    // ignore
  }
  return { ...defaultMiniMaxConfig }
}

export function saveConfig(config: MiniMaxConfig): void {
  localStorage.setItem('minimax_config', JSON.stringify(config))
}