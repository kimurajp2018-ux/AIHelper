import { useState, useCallback, useRef, useEffect } from 'react'
import type { AssistantState, Message } from '../types/assistant'
import type { AuraAPI } from '../types/auraAPI'
import { StrictMicRecorder } from '../lib/audio/strictMicRecorder'
import { createMessage } from '../lib/mockReplies'

declare global {
  interface Window {
    auraAPI: AuraAPI
  }
}

export function useVoiceAssistantState() {
  const [state, setState] = useState<AssistantState>('idle')
  const [messages, setMessages] = useState<Message[]>([])
  const [isInterrupted, setIsInterrupted] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [interimTranscript, setInterimTranscript] = useState<string>('')
  const [audioLevel, setAudioLevel] = useState<number>(0)

  const recorderRef = useRef<StrictMicRecorder | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // ===== 模拟 speaking 时的音频电平波动 =====
  useEffect(() => {
    if (state !== 'speaking') {
      setAudioLevel(0)
      return
    }

    let lastValue = 0.3
    const interval = setInterval(() => {
      // 模拟语音波动：以 0.3-0.6 为基线，偶尔跳到 0.8-1.0
      const target = Math.random() > 0.3
        ? 0.25 + Math.random() * 0.4
        : 0.6 + Math.random() * 0.35
      lastValue = lastValue * 0.6 + target * 0.4
      setAudioLevel(lastValue)
    }, 60)

    return () => clearInterval(interval)
  }, [state])

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setAudioLevel(0)
    setState('idle')
  }, [])

  const handleMicClick = useCallback(async () => {
    setIsInterrupted(false)
    setErrorMessage(null)
    setInterimTranscript('')

    if (state === 'idle') {
      setState('recording')
      try {
        const recorder = new StrictMicRecorder()
        recorderRef.current = recorder
        recorder.setLevelCallback(setAudioLevel)
        await recorder.startRecording()
      } catch (err) {
        console.error('[Assistant] Failed to start recording:', err)
        const error = err as Error
        const code = (error as any).code || 'RECORDING_FAILED'
        setErrorMessage(code)
        setState('idle')
      }
    } else if (state === 'recording') {
      setAudioLevel(0)
      setState('transcribing')
      const recorder = recorderRef.current
      if (!recorder) {
        setErrorMessage('RECORDING_FAILED')
        setState('idle')
        return
      }
      try {
        const result = await recorder.stopRecording()
        if (result.audioSize === 0) {
          setErrorMessage('RECORDING_EMPTY')
          setState('idle')
          return
        }
        const sttResult = await window.auraAPI.transcribeAudio({
          audioBase64: result.audioBase64,
          mimeType: result.mimeType,
          language: 'zh-CN',
          audioSize: result.audioSize,
          durationMs: result.durationMs,
        })
        if (!sttResult.ok) {
          setErrorMessage(sttResult.code || 'STT_FAILED')
          setState('idle')
          return
        }
        const transcript = sttResult.text.trim()
        if (!transcript) {
          setErrorMessage('NO_SPEECH_DETECTED')
          setState('idle')
          return
        }
        setState('thinking')
        const convResult = await window.auraAPI.runManualTextTurn({ text: transcript })
        const userMsg = createMessage('user', transcript)
        const assistantMsg = createMessage('assistant', convResult.assistantText)
        setMessages(prev => [...prev, userMsg, assistantMsg])
        setState('speaking')
        if (convResult.audioBase64) {
          const audioBlob = base64ToBlob(convResult.audioBase64, 'audio/mpeg')
          const audioUrl = URL.createObjectURL(audioBlob)
          const audio = new Audio(audioUrl)
          audioRef.current = audio
          audio.onended = () => {
            URL.revokeObjectURL(audioUrl)
            audioRef.current = null
            setState('idle')
          }
          audio.onerror = () => {
            URL.revokeObjectURL(audioUrl)
            audioRef.current = null
            setErrorMessage('AUDIO_PLAYBACK_FAILED')
            setState('idle')
          }
          audio.play().catch(() => {
            URL.revokeObjectURL(audioUrl)
            audioRef.current = null
            setErrorMessage('AUDIO_PLAYBACK_FAILED')
            setState('idle')
          })
        } else {
          setState('idle')
        }
      } catch (err) {
        const code = (err as any).code || 'STT_FAILED'
        const messages: Record<string, string> = {
          'CONFIG_FAILED_LLM': 'LLM API Key 未配置，请先在设置中填写 LLM API Key',
          'CONFIG_FAILED_TTS': 'TTS API Key 未配置，请先在设置中填写 TTS API Key',
          'LLM_FAILED': 'LLM 服务请求失败，请检查 API Key 和网络',
          'TTS_FAILED': '语音合成失败，请检查 TTS API Key',
          'STT_FAILED': '语音识别失败',
          'RECORDING_FAILED': '录音启动失败',
          'AUDIO_PLAYBACK_FAILED': '音频播放失败',
          'NO_SPEECH_DETECTED': '未检测到语音，请靠近麦克风重试',
          'RECORDING_EMPTY': '录音为空，请重试',
        }
        setErrorMessage(messages[code] || `错误: ${code}`)
        setState('idle')
      }
    } else if (state === 'thinking' || state === 'transcribing') {
      if (recorderRef.current) {
        recorderRef.current.abort()
        recorderRef.current = null
      }
      setIsInterrupted(true)
      setTimeout(() => setIsInterrupted(false), 1500)
      setState('idle')
    } else if (state === 'speaking') {
      stopSpeaking()
    }
  }, [state, stopSpeaking])

  const revertToIdle = useCallback(() => {
    if (state !== 'idle') {
      if (recorderRef.current) {
        recorderRef.current.abort()
        recorderRef.current = null
      }
      stopSpeaking()
    }
  }, [state, stopSpeaking])

  const handleQuickAction = useCallback(async (actionLabel: string) => {
    const userMsg = createMessage('user', actionLabel)
    setMessages(prev => [...prev, userMsg])
    setState('thinking')
    try {
      const result = await window.auraAPI.runManualTextTurn({ text: actionLabel })
      const assistantMsg = createMessage('assistant', result.assistantText)
      setMessages(prev => [...prev, assistantMsg])
      setState('speaking')
      if (result.audioBase64) {
        const audioBlob = base64ToBlob(result.audioBase64, 'audio/mpeg')
        const audioUrl = URL.createObjectURL(audioBlob)
        const audio = new Audio(audioUrl)
        audioRef.current = audio
        audio.onended = () => {
          URL.revokeObjectURL(audioUrl)
          audioRef.current = null
          setState('idle')
        }
        audio.onerror = () => {
          URL.revokeObjectURL(audioUrl)
          audioRef.current = null
          setErrorMessage('AUDIO_PLAYBACK_FAILED')
          setState('idle')
        }
        audio.play().catch(() => {
          URL.revokeObjectURL(audioUrl)
          audioRef.current = null
          setState('idle')
        })
      } else {
        setState('idle')
      }
    } catch (err) {
      const code = (err as any).code || 'UNKNOWN'
      const messages: Record<string, string> = {
        'CONFIG_FAILED_LLM': 'LLM API Key 未配置，请先在设置中填写 LLM API Key',
        'CONFIG_FAILED_TTS': 'TTS API Key 未配置，请先在设置中填写 TTS API Key',
        'LLM_FAILED': 'LLM 服务请求失败',
        'TTS_FAILED': '语音合成失败',
      }
      setErrorMessage(messages[code] || `错误: ${code}`)
      setState('idle')
    }
  }, [])

  return {
    state,
    messages,
    isInterrupted,
    errorMessage,
    interimTranscript,
    audioLevel,
    handleMicClick,
    stopSpeaking,
    revertToIdle,
    handleQuickAction,
  }
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteCharacters = atob(base64)
  const byteNumbers = new Array(byteCharacters.length)
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i)
  }
  const byteArray = new Uint8Array(byteNumbers)
  return new Blob([byteArray], { type: mimeType })
}

