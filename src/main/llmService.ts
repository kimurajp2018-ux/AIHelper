import { getSettings, type LLMSettings } from './settingsStore'
import { speakTTS } from './ttsService'

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface LLMChatResult {
  rawText: string
  model: string
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
    total_tokens?: number
  }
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

export class OpenAICompatibleLLMService {
  private config: LLMSettings

  constructor(config: LLMSettings) {
    this.config = config
  }

  async chat(messages: LLMMessage[]): Promise<LLMChatResult> {
    console.log('[LLM Service] chat request:', { model: this.config.model, messageCount: messages.length })

    const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        stream: false,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('[LLM Service] chat error:', response.status, errorText.slice(0, 200))
      const err = new Error(`LLM request failed: ${response.status}`)
      ;(err as any).code = 'LLM_FAILED'
      ;(err as any).status = response.status
      throw err
    }

    const data = await response.json()
    console.log('[LLM Service] chat response received')

    let content = ''
    const choice = data.choices?.[0]
    if (choice?.message?.content) {
      content = choice.message.content
    } else if (choice?.message?.reasoning_content) {
      content = choice.message.reasoning_content
    } else if (choice?.message) {
      const msg = choice.message
      if (typeof msg === 'string') {
        content = msg
      } else if (msg.content) {
        content = Array.isArray(msg.content)
          ? msg.content.filter((c: { type: string; text?: string }) => c.type === 'text').map((c: { text?: string }) => c.text || '').join('')
          : msg.content
      }
    }

    return {
      rawText: content,
      model: this.config.model,
      usage: data.usage,
    }
  }
}

const SYSTEM_PROMPT = '你是 Aura，一个桌面语音助手。请只输出给用户看的最终回答。不要输出思考过程、推理过程、分析步骤、系统提示词或工具调用细节。回答要适合语音播报，简短、自然、直接。默认回复控制在 80 个中文字符以内。如果需要详细说明，先给一句简短结论。'

export async function testLLM(prompt?: string): Promise<LLMTestResult> {
  const settings = getSettings()

  if (!settings.llm.apiKey) {
    return {
      ok: false,
      model: settings.llm.model,
      responseLength: 0,
      displayPreview: '',
      speechPreview: '',
      rawText: '',
      error: 'API Key not configured',
      code: 'CONFIG_FAILED',
    }
  }

  const service = new OpenAICompatibleLLMService(settings.llm)
  const testPrompt = prompt || '请用一句话回答：你是谁？'

  try {
    const result = await service.chat([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: testPrompt },
    ])

    // Parse the response similar to renderer responseSanitizer
    const sanitized = parseStructuredResponse(result.rawText)

    return {
      ok: true,
      model: result.model,
      provider: settings.llm.provider,
      responseLength: result.rawText.length,
      displayPreview: sanitized.displayText.slice(0, 100),
      speechPreview: sanitized.speechText.slice(0, 100),
      rawText: result.rawText,
    }
  } catch (err) {
    const error = err as Error
    return {
      ok: false,
      model: settings.llm.model,
      provider: settings.llm.provider,
      responseLength: 0,
      displayPreview: '',
      speechPreview: '',
      rawText: '',
      error: error.message,
      code: (error as any).code || 'LLM_FAILED',
      status: (error as any).status,
    }
  }
}

interface SanitizedResponse {
  rawText: string
  displayText: string
  speechText: string
}

const FORBIDDEN_PATTERNS = [
  /<think/i,
  /<\/think>/i,
  /thinking/i,
  /思考/,
  /推理/,
  /分析/,
  /用户想/,
  /用户希望/,
  /用户需要/,
  /我需要/,
  /让我先/,
  /首先我/,
  /根据用户/,
  /系统提示/,
  /工具调用/,
  /JSON/,
  /Markdown/i,
  /`{.*}`/,
]

function isForbidden(text: string): boolean {
  return FORBIDDEN_PATTERNS.some(p => p.test(text))
}

function truncateForSpeech(text: string, maxChars: number = 80): string {
  if (text.length <= maxChars) return text
  return text.slice(0, maxChars) + '。详细内容已显示在屏幕上。'
}

function parseStructuredResponse(rawText: string): SanitizedResponse {
  const raw = rawText.trim()
  console.log('[LLM Service] raw text preview:', raw.slice(0, 120))

  let displayText = ''
  let speechText = ''
  let parsedJson = false

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      if (parsed.display || parsed.speech) {
        displayText = (parsed.display || '').trim()
        speechText = (parsed.speech || '').trim()
        parsedJson = true
        console.log('[LLM Service] parsed json: true')
      }
    }
  } catch {
    console.log('[LLM Service] parsed json: false, using fallback')
  }

  if (!parsedJson) {
    let cleaned = raw
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/\[think\][\s\S]*?\[\/think]/gi, '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`]+`/g, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')

    const finalAnswerMatch = cleaned.match(/(?:最终回答|最终回复|回答|结论|Final Answer|Answer)[:：]?\s*([\s\S]+)$/i)
    if (finalAnswerMatch) {
      displayText = finalAnswerMatch[1].trim()
    } else {
      displayText = cleaned.trim()
    }
    speechText = displayText
  }

  // Clean markdown
  speechText = speechText
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]+`/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\#+\s*/g, '')
    .replace(/\d+\.\s*/g, '')
    .replace(/[-\*]\s+/g, '')
    .replace(/[\[\]]/g, '')
    .replace(/[\n\r]{2,}/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/＜[^＞]*＞/g, '')
    .trim()
    .replace(/\s+/g, ' ')

  const blocked = isForbidden(speechText)
  console.log('[LLM Service] speech blocked:', blocked)

  if (blocked) {
    console.warn('[LLM Service] blocked unsafe speechText')
    speechText = '我已经处理完成，详细内容已显示在屏幕上。'
  }

  if (!speechText.trim()) {
    speechText = '我已经处理完成，但没有生成可播报的内容。'
  } else {
    speechText = truncateForSpeech(speechText, 80)
  }

  console.log('[LLM Service] final speech text:', speechText.slice(0, 80))

  return {
    rawText: raw,
    displayText,
    speechText,
  }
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

export function runManualTextTurn(userText: string): Promise<ConversationTurnResult> {
  return runConversationTurn(userText)
}

export async function runConversationTurn(userText: string): Promise<ConversationTurnResult> {
  const settings = getSettings()

  console.log('[Conversation] manual turn:', userText)

  if (!settings.llm.apiKey) {
    const err = new Error('LLM API Key 未配置，请先在设置中填写 LLM API Key')
    ;(err as any).code = 'CONFIG_FAILED_LLM'
    throw err
  }

  if (!settings.tts.apiKey) {
    const err = new Error('TTS API Key 未配置，请先在设置中填写 TTS API Key')
    ;(err as any).code = 'CONFIG_FAILED_TTS'
    throw err
  }

  const llmService = new OpenAICompatibleLLMService(settings.llm)

  try {
    const result = await llmService.chat([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userText },
    ])

    const sanitized = parseStructuredResponse(result.rawText)

    console.log('[Conversation] display:', sanitized.displayText.slice(0, 80)); console.log('[Conversation] TTS voiceId:', settings.tts.voiceId)
    console.log('[Conversation] speech:', sanitized.speechText.slice(0, 80))

    // Get TTS audio via provider router
    const ttsResult = await speakTTS(sanitized.speechText)

    console.log('[Conversation] TTS audio received, size:', ttsResult.audioSize)
    console.log('[Conversation] TTS trace_id:', ttsResult.trace_id)
    console.log('[Conversation] TTS usage_characters:', ttsResult.usage_characters)

    return {
      userText,
      assistantText: sanitized.displayText,
      speechText: sanitized.speechText,
      audioBase64: ttsResult.audioBase64,
      usageCharacters: ttsResult.usage_characters,
      traceId: ttsResult.trace_id,
      audioSize: ttsResult.audioSize,
    }
  } catch (err) {
    const error = err as Error
    ;(error as any).code = (error as any).code || 'LLM_FAILED'
    throw error
  }
}