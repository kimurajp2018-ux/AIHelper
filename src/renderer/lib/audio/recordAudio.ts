/**
 * recordAudio - 3-second audio recording utility using MediaRecorder
 * Used for STT testing - records microphone and returns base64 audio
 */

const LOG_PREFIX = '[Aura STT]'

export interface RecordAudioResult {
  audioBase64: string
  audioSize: number
  mimeType: string
  durationMs: number
}

export interface RecordAudioError {
  code: 'MEDIA_ERROR' | 'RECORDING_FAILED' | 'PERMISSION_DENIED'
  message: string
}

function log(...args: unknown[]) {
  console.log(LOG_PREFIX, ...args)
}

function getSupportedMimeType(): string {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg',
    'audio/mp4',
  ]
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) {
      log('Supported MIME type:', type)
      return type
    }
  }
  log('WARNING: No preferred MIME type supported, using default')
  return 'audio/webm'
}

/**
 * Record 3 seconds of audio from the default microphone
 * Returns base64 encoded audio
 */
export async function recordAudio(durationMs: number = 3000): Promise<RecordAudioResult> {
  log('recordAudio started, duration:', durationMs)

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw Object.assign(new Error('navigator.mediaDevices.getUserMedia not supported'), {
      code: 'MEDIA_ERROR',
    })
  }

  // Request microphone access
  let mediaStream: MediaStream
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
      },
    })
    log('Microphone access granted')
  } catch (err) {
    const error = err as Error
    log('Microphone access denied:', error.message)
    throw Object.assign(new Error('Microphone access denied: ' + error.message), {
      code: 'PERMISSION_DENIED',
    })
  }

  const mimeType = getSupportedMimeType()
  const mediaRecorder = new MediaRecorder(mediaStream, { mimeType })
  const audioChunks: Blob[] = []

  return new Promise((resolve, reject) => {
    const startTime = Date.now()

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data)
        log('chunk received, size:', event.data.size)
      }
    }

    mediaRecorder.onerror = (event) => {
      log('MediaRecorder error:', event)
      cleanup()
      reject(Object.assign(new Error('MediaRecorder error'), { code: 'RECORDING_FAILED' }))
    }

    mediaRecorder.onstop = () => {
      log('MediaRecorder stopped, chunks:', audioChunks.length)

      if (audioChunks.length === 0) {
        cleanup()
        reject(Object.assign(new Error('No audio recorded'), { code: 'RECORDING_FAILED' }))
        return
      }

      const audioBlob = new Blob(audioChunks, { type: mimeType })
      const audioSize = audioBlob.size
      const actualDuration = Date.now() - startTime

      log('audio size:', audioSize, 'duration:', actualDuration, 'ms')

      // Convert to base64
      const reader = new FileReader()
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1]
        log('base64 length:', base64.length)
        cleanup()
        resolve({
          audioBase64: base64,
          audioSize,
          mimeType,
          durationMs: actualDuration,
        })
      }
      reader.onerror = () => {
        cleanup()
        reject(Object.assign(new Error('Failed to convert audio to base64'), { code: 'RECORDING_FAILED' }))
      }
      reader.readAsDataURL(audioBlob)
    }

    function cleanup() {
      mediaStream.getTracks().forEach(track => track.stop())
      log('MediaStream tracks stopped')
    }

    // Start recording
    mediaRecorder.start(100) // Collect data every 100ms
    log('recording started, state:', mediaRecorder.state)

    // Stop after duration
    setTimeout(() => {
      if (mediaRecorder.state === 'recording') {
        mediaRecorder.stop()
        log('recording stopped by timer')
      }
    }, durationMs)
  })
}