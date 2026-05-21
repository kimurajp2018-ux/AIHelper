import { useState, useCallback, useRef } from 'react'
import type { AudioLevelData, PermissionStatus, UseMicrophoneInputReturn } from '../types/audio'
import { normalizeAudioLevel, smoothLevel } from '../lib/audio/audioLevel'

const LOG_PREFIX = '[Aura Mic]'
const LOG_THROTTLE_MS = 1000

const ALLOWED_MIC_KEYWORDS = [
  'steinberg',
  'ur22',
]

const VISUAL_GAIN = 60
const NOISE_FLOOR = 0.002

const ERROR_MESSAGES: Record<string, string> = {
  NotAllowedError: '没有获得麦克风权限，暂时听不到你的声音。',
  NotFoundError: '没有检测到麦克风设备。',
  NotReadableError: '麦克风可能被其他应用占用了。',
  NotSupportedError: '当前浏览器不支持麦克风访问。',
  default: '无法访问麦克风，请检查系统设置。',
}

function isAllowedMicDevice(label: string): boolean {
  const normalized = label.toLowerCase()
  return ALLOWED_MIC_KEYWORDS.some(keyword => normalized.includes(keyword))
}

function getFriendlyError(error: Error): string {
  return ERROR_MESSAGES[error.name] || ERROR_MESSAGES.default
}

function log(...args: unknown[]) {
  console.log(LOG_PREFIX, ...args)
}

function warn(...args: unknown[]) {
  console.warn(LOG_PREFIX, ...args)
}

export function useMicrophoneInput(): UseMicrophoneInputReturn {
  const [audioLevel, setAudioLevel] = useState<number>(0)
  const [audioLevelData, setAudioLevelData] = useState<AudioLevelData>({ current: 0, average: 0, peak: 0 })
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('pending')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isActive, setIsActive] = useState(false)
  const [currentDeviceLabel, setCurrentDeviceLabel] = useState<string | null>(null)
  const [simulateAudioLevel, setSimulateAudioLevel] = useState(false)

  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const previousLevelRef = useRef<number>(0)
  const previousVisualRef = useRef<number>(0)
  const frameCountRef = useRef<number>(0)
  const lastAudioLogRef = useRef<number>(0)

  const stopListening = useCallback(() => {
    log('stopListening called, releasing resources')

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    if (analyserRef.current) {
      analyserRef.current = null
    }

    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop())
      log('MediaStream tracks stopped')
      mediaStreamRef.current = null
    }

    setIsActive(false)
    setAudioLevel(0)
    setAudioLevelData({ current: 0, average: 0, peak: 0 })
    previousLevelRef.current = 0
    frameCountRef.current = 0
    log('Resources released')
  }, [])

  const startListening = useCallback(async () => {
    log('startListening called')
    setErrorMessage(null)
    setPermissionStatus('pending')

    if (!navigator.mediaDevices) {
      log('ERROR: navigator.mediaDevices does not exist')
      setPermissionStatus('denied')
      setErrorMessage(getFriendlyError(new Error('NotSupportedError')))
      return
    }

    // Step 1: Enumerate all audio input devices
    log('Enumerating audio input devices...')
    let allDevices: MediaDeviceInfo[] = []
    try {
      allDevices = await navigator.mediaDevices.enumerateDevices()
    } catch (err) {
      log('ERROR: enumerateDevices failed:', err)
      setPermissionStatus('denied')
      setErrorMessage('无法枚举音频设备。')
      return
    }

    const audioInputs = allDevices.filter(d => d.kind === 'audioinput')
    log(`Found ${audioInputs.length} audio input device(s)`)
    console.table(audioInputs.map(d => ({ label: d.label || '(no label)', deviceId: d.deviceId, kind: d.kind })))

    // Step 2: Filter to only allowed devices
    const allowedInputs = audioInputs.filter(d => isAllowedMicDevice(d.label || ''))
    log('allowed inputs:', allowedInputs)

    if (allowedInputs.length === 0) {
      // List all detected inputs for debugging
      const allLabels = audioInputs.map(d => d.label || '(empty)')
      log('ERROR: No Steinberg UR22mkII found. All detected inputs:', allLabels)
      setPermissionStatus('denied')
      setErrorMessage(
        '未检测到 Steinberg UR22mkII 输入设备。Aura 只允许使用 Steinberg UR22mkII 作为语音输入。请检查声卡连接、Windows 输入设备、Chrome/Electron 麦克风权限，然后刷新重试。'
      )
      return
    }

    // Step 3: Use the first allowed device
    const selectedInput = allowedInputs[0]
    log('selected input:', selectedInput.label)
    log('selected deviceId:', selectedInput.deviceId)

    // Step 4: Request stream with exact deviceId
    log('Requesting microphone access via getUserMedia with exact deviceId')
    let stream: MediaStream | null = null
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: { exact: selectedInput.deviceId },
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
    } catch (err) {
      const error = err as Error
      log('ERROR: getUserMedia failed:', error)
      setPermissionStatus('denied')
      setErrorMessage(getFriendlyError(error))
      return
    }

    // Step 5: Verify actual track is allowed device
    const audioTrack = stream.getAudioTracks()[0]
    const actualLabel = audioTrack?.label || ''
    log('actual track label:', actualLabel)
    log('actual track settings:', audioTrack?.getSettings ? audioTrack.getSettings() : 'N/A')

    if (!isAllowedMicDevice(actualLabel)) {
      warn('Blocked non-allowed input device:', actualLabel)
      stream.getTracks().forEach(track => track.stop())
      setPermissionStatus('denied')
      setErrorMessage(
        `当前输入设备 "${actualLabel}" 不是 Steinberg UR22mkII，已阻止使用。请在浏览器/系统麦克风设置中允许 Steinberg UR22mkII。`
      )
      return
    }

    log('Device verified, setting up audio processing...')
    setCurrentDeviceLabel(actualLabel)
    mediaStreamRef.current = stream
    setPermissionStatus('granted')

    const audioContext = new AudioContext()
    audioContextRef.current = audioContext
    log(`AudioContext created, state: ${audioContext.state}`)

    const source = audioContext.createMediaStreamSource(stream)
    const analyser = audioContext.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.5
    source.connect(analyser)
    analyserRef.current = analyser

    const timeDomainDataArray = new Uint8Array(analyser.frequencyBinCount)
    let peak = 0
    let visualPeak = 0

    const updateLevel = () => {
      if (!analyserRef.current) return

      analyserRef.current.getByteTimeDomainData(timeDomainDataArray)

      let sum = 0
      for (let i = 0; i < timeDomainDataArray.length; i++) {
        const sample = (timeDomainDataArray[i] - 128) / 128
        sum += sample * sample
      }
      const rawRms = Math.sqrt(sum / timeDomainDataArray.length)

      const rawLevel = normalizeAudioLevel(rawRms, 1)
      const smoothedLevel = smoothLevel(rawLevel, previousLevelRef.current, 0.3)
      previousLevelRef.current = smoothedLevel

      const normalizedRms = Math.max(0, rawRms - NOISE_FLOOR)
      const visualLevel = Math.min(1, normalizedRms * VISUAL_GAIN)
      const smoothedVisual = previousVisualRef.current * 0.7 + visualLevel * 0.3
      previousVisualRef.current = smoothedVisual

      const current = clampLevel(smoothedVisual)
      if (current > peak) peak = current
      if (visualLevel > visualPeak) visualPeak = visualLevel

      const now = Date.now()
      if (now - lastAudioLogRef.current >= LOG_THROTTLE_MS) {
        log(`[AUDIO] rawRms=${rawRms.toFixed(4)}, visual=${visualLevel.toFixed(4)}, smoothedVis=${smoothedVisual.toFixed(4)}, current=${current.toFixed(4)}, peak=${peak.toFixed(4)}`)
        lastAudioLogRef.current = now
      }

      setAudioLevelData({
        current,
        average: smoothedVisual,
        peak: clampLevel(peak * 0.8),
      })

      frameCountRef.current++
      if (frameCountRef.current % 2 === 0) {
        setAudioLevel(current)
      }

      animationFrameRef.current = requestAnimationFrame(updateLevel)
    }

    // Simulation mode for UI testing
    if (simulateAudioLevel) {
      const simUpdate = () => {
        const sim = (Math.sin(Date.now() / 200) + 1) / 2
        setAudioLevel(sim)
        setAudioLevelData({ current: sim, average: sim, peak: sim })
        if (simulateAudioLevel) {
          requestAnimationFrame(simUpdate)
        }
      }
      requestAnimationFrame(simUpdate)
    } else {
      setIsActive(true)
      log('Starting audio level analysis loop with getByteTimeDomainData')
      animationFrameRef.current = requestAnimationFrame(updateLevel)
    }
  }, [stopListening, simulateAudioLevel])

  return {
    audioLevel,
    audioLevelData,
    permissionStatus,
    errorMessage,
    isActive,
    currentDeviceLabel,
    simulateAudioLevel,
    setSimulateAudioLevel,
    startListening,
    stopListening,
  }
}

function clampLevel(level: number, min: number = 0, max: number = 1): number {
  return Math.max(min, Math.min(max, level))
}