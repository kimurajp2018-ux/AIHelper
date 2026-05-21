import { useMemo } from 'react'
import type { AssistantState } from '../types/assistant'

interface CompactAssistantProps {
  state: AssistantState
  audioLevel?: number
  onMicClick: () => void
  onExpand: () => void
  onStop?: () => void
}

const stateLabels: Record<AssistantState, string> = {
  idle: '待命中',
  recording: '正在聆听...',
  thinking: '思考中...',
  speaking: '正在播报...',
  transcribing: '识别中...',
  error: '出错了',
}

const stateColors: Record<AssistantState, string> = {
  idle: 'text-text-muted',
  recording: 'text-accent-cyan',
  thinking: 'text-accent-violet',
  speaking: 'text-accent-blue-light',
  transcribing: 'text-text-muted',
  error: 'text-red-400',
}

export default function CompactAssistant({
  state,
  audioLevel = 0,
  onMicClick,
  onExpand,
  onStop,
}: CompactAssistantProps) {
  const isRecording = state === 'recording'
  const isSpeaking = state === 'speaking'
  const isActive = isRecording || isSpeaking || state === 'thinking'

  const showAudioLine = isRecording || isSpeaking
  const audioWidth = Math.max(0, Math.min(1, audioLevel))

  const micIcon = useMemo(() => {
    if (isRecording) {
      // Stop square
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      )
    }
    if (isSpeaking) {
      // Pause / stop icon (square with small bar)
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="6" width="4" height="12" rx="1" />
          <rect x="14" y="6" width="4" height="12" rx="1" />
        </svg>
      )
    }
    // Microphone
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" x2="12" y1="19" y2="22" />
      </svg>
    )
  }, [isRecording, isSpeaking])

  const handleMicClick = () => {
    if (isSpeaking && onStop) {
      onStop()
    } else {
      onMicClick()
    }
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden px-5 py-4"
      style={{
        background: 'rgba(10, 18, 38, 0.85)',
        border: '1px solid rgba(120, 160, 255, 0.18)',
        borderRadius: 28,
        boxShadow: '0 20px 60px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        WebkitAppRegion: 'drag',
      } as React.CSSProperties}
    >
      {/* Main content row */}
      <div className="flex h-full items-center gap-4">
        {/* Left: Mini Orb */}
        <div className="relative flex items-center justify-center" style={{ width: 56, height: 56 }}>
          {/* Glow ring for active states */}
          {(isRecording || isSpeaking) && (
            <div
              className="absolute rounded-full pointer-events-none"
              style={{
                width: 68,
                height: 68,
                background: 'radial-gradient(circle, rgba(34,211,238,0.15) 0%, transparent 70%)',
                filter: 'blur(6px)',
                animation: 'miniOrbGlow 2s ease-in-out infinite',
              }}
            />
          )}

          {/* Mini glass sphere */}
          <div
            className="relative rounded-full overflow-hidden"
            style={{
              width: 56,
              height: 56,
              background: `
                radial-gradient(circle at 35% 25%, rgba(96,165,250,0.2) 0%, transparent 45%),
                radial-gradient(circle at 65% 75%, rgba(99,102,241,0.1) 0%, transparent 40%),
                radial-gradient(circle at 50% 50%, rgba(6,12,28,0.95) 35%, rgba(14,24,55,0.85) 60%, rgba(28,45,95,0.55) 80%, rgba(59,130,246,0.18) 100%)
              `,
              border: '1px solid rgba(100,150,255,0.2)',
              boxShadow: `
                inset 0 0 30px rgba(59,130,246,0.06),
                inset 0 0 50px rgba(5,10,25,0.5),
                0 0 30px rgba(59,130,246,0.1),
                0 0 50px rgba(99,102,241,0.06)
              `,
              animation: isActive ? 'miniSphereBreath 3s ease-in-out infinite' : 'miniSphereIdle 5s ease-in-out infinite',
            }}
          >
            {/* Rim light */}
            <div
              className="absolute inset-[-1px] rounded-full pointer-events-none"
              style={{
                background: 'conic-gradient(from 0deg, rgba(34,211,238,0.35), rgba(59,130,246,0.45), rgba(139,92,246,0.25), rgba(99,102,241,0.25), rgba(34,211,238,0.35))',
                mask: 'radial-gradient(circle, transparent 69%, black 72%)',
                WebkitMask: 'radial-gradient(circle, transparent 69%, black 72%)',
                opacity: isActive ? 0.7 : 0.35,
                animation: 'miniRimPulse 3s ease-in-out infinite',
              }}
            />

            {/* Specular highlight */}
            <div
              className="absolute pointer-events-none"
              style={{
                top: '12%',
                right: '18%',
                width: '28%',
                height: '14%',
                borderRadius: '50%',
                background: 'radial-gradient(ellipse, rgba(186,210,255,0.35) 0%, rgba(126,176,255,0.08) 50%, transparent 70%)',
                filter: 'blur(3px)',
                transform: 'rotate(-15deg)',
              }}
            />
          </div>
        </div>

        {/* Center: Text Info */}
        <div className="flex flex-col justify-center min-w-0 flex-1">
          <span className="text-sm font-semibold text-text-primary truncate">
            AI Voice
          </span>
          <span className={`text-xs font-medium truncate transition-colors duration-300 ${stateColors[state]}`}>
            {stateLabels[state]}
          </span>
        </div>

        {/* Right: Action Buttons */}
        <div className="flex flex-col items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          {/* Mic button */}
          <button
            onClick={handleMicClick}
            className="flex items-center justify-center rounded-full text-text-secondary transition-all duration-200 hover:text-text-primary hover:scale-105 active:scale-95"
            style={{
              width: 40,
              height: 40,
              background: 'linear-gradient(180deg, rgba(14,24,52,0.6) 0%, rgba(7,14,32,0.7) 100%)',
              border: '1px solid rgba(120,160,255,0.16)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), 0 4px 12px rgba(0,0,0,0.2)',
            }}
            title={isRecording ? '停止' : isSpeaking ? '暂停' : '开始录音'}
          >
            {micIcon}
          </button>

          {/* Expand button */}
          <button
            onClick={onExpand}
            className="flex items-center justify-center rounded-lg text-text-muted transition-all duration-200 hover:text-text-secondary hover:scale-105 active:scale-95"
            style={{
              width: 32,
              height: 32,
              background: 'linear-gradient(180deg, rgba(14,24,52,0.5) 0%, rgba(7,14,32,0.6) 100%)',
              border: '1px solid rgba(120,160,255,0.12)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04), 0 2px 8px rgba(0,0,0,0.15)',
            }}
            title="展开"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 3h6v6" />
              <path d="M9 21H3v-6" />
              <path d="M21 3l-7 7" />
              <path d="M3 21l7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Bottom audio level indicator */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden pointer-events-none"
        style={{ borderRadius: '0 0 28px 28px' }}
      >
        <div
          className="h-full transition-all duration-75 ease-out"
          style={{
            width: showAudioLine ? `${audioWidth * 100}%` : '0%',
            opacity: showAudioLine ? 1 : 0,
            background: 'linear-gradient(90deg, #22d3ee, #8b5cf6)',
            boxShadow: showAudioLine ? '0 0 8px rgba(34,211,238,0.4)' : 'none',
            transition: 'width 0.05s ease-out, opacity 0.3s ease',
          }}
        />
      </div>

      {/* Keyframes for mini orb animations */}
      <style>{`
        @keyframes miniSphereBreath {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        @keyframes miniSphereIdle {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.02); }
        }
        @keyframes miniRimPulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.55; }
        }
        @keyframes miniOrbGlow {
          0%, 100% { opacity: 0.5; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.05); }
        }
      `}</style>
    </div>
  )
}
