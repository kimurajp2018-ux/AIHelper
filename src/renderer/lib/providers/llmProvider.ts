import type { LLMProvider, LLMConfig, Message } from '../../types/providers'

export class OpenAICompatibleLLMProvider implements LLMProvider {
  private config: LLMConfig

  constructor(config: LLMConfig) {
    this.config = config
  }

  async chat(messages: Message[]): Promise<string> {
    console.log('[LLM] chat request:', { model: this.config.model, messages })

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
      console.error('[LLM] chat error:', response.status, errorText)
      const err = new Error(`LLM request failed: ${response.status} ${errorText}`)
      ;(err as any).code = 'LLM_FAILED'
      ;(err as any).provider = 'OpenAICompatibleLLMProvider'
      ;(err as any).status = response.status
      throw err
    }

    const data = await response.json()
    console.log('[LLM] chat response:', JSON.stringify(data).slice(0, 200))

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

    const rawPreview = content.slice(0, 120)
    console.log('[LLM] raw text preview:', rawPreview)
    return content
  }

  stream(messages: Message[], onChunk: (chunk: string) => void): void {
    console.log('[LLM] stream request:', { model: this.config.model, messages })

    fetch(`${this.config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        stream: true,
      }),
    })
      .then(response => {
        if (!response.ok) {
          throw new Error(`LLM stream failed: ${response.status}`)
        }
        const reader = response.body?.getReader()
        if (!reader) throw new Error('No response body')

        const decoder = new TextDecoder()
        let buffer = ''

        const readChunk = () => {
          reader.read().then(({ done, value }) => {
            if (done) {
              onChunk('[DONE]')
              return
            }

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const content = line.slice(6)
                if (content === '[DONE]') {
                  onChunk('[DONE]')
                } else {
                  try {
                    const parsed = JSON.parse(content)
                    const delta = parsed.choices?.[0]?.delta?.content
                    if (delta) {
                      onChunk(delta)
                    }
                  } catch {
                    // skip malformed lines
                  }
                }
              }
            }

            readChunk()
          })
        }

        readChunk()
      })
      .catch(err => {
        console.error('[LLM] stream error:', err)
        onChunk(`[ERROR] ${err.message}`)
      })
  }
}