export interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface STTProvider {
  start(): Promise<void>
  stop(): Promise<string>
  abort(): void
  onResult(callback: (text: string) => void): void
  onError(callback: (error: Error) => void): void
}

export interface STTProviderClass {
  new (config: STTConfig): STTProvider
}

export interface STTConfig {
  language?: string
}

export interface LLMProvider {
  chat(messages: Message[]): Promise<string>
  stream(messages: Message[], onChunk: (chunk: string) => void): void
}

export interface LLMConfig {
  baseUrl: string
  apiKey: string
  model: string
}

export interface TTSProvider {
  speak(text: string, voiceId?: string): Promise<void>
  abort(): void
}

export interface TTSConfig {
  apiKey: string
  voiceId: string
}

export interface OrchestratorState {
  status: 'idle' | 'recording' | 'transcribing' | 'thinking' | 'speaking' | 'error'
  errorMessage: string | null
  lastUserText: string | null
  lastAssistantText: string | null
  currentTraceId: string | null
}