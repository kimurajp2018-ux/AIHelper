export interface SanitizedResponse {
  rawText: string
  displayText: string
  speechText: string
  speechBlocked: boolean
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

function cleanMarkdown(text: string): string {
  return text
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
}

function truncateForSpeech(text: string, maxChars: number = 80): string {
  if (text.length <= maxChars) {
    return text
  }
  return text.slice(0, maxChars) + '。详细内容已显示在屏幕上。'
}

export function parseStructuredAssistantResponse(rawText: string): SanitizedResponse {
  const raw = rawText.trim()
  console.log('[LLM] raw text preview:', raw.slice(0, 120))

  let displayText = ''
  let speechText = ''
  let parsedJson = false

  try {
    let jsonStr = raw
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      jsonStr = jsonMatch[0]
    }
    const parsed = JSON.parse(jsonStr)
    if (parsed.display || parsed.speech) {
      displayText = (parsed.display || '').trim()
      speechText = (parsed.speech || '').trim()
      parsedJson = true
      console.log('[Sanitizer] parsed json: true')
    }
  } catch {
    console.log('[Sanitizer] parsed json: false, using fallback sanitizer')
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

  console.log('[Sanitizer] display text:', displayText.slice(0, 80))
  console.log('[Sanitizer] speech text:', speechText.slice(0, 80))

  speechText = cleanMarkdown(speechText)
  speechText = speechText.replace(/\s+/g, ' ').trim()

  const blocked = isForbidden(speechText)
  console.log('[Sanitizer] speech blocked:', blocked)

  if (blocked) {
    console.warn('[Sanitizer] blocked unsafe speechText')
    speechText = '我已经处理完成，详细内容已显示在屏幕上。'
  }

  if (!speechText.trim()) {
    speechText = '我已经处理完成，但没有生成可播报的内容。'
  } else {
    speechText = truncateForSpeech(speechText, 60)
  }

  console.log('[TTS] final speech text length:', speechText.length)
  console.log('[TTS] final speech text preview:', speechText.slice(0, 80))

  return {
    rawText: raw,
    displayText,
    speechText,
    speechBlocked: blocked,
  }
}

export function sanitizeAssistantResponse(rawText: string): SanitizedResponse {
  return parseStructuredAssistantResponse(rawText)
}