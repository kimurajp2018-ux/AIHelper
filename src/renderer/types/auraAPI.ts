export interface AuraSettings {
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
}

export interface SaveSettingsParams {
  llm?: { provider?: string; baseUrl?: string; model?: string; apiKey?: string }
  tts?: { provider?: string; endpoint?: string; model?: string; voiceId?: string; apiKey?: string }
  stt?: { provider?: string; baseUrl?: string; model?: string; apiKey?: string; language?: string; server?: string; functionId?: string; endpointPath?: string }
}

export interface LLMTestResult {
  ok: boolean
  model: string
  provider: string
  responseLength: number
  displayPreview: string
  speechPreview: string
  rawText: string
  error?: string
  code?: string
  status?: number
}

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

export interface ConversationTurnResult {
  userText: string
  assistantText: string
  speechText: string
  audioBase64?: string
  usageCharacters?: number
  traceId?: string
  audioSize?: number
}

export interface SaveSettingsResult {
  ok: boolean
  apiKeySuffixes: {
    llm: string
    tts: string
    stt: string
  }
}

export interface WindowModeResult {
  ok: boolean
  mode?: string
  edge?: string | null
  bounds?: { x: number; y: number; width: number; height: number } | null
}

export interface AuraAPI {
  getSettings(): Promise<AuraSettings>
  saveSettings(settings: SaveSettingsParams): Promise<SaveSettingsResult>
  testLLM(input?: { prompt?: string }): Promise<LLMTestResult>
  testTTS(input?: { text?: string }): Promise<TTSTestResult>
  runManualTextTurn(input: { text: string }): Promise<ConversationTurnResult>
  transcribeAudio(input: { audioBase64: string; mimeType?: string; language?: string; audioSize?: number; durationMs?: number; sampleRate?: number; channels?: number; bitDepth?: number }): Promise<STTTranscriptResult>
  windowOpenDevTools(): void
  windowSetMode(mode: string): Promise<WindowModeResult>
  windowGetMode(): Promise<string>
  windowSnapToEdge(): Promise<WindowModeResult>
}

declare global {
  interface Window {
    auraAPI: AuraAPI
  }
}