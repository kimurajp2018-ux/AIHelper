import { useState, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import '../types/auraAPI'
import { recordWav } from '../lib/audio/recordWav'

// ============================================================
// Provider Options
// ============================================================
const llmProviderOptions = [
  { value: 'minimax', label: 'MiniMax' },
  { value: 'openai-compatible', label: 'OpenAI Compatible' },
  { value: 'ollama-cloud', label: 'Ollama Cloud' },
]

const llmModelOptions = [
  { value: 'MiniMax-M2.7', label: 'MiniMax-M2.7 (文本)' },
  { value: 'MiniMax-Text-01', label: 'MiniMax-Text-01' },
  { value: 'gpt-4o', label: 'GPT-4o' },
  { value: 'gpt-4o-mini', label: 'GPT-4o-mini' },
  { value: 'gpt-3.5-turbo', label: 'GPT-3.5-turbo' },
  { value: 'llama3', label: 'Llama3 (Ollama)' },
  { value: 'qwen2', label: 'Qwen2 (Ollama)' },
]

const llmBaseUrlOptions = [
  { value: 'https://api.minimaxi.com/v1', label: 'MiniMax API' },
  { value: 'https://api.openai.com/v1', label: 'OpenAI API' },
  { value: 'https://localhost:11434/v1', label: 'Ollama (本地)' },
]

const ttsProviderOptions = [
  { value: 'minimax-tts', label: 'MiniMax TTS' },
  { value: 'placeholder-tts', label: 'Placeholder (测试用)' },
]

const voiceOptions = [
  { value: 'female-tianmei', label: '甜美女性音色' },
  { value: 'female-yujie', label: '御姐音色' },
  { value: 'female-chengshu', label: '成熟女性音色' },
  { value: 'female-shaonv', label: '少女音色' },
  { value: 'male-qn-jingying', label: '精英青年音色' },
  { value: 'male-qn-badao', label: '霸道青年音色' },
  { value: 'male-qn-daxuesheng', label: '青年大学生音色' },
  { value: 'male-qn-qingse', label: '青涩青年音色' },
  { value: 'female-tianmei-jingpin', label: '甜美精品女性音色 beta' },
  { value: 'female-yujie-jingpin', label: '御姐精品音色 beta' },
  { value: 'female-chengshu-jingpin', label: '成熟精品女性音色 beta' },
  { value: 'female-shaonv-jingpin', label: '少女精品音色 beta' },
]

const sttProviderOptions = [
  { value: 'manual-text', label: '手动文本输入' },
  { value: 'nvidia-parakeet-asr', label: 'NVIDIA Parakeet ASR (experimental)' },
  { value: 'whisper-compatible', label: 'Whisper Compatible' },
  { value: 'openai-compatible-stt', label: 'OpenAI Compatible STT' },
  { value: 'placeholder-stt', label: 'Placeholder (测试用)' },
  { value: 'webspeech-disabled-strict', label: 'WebSpeech (已禁用)' },
]

const sttLanguageOptions = [
  { value: 'zh-CN', label: '中文' },
  { value: 'en-US', label: 'English' },
  { value: 'ja-JP', label: '日本語' },
  { value: 'ko-KR', label: '한국어' },
]

// ============================================================
// Types
// ============================================================
interface SettingsState {
  llm: {
    provider: string
    baseUrl: string
    model: string
    apiKeySuffix: string
  }
  tts: {
    provider: string
    endpoint: string
    model: string
    voiceId: string
    apiKeySuffix: string
  }
  stt: {
    provider: string
    baseUrl: string
    model: string
    language: string
    server?: string
    functionId?: string
    endpointPath?: string
    apiKeySuffix: string
  }
}

type TestPhase = 'idle' | 'llm' | 'tts' | 'stt' | 'stt-recording' | 'full'

interface TestResult {
  phase: TestPhase
  status: 'success' | 'error'
  message: string
  details?: Record<string, unknown>
}

// ============================================================
// Component
// ============================================================
export default function SettingsPanel() {
  const [settings, setSettings] = useState<SettingsState | null>(null)
  const [manualText, setManualText] = useState('')
  const [saved, setSaved] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  // LLM input fields
  const [llmProvider, setLlmProvider] = useState('minimax')
  const [llmApiKey, setLlmApiKey] = useState('')
  const [llmBaseUrl, setLlmBaseUrl] = useState('')
  const [llmModel, setLlmModel] = useState('')

  // TTS input fields
  const [ttsProvider, setTtsProvider] = useState('minimax-tts')
  const [ttsApiKey, setTtsApiKey] = useState('')
  const [ttsEndpoint, setTtsEndpoint] = useState('')
  const [ttsModel, setTtsModel] = useState('')
  const [ttsVoiceId, setTtsVoiceId] = useState('')

  // STT input fields
  const [sttProvider, setSttProvider] = useState('manual-text')
  const [sttApiKey, setSttApiKey] = useState('')
  const [sttBaseUrl, setSttBaseUrl] = useState('')
  const [sttModel, setSttModel] = useState('')
  const [sttLanguage, setSttLanguage] = useState('zh-CN')
  const [sttServer, setSttServer] = useState('')
  const [sttFunctionId, setSttFunctionId] = useState('')
  const [sttEndpointPath, setSttEndpointPath] = useState('')

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setError(null)
    try {
      console.log('[SettingsPanel] window.auraAPI:', window.auraAPI)
      if (!window.auraAPI) {
        throw new Error('window.auraAPI is undefined. Preload not loaded.')
      }
      console.log('[SettingsPanel] calling getSettings')
      const safe = await window.auraAPI.getSettings()
      console.log('[SettingsPanel] settings loaded:', safe)
      setSettings(safe)

      // LLM
      setLlmProvider(safe.llm.provider)
      setLlmBaseUrl(safe.llm.baseUrl)
      setLlmModel(safe.llm.model)

      // TTS
      setTtsProvider(safe.tts.provider)
      setTtsEndpoint(safe.tts.endpoint)
      setTtsModel(safe.tts.model)
      setTtsVoiceId(safe.tts.voiceId)

      // STT
      setSttProvider(safe.stt.provider)
      setSttBaseUrl(safe.stt.baseUrl)
      setSttModel(safe.stt.model)
      setSttLanguage(safe.stt.language)
      setSttServer(safe.stt.server || '')
      setSttFunctionId(safe.stt.functionId || '')
      setSttEndpointPath(safe.stt.endpointPath || '')
    } catch (err) {
      console.error('[SettingsPanel] failed to load settings:', err)
      const errorMessage = err instanceof Error ? err.message : String(err)
      setError(errorMessage)
    }
  }

  const testTTS = useCallback(async () => {
    setTesting(true)
    setTestResult(null)

    try {
      const result = await window.auraAPI.testTTS({ text: '测试。' })

      if (result.ok) {
        setTestResult({
          phase: 'tts',
          status: 'success',
          message: 'TTS_SUCCESS',
          details: {
            provider: result.provider,
            voiceId: result.voiceId,
            model: result.model,
            duration_ms: result.duration_ms,
            usage_characters: result.usage_characters,
          },
        })

        if (result.audioBase64) {
          const audioBlob = base64ToBlob(result.audioBase64, 'audio/mpeg')
          const audioUrl = URL.createObjectURL(audioBlob)
          const audio = new Audio(audioUrl)
          audio.onended = () => URL.revokeObjectURL(audioUrl)
          audio.play().catch(console.error)
        }
      } else {
        setTestResult({
          phase: 'tts',
          status: 'error',
          message: result.code || 'TTS_FAILED',
          details: {
            provider: result.provider,
            trace_id: result.trace_id,
            error: result.error,
          },
        })
      }
    } catch (err) {
      const error = err as Error
      setTestResult({
        phase: 'tts',
        status: 'error',
        message: 'TTS_FAILED',
        details: { error: error.message },
      })
    } finally {
      setTesting(false)
    }
  }, [])

  const testLLM = useCallback(async () => {
    setTesting(true)
    setTestResult(null)

    try {
      const result = await window.auraAPI.testLLM({
        prompt: '请用一句话回答：你是谁？',
      })

      if (result.ok) {
        setTestResult({
          phase: 'llm',
          status: 'success',
          message: 'LLM_SUCCESS',
          details: {
            provider: result.provider,
            model: result.model,
            responseLength: result.responseLength,
            displayPreview: result.displayPreview,
            speechPreview: result.speechPreview,
          },
        })
      } else {
        setTestResult({
          phase: 'llm',
          status: 'error',
          message: result.code || 'LLM_FAILED',
          details: {
            provider: result.provider,
            baseUrl: settings?.llm.baseUrl,
            model: result.model,
            status: result.status,
            error: result.error,
          },
        })
      }
    } catch (err) {
      const error = err as Error
      setTestResult({
        phase: 'llm',
        status: 'error',
        message: 'LLM_FAILED',
        details: { error: error.message },
      })
    } finally {
      setTesting(false)
    }
  }, [settings])

  const testSTT = useCallback(async () => {
    console.log('[Aura STT] test clicked, provider:', sttProvider, 'language:', sttLanguage)
    setTesting(true)
    setTestResult(null)

    // Step 1: Record 3 seconds of audio
    setTestResult({
      phase: 'stt-recording',
      status: 'success',
      message: 'RECORDING',
      details: { status: '正在录音，请稍候...' },
    })

    let audioData: { audioBase64: string; audioSize: number; mimeType: string; sampleRate: number; channels: number; bitDepth: number; durationMs: number } | null = null

    try {
      console.log('[Aura STT] recording started')
      audioData = await recordWav(3000, 16000)
      console.log('[Aura STT] recording stopped, audio size:', audioData.audioSize)
      console.log('[Aura STT] audioBase64 length:', audioData.audioBase64.length)
      console.log('[Aura STT] WAV params - mimeType:', audioData.mimeType, 'sampleRate:', audioData.sampleRate, 'channels:', audioData.channels, 'bitDepth:', audioData.bitDepth)
    } catch (err) {
      const error = err as Error
      console.error('[Aura STT] recording failed:', error.message)
      setTestResult({
        phase: 'stt',
        status: 'error',
        message: 'RECORDING_FAILED',
        details: { error: error.message },
      })
      setTesting(false)
      return
    }

    // Step 2: Send to STT service
    console.log('[Aura STT] request sent to main')
    setTestResult({
      phase: 'stt',
      status: 'success',
      message: 'PROCESSING',
      details: { status: '正在识别...', audioSize: audioData.audioSize },
    })

    try {
      const result = await window.auraAPI.transcribeAudio({
        audioBase64: audioData.audioBase64,
        mimeType: audioData.mimeType,
        language: sttLanguage,
        audioSize: audioData.audioSize,
        durationMs: audioData.durationMs,
        sampleRate: audioData.sampleRate,
        channels: audioData.channels,
        bitDepth: audioData.bitDepth,
      })

      console.log('[Aura STT] result ok:', result.ok, 'text:', result.text, 'error:', result.error)

      if (result.ok) {
        setTestResult({
          phase: 'stt',
          status: 'success',
          message: 'STT_SUCCESS',
          details: {
            provider: result.provider,
            text: result.text || '(empty)',
            audioSize: audioData.audioSize,
          },
        })
      } else {
        // Check if provider is not implemented
        const isNotImplemented = result.code === 'STT_PROVIDER_NOT_IMPLEMENTED'
        const errorMessage = isNotImplemented
          ? '当前 STT Provider 尚未接入真实识别接口'
          : result.error || 'STT_FAILED'

        console.error('[Aura STT] provider not implemented:', result.code)
        setTestResult({
          phase: 'stt',
          status: 'error',
          message: isNotImplemented ? 'STT_NOT_IMPLEMENTED' : (result.code || 'STT_FAILED'),
          details: {
            error: errorMessage,
            code: result.code,
            trace_id: result.trace_id,
            audioSize: audioData.audioSize,
            mimeType: audioData.mimeType,
            sampleRate: audioData.sampleRate,
            channels: audioData.channels,
            bitDepth: audioData.bitDepth,
          },
        })
      }
    } catch (err) {
      const error = err as Error
      console.error('[Aura STT] exception:', error.message)
      setTestResult({
        phase: 'stt',
        status: 'error',
        message: 'STT_FAILED',
        details: { error: error.message },
      })
    } finally {
      setTesting(false)
    }
  }, [sttProvider, sttLanguage])

  const testFullChain = useCallback(async () => {
    if (!manualText.trim()) {
      setTestResult({
        phase: 'full',
        status: 'error',
        message: 'INPUT_TEXT_MISSING',
      })
      return
    }

    setTesting(true)
    setTestResult(null)

    try {
      const result = await window.auraAPI.runManualTextTurn({ text: manualText.trim() })

      setTestResult({
        phase: 'full',
        status: 'success',
        message: 'FULL_CHAIN_SUCCESS',
        details: {
          userText: result.userText,
          assistantText: result.assistantText,
          speechText: result.speechText,
        },
      })

      setManualText('')
    } catch (err) {
      const error = err as Error
      setTestResult({
        phase: 'full',
        status: 'error',
        message: (error as any).code || 'UNKNOWN',
        details: {
          provider: (error as any).provider,
          trace_id: (error as any).trace_id,
          error: error.message,
        },
      })
    } finally {
      setTesting(false)
    }
  }, [manualText])

  const handleSave = async () => {
    try {
      const result = await window.auraAPI.saveSettings({
        llm: {
          provider: llmProvider,
          baseUrl: llmBaseUrl,
          model: llmModel,
          apiKey: llmApiKey || undefined,
        },
        tts: {
          provider: ttsProvider,
          endpoint: ttsEndpoint,
          model: ttsModel,
          voiceId: ttsVoiceId,
          apiKey: ttsApiKey || undefined,
        },
        stt: {
          provider: sttProvider,
          baseUrl: sttBaseUrl,
          model: sttModel,
          apiKey: sttApiKey || undefined,
          language: sttLanguage,
          server: sttServer || undefined,
          functionId: sttFunctionId || undefined,
          endpointPath: sttEndpointPath || undefined,
        },
      })

      if (result.ok) {
        setSaved(true)
        setLlmApiKey('')
        setTtsApiKey('')
        setSttApiKey('')
        await loadSettings()
        setTimeout(() => setSaved(false), 2000)
      }
    } catch (err) {
      console.error('[Settings] save failed:', err)
    }
  }

  const renderTestResult = () => {
    if (!testResult) return null

    const { status, message, details } = testResult

    if (status === 'success') {
      return (
        <div className="mt-3 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
          <p className="text-xs text-green-400 font-medium">✅ {message}</p>
          {details && (
            <div className="mt-2 space-y-1">
              {Object.entries(details).map(([k, v]) => (
                <p key={k} className="text-xs text-green-400/70">
                  {k}: {String(v).slice(0, 100)}
                </p>
              ))}
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
        <p className="text-xs text-red-400 font-medium">❌ {message}</p>
        {details && (
          <div className="mt-2 space-y-1">
            {Object.entries(details).map(([k, v]) => (
              <p key={k} className="text-xs text-red-400/70">
                {k}: {String(v).slice(0, 200)}
              </p>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6">
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 mb-4">
          <p className="text-sm text-red-400 font-medium mb-2">加载设置失败</p>
          <p className="text-xs text-red-400/70">{error}</p>
        </div>
        <button
          onClick={() => loadSettings()}
          className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-text-primary text-sm hover:bg-white/20 transition-colors"
        >
          重试
        </button>
      </div>
    )
  }

  if (!settings) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-text-muted">加载中...</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <h2 className="text-lg font-semibold text-text-primary mb-6">设置</h2>

      <div className="flex-1 overflow-y-auto space-y-6 pr-2">

        {/* LLM Configuration */}
        <section>
          <h3 className="text-sm font-medium text-text-primary mb-4 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
            LLM 模型配置
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-text-muted mb-1.5">Provider</label>
              <select
                value={llmProvider}
                onChange={(e) => setLlmProvider(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
              >
                {llmProviderOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-background-primary">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-text-muted mb-1.5">API 密钥</label>
              <input
                type="password"
                value={llmApiKey}
                onChange={(e) => setLlmApiKey(e.target.value)}
                placeholder={settings.llm.apiKeySuffix ? `已保存 ${settings.llm.apiKeySuffix}` : '输入新的 API 密钥'}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs text-text-muted mb-1.5">API Base URL</label>
              <select
                value={llmBaseUrl}
                onChange={(e) => setLlmBaseUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
              >
                {llmBaseUrlOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-background-primary">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-text-muted mb-1.5">模型</label>
              <select
                value={llmModel}
                onChange={(e) => setLlmModel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
              >
                {llmModelOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-background-primary">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={testLLM}
              disabled={testing}
              className="w-full py-2 rounded-xl text-sm font-medium bg-white/5 border border-white/10 text-text-primary hover:bg-white/10 transition-all duration-300"
            >
              {testing && testResult?.phase === 'llm' ? '测试中...' : '测试 LLM'}
            </motion.button>
          </div>
        </section>

        {/* TTS Configuration */}
        <section>
          <h3 className="text-sm font-medium text-text-primary mb-4 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
            </svg>
            TTS 语音合成
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-text-muted mb-1.5">Provider</label>
              <select
                value={ttsProvider}
                onChange={(e) => setTtsProvider(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
              >
                {ttsProviderOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-background-primary">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-text-muted mb-1.5">API 密钥</label>
              <input
                type="password"
                value={ttsApiKey}
                onChange={(e) => setTtsApiKey(e.target.value)}
                placeholder={settings.tts.apiKeySuffix ? `已保存 ${settings.tts.apiKeySuffix}` : '输入新的 API 密钥'}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
              />
            </div>

            {ttsProvider === 'minimax-tts' && (
              <>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Endpoint</label>
                  <input
                    type="text"
                    value={ttsEndpoint}
                    onChange={(e) => setTtsEndpoint(e.target.value)}
                    placeholder={settings.tts.endpoint || 'https://api.minimaxi.com/v1/t2a_v2'}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Model</label>
                  <input
                    type="text"
                    value={ttsModel}
                    onChange={(e) => setTtsModel(e.target.value)}
                    placeholder={settings.tts.model || 'speech-2.8-hd'}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs text-text-muted mb-1.5">音色</label>
              <select
                value={ttsVoiceId}
                onChange={(e) => setTtsVoiceId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
              >
                {voiceOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-background-primary">
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="mt-1 text-[10px] text-text-muted/50 font-mono">voiceId: {ttsVoiceId || '(未设置)'}</div>
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={testTTS}
              disabled={testing}
              className="w-full py-2 rounded-xl text-sm font-medium bg-white/5 border border-white/10 text-text-primary hover:bg-white/10 transition-all duration-300"
            >
              {testing && testResult?.phase === 'tts' ? '播放中...' : '测试 TTS'}
            </motion.button>
          </div>
        </section>

        {/* STT Configuration */}
        <section>
          <h3 className="text-sm font-medium text-text-primary mb-4 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            </svg>
            STT 语音识别
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-text-muted mb-1.5">Provider</label>
              <select
                value={sttProvider}
                onChange={(e) => setSttProvider(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
              >
                {sttProviderOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-background-primary">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {sttProvider === 'nvidia-parakeet-asr' && (
              <>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5">NVIDIA API 密钥</label>
                  <input
                    type="password"
                    value={sttApiKey}
                    onChange={(e) => setSttApiKey(e.target.value)}
                    placeholder={settings.stt.apiKeySuffix ? `已保存 ${settings.stt.apiKeySuffix}` : '输入 NVIDIA API 密钥'}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Server</label>
                  <input
                    type="text"
                    value={sttServer}
                    onChange={(e) => setSttServer(e.target.value)}
                    placeholder="grpc.nvcf.nvidia.com:443"
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Function ID</label>
                  <input
                    type="text"
                    value={sttFunctionId}
                    onChange={(e) => setSttFunctionId(e.target.value)}
                    placeholder="71203149-d3b7-4460-8231-1be2543a1fca"
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">语言</label>
                  <select
                    value={sttLanguage}
                    onChange={(e) => setSttLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
                  >
                    {sttLanguageOptions.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-background-primary">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {sttProvider === 'whisper-compatible' && (
              <>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5">API 密钥</label>
                  <input
                    type="password"
                    value={sttApiKey}
                    onChange={(e) => setSttApiKey(e.target.value)}
                    placeholder={settings.stt.apiKeySuffix ? `已保存 ${settings.stt.apiKeySuffix}` : '输入 API 密钥'}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Base URL</label>
                  <input
                    type="text"
                    value={sttBaseUrl}
                    onChange={(e) => setSttBaseUrl(e.target.value)}
                    placeholder="https://api.openai.com/v1"
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Model</label>
                  <input
                    type="text"
                    value={sttModel}
                    onChange={(e) => setSttModel(e.target.value)}
                    placeholder="whisper-1"
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">语言</label>
                  <select
                    value={sttLanguage}
                    onChange={(e) => setSttLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
                  >
                    {sttLanguageOptions.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-background-primary">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {sttProvider === 'openai-compatible-stt' && (
              <>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5">API 密钥</label>
                  <input
                    type="password"
                    value={sttApiKey}
                    onChange={(e) => setSttApiKey(e.target.value)}
                    placeholder={settings.stt.apiKeySuffix ? `已保存 ${settings.stt.apiKeySuffix}` : '输入 API 密钥'}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Base URL</label>
                  <input
                    type="text"
                    value={sttBaseUrl}
                    onChange={(e) => setSttBaseUrl(e.target.value)}
                    placeholder="https://your-nim-host/v1"
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Endpoint Path</label>
                  <input
                    type="text"
                    value={sttEndpointPath}
                    onChange={(e) => setSttEndpointPath(e.target.value)}
                    placeholder="/v1/audio/transcriptions"
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Model</label>
                  <input
                    type="text"
                    value={sttModel}
                    onChange={(e) => setSttModel(e.target.value)}
                    placeholder="parakeet-ctcletter-zh"
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5">语言</label>
                  <select
                    value={sttLanguage}
                    onChange={(e) => setSttLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm focus:outline-none focus:border-accent-violet/50 transition-colors appearance-none cursor-pointer"
                  >
                    {sttLanguageOptions.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-background-primary">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {sttProvider === 'manual-text' && (
              <div className="px-3 py-2 rounded-lg bg-accent-cyan/5 border border-accent-cyan/20 text-xs text-text-muted">
                使用手动文本输入，暂不调用云端 STT 服务。              </div>
            )}

            {sttProvider === 'placeholder-stt' && (
              <div className="px-3 py-2 rounded-lg bg-accent-cyan/5 border border-accent-cyan/20 text-xs text-text-muted">
                Placeholder STT 仅用于测试链路，不做实际语音识别。              </div>
            )}

            {sttProvider === 'webspeech-disabled-strict' && (
              <div className="px-3 py-2 rounded-lg bg-accent-violet/5 border border-accent-violet/20 text-xs text-text-muted">
                WebSpeech 在 STRICT_STEINBERG_ONLY=true 模式下已禁用。请使用手动文本输入或配置 NVIDIA Parakeet ASR。              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={testSTT}
              disabled={testing || sttProvider === 'manual-text' || sttProvider === 'webspeech-disabled-strict'}
              className="w-full py-2 rounded-xl text-sm font-medium bg-white/5 border border-white/10 text-text-primary hover:bg-white/10 transition-all duration-300 disabled:opacity-50"
            >
              {testing && (testResult?.phase === 'stt' || testResult?.phase === 'stt-recording') ? '测试中...' : '测试 STT'}
            </motion.button>
          </div>
        </section>

        {/* Manual Text Test - Full Chain */}
        <section>
          <h3 className="text-sm font-medium text-text-primary mb-4 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            完整链路测试
          </h3>
          <div className="space-y-3">
            <textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="输入测试文本，例如：今天天气怎么样？"
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-text-primary text-sm placeholder:text-text-muted/50 focus:outline-none focus:border-accent-violet/50 transition-colors resize-none h-20"
            />
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={testFullChain}
              disabled={testing}
              className="w-full py-2.5 rounded-xl text-sm font-medium bg-accent-violet/20 border border-accent-violet/30 text-accent-violet hover:bg-accent-violet/30 transition-all duration-300 flex items-center justify-center gap-2"
            >
              {testing && testResult?.phase === 'full' ? (
                <>
                  <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                  </svg>
                  处理中...
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 2L11 13"/>
                    <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
                  </svg>
                  发送测试                </>
              )}
            </motion.button>
            {renderTestResult()}
          </div>
        </section>
      </div>

      <div className="pt-4 border-t border-white/5 mt-4">
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
            saved
              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
              : 'bg-gradient-to-r from-accent-violet to-accent-magenta text-white'
          }`}
        >
          {saved ? '✓ 已保存' : '保存设置'}
        </motion.button>
      </div>
    </div>
  )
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
