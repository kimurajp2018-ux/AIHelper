/**
 * recordWav - 16-bit mono WAV recording utility using Web Audio API
 * Records microphone audio and outputs proper WAV format for STT testing
 */

const LOG_PREFIX = '[Aura STT]'

export interface RecordWavResult {
  audioBase64: string
  audioSize: number
  mimeType: string
  sampleRate: number
  channels: number
  bitDepth: number
  durationMs: number
}

export interface RecordWavError {
  code: 'MEDIA_ERROR' | 'RECORDING_FAILED' | 'PERMISSION_DENIED' | 'CONTEXT_ERROR'
  message: string
}

function log(...args: unknown[]) {
  console.log(LOG_PREFIX, ...args)
}

/**
 * Convert Float32 samples to 16-bit PCM
 */
function floatTo16BitPCM(floatSamples: Float32Array): Int16Array {
  const pcm = new Int16Array(floatSamples.length)
  for (let i = 0; i < floatSamples.length; i++) {
    const s = Math.max(-1, Math.min(1, floatSamples[i]))
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
  }
  return pcm
}

/**
 * Simple linear interpolation resample
 * From inputRate to outputRate
 */
function resample(samples: Float32Array, inputRate: number, outputRate: number): Float32Array {
  if (inputRate === outputRate) return samples

  const ratio = inputRate / outputRate
  const outputLength = Math.round(samples.length / ratio)
  const result = new Float32Array(outputLength)

  for (let i = 0; i < outputLength; i++) {
    const srcIndex = i * ratio
    const srcIndexFloor = Math.floor(srcIndex)
    const srcIndexCeil = Math.min(srcIndexFloor + 1, samples.length - 1)
    const frac = srcIndex - srcIndexFloor
    result[i] = samples[srcIndexFloor] * (1 - frac) + samples[srcIndexCeil] * frac
  }

  return result
}

/**
 * Generate standard WAV file with RIFF header
 */
function generateWav(samples: Float32Array, sampleRate: number, channels: number, bitDepth: number): ArrayBuffer {
  const bytesPerSample = bitDepth / 8
  const numSamples = samples.length
  const dataSize = numSamples * bytesPerSample * channels
  const headerSize = 44

  const buffer = new ArrayBuffer(headerSize + dataSize)
  const view = new DataView(buffer)

  // RIFF header
  writeString(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(view, 8, 'WAVE')

  // fmt chunk
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // chunk size
  view.setUint16(20, 1, true) // audio format = 1 (PCM)
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * channels * bytesPerSample, true) // byte rate
  view.setUint16(32, channels * bytesPerSample, true) // block align
  view.setUint16(34, bitDepth, true)

  // data chunk
  writeString(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  // Convert to 16-bit PCM and write samples
  const pcm = floatTo16BitPCM(samples)
  let offset = 44
  for (let i = 0; i < pcm.length; i++) {
    view.setInt16(offset, pcm[i], true)
    offset += 2
  }

  return buffer
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i))
  }
}

/**
 * Verify WAV header is valid
 */
function verifyWavHeader(buffer: ArrayBuffer): boolean {
  const view = new DataView(buffer)
  const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3))
  const wave = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11))
  return riff === 'RIFF' && wave === 'WAVE'
}

/**
 * Record 3 seconds of audio from the default microphone
 * Returns 16-bit mono WAV at target sample rate
 */
export async function recordWav(durationMs: number = 3000, targetSampleRate: number = 16000): Promise<RecordWavResult> {
  log('WAV recording started, duration:', durationMs, 'target sampleRate:', targetSampleRate)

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

  // Create AudioContext
  let audioContext: AudioContext
  try {
    audioContext = new AudioContext()
  } catch (err) {
    mediaStream.getTracks().forEach(track => track.stop())
    throw Object.assign(new Error('Failed to create AudioContext'), { code: 'CONTEXT_ERROR' })
  }

  log('AudioContext sampleRate:', audioContext.sampleRate)

  const source = audioContext.createMediaStreamSource(mediaStream)
  const bufferSize = 4096

  return new Promise((resolve, reject) => {
    const scriptProcessor = source.context.createScriptProcessor(bufferSize, 1, 1)
    const samples: Float32Array[] = []
    const startTime = Date.now()

    scriptProcessor.onaudioprocess = (event: AudioProcessingEvent) => {
      if (event.inputBuffer && event.inputBuffer.numberOfChannels > 0) {
        const channelData = event.inputBuffer.getChannelData(0)
        samples.push(new Float32Array(channelData))
      }
    }

    // Note: ScriptProcessorNode doesn't have onerror - errors manifest as exception in audioprocess

    // Connect nodes
    source.connect(scriptProcessor)
    scriptProcessor.connect(audioContext.destination)

    function cleanup() {
      try {
        scriptProcessor.disconnect()
        source.disconnect()
        mediaStream.getTracks().forEach(track => track.stop())
        audioContext.close()
      } catch {
        // Ignore cleanup errors
      }
      log('AudioContext and MediaStream closed')
    }

    // Stop recording after duration
    const timeoutId = setTimeout(() => {
      if (scriptProcessor) {
        try {
          scriptProcessor.disconnect()
        } catch {
          // Already disconnected
        }
      }
    }, durationMs)

    // Give a small buffer beyond the timeout to collect remaining samples
    setTimeout(() => {
      clearTimeout(timeoutId)

      if (samples.length === 0) {
        cleanup()
        reject(Object.assign(new Error('No audio recorded'), { code: 'RECORDING_FAILED' }))
        return
      }

      // Concatenate all samples
      const totalLength = samples.reduce((acc, s) => acc + s.length, 0)
      const allSamples = new Float32Array(totalLength)
      let offset = 0
      for (const chunk of samples) {
        allSamples.set(chunk, offset)
        offset += chunk.length
      }

      log('Total samples collected:', allSamples.length, 'at', audioContext.sampleRate, 'Hz')

      // Resample to target rate
      log('resample target:', targetSampleRate)
      const resampled = resample(allSamples, audioContext.sampleRate, targetSampleRate)
      log('Resampled samples:', resampled.length, 'at', targetSampleRate, 'Hz')

      // Generate WAV
      const wavBuffer = generateWav(resampled, targetSampleRate, 1, 16)
      const actualDuration = Date.now() - startTime

      log('WAV generated, size:', wavBuffer.byteLength, 'bytes')

      // Verify header
      if (!verifyWavHeader(wavBuffer)) {
        cleanup()
        reject(Object.assign(new Error('WAV header verification failed'), { code: 'RECORDING_FAILED' }))
        return
      }
      log('WAV header check: RIFF/WAVE OK')

      // Convert to base64
      const bytes = new Uint8Array(wavBuffer)
      let binary = ''
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i])
      }
      const base64 = btoa(binary)

      log('base64 length:', base64.length)
      log('request sent to main')

      cleanup()
      resolve({
        audioBase64: base64,
        audioSize: wavBuffer.byteLength,
        mimeType: 'audio/wav',
        sampleRate: targetSampleRate,
        channels: 1,
        bitDepth: 16,
        durationMs: actualDuration,
      })
    }, durationMs + 100)
  })
}