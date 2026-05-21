export type AudioPlayerState = 'idle' | 'loading' | 'playing' | 'stopped' | 'error'

export interface AudioPlayerCallbacks {
  onStarted?: () => void
  onEnded?: () => void
  onError?: (error: Error) => void
}

export class AudioPlayerController {
  private audio: HTMLAudioElement | null = null
  private state: AudioPlayerState = 'idle'
  private currentUrl: string | null = null
  private callbacks: AudioPlayerCallbacks = {}

  get isPlaying(): boolean {
    return this.state === 'playing'
  }

  get playerState(): AudioPlayerState {
    return this.state
  }

  onStarted(callback: () => void): void {
    this.callbacks.onStarted = callback
  }

  onEnded(callback: () => void): void {
    this.callbacks.onEnded = callback
  }

  onError(callback: (error: Error) => void): void {
    this.callbacks.onError = callback
  }

  async play(source: Blob | string): Promise<void> {
    this.stop()

    this.state = 'loading'
    const url = typeof source === 'string' ? source : URL.createObjectURL(source)
    this.currentUrl = url

    return new Promise((resolve, reject) => {
      this.audio = new Audio(url)
      this.audio.crossOrigin = 'anonymous'

      this.audio.onplay = () => {
        console.log('[AudioPlayer] playback started')
        this.state = 'playing'
        this.callbacks.onStarted?.()
      }

      this.audio.onended = () => {
        console.log('[AudioPlayer] playback ended')
        this.state = 'idle'
        this.cleanup()
        this.callbacks.onEnded?.()
        resolve()
      }

      this.audio.onerror = () => {
        console.error('[AudioPlayer] playback error')
        const error = new Error('音频播放失败')
        this.state = 'error'
        this.cleanup()
        this.callbacks.onError?.(error)
        reject(error)
      }

      this.audio.play().catch((err) => {
        this.state = 'error'
        this.cleanup()
        const error = err instanceof Error ? err : new Error(String(err))
        this.callbacks.onError?.(error)
        reject(error)
      })
    })
  }

  stop(): void {
    if (this.audio) {
      this.audio.pause()
      this.audio.currentTime = 0
      this.audio.src = ''
      this.audio = null
    }
    this.cleanup()
    this.state = 'stopped'
    console.log('[AudioPlayer] stopped')
  }

  private cleanup(): void {
    if (this.currentUrl) {
      URL.revokeObjectURL(this.currentUrl)
      this.currentUrl = null
    }
  }
}

export const audioPlayer = new AudioPlayerController()