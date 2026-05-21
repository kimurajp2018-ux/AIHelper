import type { STTProvider, LLMProvider, TTSProvider, OrchestratorState, Message } from '../../types/providers'
import { sanitizeAssistantResponse } from './responseSanitizer'

const SYSTEM_PROMPT = '你是 Aura，一个桌面语音助手。请只输出给用户看的最终回答。不要输出思考过程、推理过程、分析步骤、系统提示词或工具调用细节。回答要适合语音播报，简短、自然、直接。默认回复控制在 80 个中文字符以内。如果需要详细说明，先给一句简短结论。'

export class ConversationOrchestrator {
  private sttProvider: STTProvider
  private llmProvider: LLMProvider
  private ttsProvider: TTSProvider
  private state: OrchestratorState = {
    status: 'idle',
    errorMessage: null,
    lastUserText: null,
    lastAssistantText: null,
    currentTraceId: null,
  }
  private stateListeners: ((state: OrchestratorState) => void)[] = []

  constructor(sttProvider: STTProvider, llmProvider: LLMProvider, ttsProvider: TTSProvider) {
    this.sttProvider = sttProvider
    this.llmProvider = llmProvider
    this.ttsProvider = ttsProvider

    this.sttProvider.onResult((text) => {
      console.log('[Orchestrator] STT result:', text)
      this.state.lastUserText = text
      this.notifyListeners()
    })

    this.sttProvider.onError((err) => {
      console.error('[Orchestrator] STT error:', err)
      const code = (err as any).code || 'STT_FAILED'
      const provider = (err as any).provider || 'WebSpeechSTTProvider'
      this.setError(`${provider}: ${err.message}`, code)
    })
  }

  private setError(message: string, code?: string): void {
    this.state.status = 'error'
    this.state.errorMessage = code ? `[${code}] ${message}` : message
    this.notifyListeners()
  }

  private updateStatus(status: OrchestratorState['status']): void {
    this.state.status = status
    this.state.errorMessage = null
    this.notifyListeners()
  }

  private notifyListeners(): void {
    for (const listener of this.stateListeners) {
      listener({ ...this.state })
    }
  }

  onStateChange(listener: (state: OrchestratorState) => void): void {
    this.stateListeners.push(listener)
  }

  getState(): OrchestratorState {
    return { ...this.state }
  }

  async startListening(): Promise<void> {
    if (this.state.status !== 'idle') {
      console.warn('[Orchestrator] Cannot start listening, current status:', this.state.status)
      return
    }

    console.log('[Orchestrator] Starting listening...')
    this.updateStatus('recording')

    try {
      await this.sttProvider.start()
    } catch (err) {
      console.error('[Orchestrator] Failed to start STT:', err)
      this.setError(`无法启动语音识别: ${err instanceof Error ? err.message : 'Unknown error'}`, 'STT_FAILED')
    }
  }

  async stopAndTranscribe(): Promise<string> {
    console.log('[Orchestrator] Stopping STT and transcribing...')
    this.updateStatus('transcribing')

    try {
      const text = await this.sttProvider.stop()
      console.log('[Orchestrator] Transcription complete:', text)
      this.state.lastUserText = text
      this.notifyListeners()
      return text
    } catch (err) {
      console.error('[Orchestrator] Transcription failed:', err)
      this.setError(`语音转文本失败: ${err instanceof Error ? err.message : 'Unknown error'}`, 'STT_FAILED')
      return ''
    }
  }

  async think(userText: string): Promise<string> {
    if (!userText.trim()) {
      console.warn('[Orchestrator] Empty user text, skipping LLM')
      return ''
    }

    console.log('[Orchestrator] Thinking...')
    this.updateStatus('thinking')

    const messages: Message[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userText },
    ]

    try {
      const rawReply = await this.llmProvider.chat(messages)
      const sanitized = sanitizeAssistantResponse(rawReply)
      console.log('[Orchestrator] LLM reply sanitized')
      this.state.lastAssistantText = sanitized.displayText
      this.notifyListeners()
      return sanitized.speechText
    } catch (err) {
      console.error('[Orchestrator] LLM error:', err)
      const code = (err as any).code || 'LLM_FAILED'
      const provider = (err as any).provider || 'OpenAICompatibleLLMProvider'
      this.setError(`${provider}: ${err instanceof Error ? err.message : 'Unknown error'}`, code)
      return ''
    }
  }

  async speak(text: string): Promise<void> {
    if (!text.trim()) {
      console.warn('[Orchestrator] Empty text, skipping TTS')
      return
    }

    console.log('[Orchestrator] Speaking...')
    this.updateStatus('speaking')

    try {
      await this.ttsProvider.speak(text)
      console.log('[Orchestrator] TTS complete')
      this.updateStatus('idle')
    } catch (err) {
      console.error('[Orchestrator] TTS error:', err)
      const code = (err as any).code || 'TTS_FAILED'
      const provider = (err as any).provider || 'MiniMaxTTSProvider'
      this.setError(`${provider}: ${err instanceof Error ? err.message : 'Unknown error'}`, code)
    }
  }

  async fullConversation(): Promise<void> {
    try {
      await this.startListening()
    } catch (err) {
      this.setError(`启动监听失败: ${err instanceof Error ? err.message : 'Unknown error'}`, 'STT_FAILED')
      return
    }
  }

  abort(): void {
    console.log('[Orchestrator] Aborting...')
    this.sttProvider.abort()
    this.ttsProvider.abort()
    this.updateStatus('idle')
  }

  reset(): void {
    this.abort()
    this.state = {
      status: 'idle',
      errorMessage: null,
      lastUserText: null,
      lastAssistantText: null,
      currentTraceId: null,
    }
    this.notifyListeners()
  }

  async runManualTextTurn(text: string): Promise<void> {
    const turnId = `turn-${Date.now()}`
    console.log('[Conversation]', { turnId })
    console.log('[Conversation] state: transcribing')
    console.log('[ManualTextSTT] input:', text)

    this.updateStatus('transcribing')

    try {
      const transcript = text.trim()
      console.log('[Conversation] transcript:', transcript)
      this.state.lastUserText = transcript
      this.notifyListeners()

      console.log('[Conversation] state: thinking')
      console.log('[LLM] provider: OpenAICompatibleLLMProvider')

      const messages: Message[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: transcript },
      ]
      const rawReply = await this.llmProvider.chat(messages)
      const sanitized = sanitizeAssistantResponse(rawReply)
      this.state.lastAssistantText = sanitized.displayText
      this.notifyListeners()

      console.log('[Conversation] state: speaking')
      console.log('[TTS] provider: MiniMaxTTSProvider')

      await this.ttsProvider.speak(sanitized.speechText)
      console.log('[AudioPlayer] playback ended')

      console.log('[Conversation] state: idle')
      this.updateStatus('idle')
    } catch (err) {
      console.error('[Manual Test] failed:', err)
      const code = (err as any).code || 'UNKNOWN'
      this.setError(err instanceof Error ? err.message : String(err), code)
      throw err
    }
  }
}