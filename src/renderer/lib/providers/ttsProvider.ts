import { speakText, abortSpeech } from '../minimaxTTS'
import type { TTSProvider } from '../../types/providers'

export class MiniMaxTTSProvider implements TTSProvider {
  private voiceId: string

  constructor(voiceId: string = 'female-tianmei') {
    this.voiceId = voiceId
  }

  async speak(text: string): Promise<void> {
    console.log('[MiniMax TTS Provider] speak called, text length:', text.length)
    try {
      await speakText({ text, voiceId: this.voiceId })
    } catch (err) {
      if (err instanceof Error) {
        ;(err as any).provider = 'MiniMaxTTSProvider'
        if (!(err as any).code) {
          ;(err as any).code = 'TTS_FAILED'
        }
      }
      throw err
    }
  }

  abort(): void {
    abortSpeech()
  }
}