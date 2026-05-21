import { motion } from 'framer-motion'
import type { AssistantState } from '../types/assistant'

interface VoiceOrbProps {
  state: AssistantState
  audioLevel?: number
  onStop?: () => void
}

export default function VoiceOrb({ state, audioLevel = 0, onStop }: VoiceOrbProps) {
  const isRecording = state === 'recording'
  const isSpeaking = state === 'speaking'
  const isThinking = state === 'thinking'
  const isActive = isRecording || isSpeaking || isThinking
  const hasAudio = (isRecording || isSpeaking) && audioLevel > 0.01

  const barCount = 36
  const bars = Array.from({ length: barCount }, (_, i) => {
    const centerDist = Math.abs(i - barCount / 2 + 0.5)
    const maxHeight = 5 + (barCount / 2 - centerDist) * 1.3
    const delay = i * 0.028
    return { i, maxHeight, delay }
  })

  return (
    <div className="relative flex flex-col items-center justify-center shrink-0"
      style={{ width: 340, height: 340 }}
    >
      {/* outer atmospheric glow */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 380, height: 380,
          background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, rgba(99,102,241,0.06) 35%, transparent 65%)',
          filter: 'blur(50px)',
          animation: 'orbAtmospherePulse 5s ease-in-out infinite',
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 320, height: 320,
          background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 55%)',
          filter: 'blur(30px)',
          animation: 'orbAtmospherePulse 7s ease-in-out infinite reverse',
        }}
      />

      {/* orbit rings */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 290, height: 290,
          border: '1px solid rgba(59,130,246,0.09)',
          animation: 'orbitSpin 24s linear infinite',
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 310, height: 310,
          border: '1px solid rgba(139,92,246,0.05)',
          animation: 'orbitSpinReverse 32s linear infinite',
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 270, height: 270,
          border: '1px dashed rgba(34,211,238,0.06)',
          animation: 'orbitSpin 18s linear infinite',
        }}
      />

      {/* main glass sphere */}
      <div
        className="absolute rounded-full overflow-hidden"
        style={{
          width: 230, height: 230,
          background: `
            radial-gradient(circle at 40% 30%, rgba(96,165,250,0.15) 0%, transparent 45%),
            radial-gradient(circle at 60% 70%, rgba(99,102,241,0.08) 0%, transparent 40%),
            radial-gradient(circle at 50% 50%, rgba(6,12,28,0.95) 35%, rgba(14,24,55,0.85) 60%, rgba(28,45,95,0.55) 80%, rgba(59,130,246,0.18) 100%)
          `,
          border: '1px solid rgba(100,150,255,0.2)',
          boxShadow: `
            inset 0 0 50px rgba(59,130,246,0.06),
            inset 0 0 100px rgba(5,10,25,0.5),
            0 0 60px rgba(59,130,246,0.12),
            0 0 120px rgba(99,102,241,0.06)
          `,
          animation: isActive ? 'sphereBreathActive 3s ease-in-out infinite' : 'sphereBreathIdle 5s ease-in-out infinite',
        }}
      >
        {/* rim light */}
        <div
          className="absolute inset-[-2px] rounded-full pointer-events-none"
          style={{
            background: 'conic-gradient(from 0deg, rgba(34,211,238,0.4), rgba(59,130,246,0.5), rgba(139,92,246,0.3), rgba(99,102,241,0.3), rgba(34,211,238,0.4))',
            mask: 'radial-gradient(circle, transparent 69%, black 72%)',
            WebkitMask: 'radial-gradient(circle, transparent 69%, black 72%)',
            opacity: isActive ? 0.7 : 0.4,
            animation: 'rimPulse 3s ease-in-out infinite',
          }}
        />

        {/* specular highlight */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: '10%',
            right: '18%',
            width: '28%',
            height: '16%',
            borderRadius: '50%',
            background: 'radial-gradient(ellipse, rgba(186,210,255,0.35) 0%, rgba(126,176,255,0.08) 50%, transparent 70%)',
            filter: 'blur(5px)',
            transform: 'rotate(-15deg)',
          }}
        />

        {/* bottom inner shadow */}
        <div
          className="absolute bottom-0 left-0 right-0 pointer-events-none"
          style={{
            height: '50%',
            borderRadius: '0 0 50% 50%',
            background: 'radial-gradient(ellipse 85% 65% at 50% 100%, rgba(3,7,18,0.65) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            boxShadow: 'inset 0 -15px 30px rgba(3,7,18,0.4)',
          }}
        />

        {/* 左下副高光 */}
        <div
          className="absolute pointer-events-none"
          style={{
            bottom: '22%',
            left: '20%',
            width: '14%',
            height: '8%',
            borderRadius: '50%',
            background: 'radial-gradient(ellipse, rgba(59,130,246,0.1) 0%, transparent 70%)',
            filter: 'blur(3px)',
          }}
        />

        {/* waveform - 36根细竖条，录音和回复都根据 audioLevel 跳动 */}
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="flex items-center gap-[2px]">
            {bars.map(({ i, maxHeight, delay }) => {
              const scaleY = hasAudio
                ? Math.max(0.12, Math.min(1, 0.12 + audioLevel * 0.88))
                : undefined
              const opacity = scaleY !== undefined
                ? Math.max(0.35, Math.min(1, 0.35 + audioLevel * 0.65))
                : undefined

              const colorGrad = i < barCount / 3
                ? 'linear-gradient(to top, rgba(34,211,238,0.9), rgba(34,211,238,0.35))'
                : i < (barCount * 2) / 3
                ? 'linear-gradient(to top, rgba(96,165,250,0.9), rgba(59,130,246,0.35))'
                : 'linear-gradient(to top, rgba(139,92,246,0.9), rgba(99,102,241,0.35))'

              return (
                <div
                  key={i}
                  className="rounded-full"
                  style={{
                    width: 2,
                    height: maxHeight,
                    background: colorGrad,
                    transformOrigin: 'center',
                    animation: `waveBounce ${isRecording ? 0.5 : isSpeaking ? 0.7 : isThinking ? 1.1 : 1.6}s ease-in-out infinite`,
                    animationDelay: `${delay}s`,
                    transform: scaleY !== undefined ? `scaleY(${scaleY})` : undefined,
                    opacity: opacity !== undefined ? opacity : undefined,
                    transition: hasAudio ? 'transform 0.05s ease-out, opacity 0.05s ease-out' : undefined,
                    boxShadow: isActive ? '0 0 4px rgba(79,140,255,0.2)' : 'none',
                  }}
                />
              )
            })}
          </div>
        </div>
      </div>

      {/* 状态文字 + 停止按钮 */}
      <div className="absolute bottom-0 flex flex-col items-center gap-2">
        <motion.p
          className="text-sm text-text-muted font-light tracking-widest"
          animate={{ opacity: [0.35, 0.7, 0.35] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          {isRecording ? '录音中... 点击停止' : isThinking ? '思考中' : isSpeaking ? '回复中' : '点击下方按钮开始对话'}
        </motion.p>

        {isSpeaking && onStop && (
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onStop}
            className="px-4 py-1.5 rounded-full text-xs font-medium text-text-secondary border border-white/10 hover:border-accent-blue/30 hover:text-accent-blue-light transition-all duration-300"
            style={{
              background: 'linear-gradient(180deg, rgba(14,24,52,0.6) 0%, rgba(7,14,32,0.7) 100%)',
              backdropFilter: 'blur(12px)',
            }}
          >
            停止播放
          </motion.button>
        )}
      </div>

      <style>{`
        @keyframes orbAtmospherePulse {
          0%, 100% { opacity: 0.7; transform: scale(0.92); }
          50% { opacity: 1; transform: scale(1.08); }
        }
        @keyframes orbitSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes orbitSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes sphereBreathActive {
          0%, 100% { box-shadow: inset 0 0 50px rgba(59,130,246,0.06), inset 0 0 100px rgba(5,10,25,0.5), 0 0 60px rgba(59,130,246,0.12), 0 0 120px rgba(99,102,241,0.06); }
          50% { box-shadow: inset 0 0 60px rgba(59,130,246,0.1), inset 0 0 100px rgba(5,10,25,0.5), 0 0 80px rgba(59,130,246,0.2), 0 0 140px rgba(99,102,241,0.12); }
        }
        @keyframes sphereBreathIdle {
          0%, 100% { box-shadow: inset 0 0 50px rgba(59,130,246,0.04), inset 0 0 100px rgba(5,10,25,0.5), 0 0 40px rgba(59,130,246,0.08), 0 0 80px rgba(99,102,241,0.04); }
          50% { box-shadow: inset 0 0 55px rgba(59,130,246,0.06), inset 0 0 100px rgba(5,10,25,0.5), 0 0 50px rgba(59,130,246,0.12), 0 0 100px rgba(99,102,241,0.08); }
        }
        @keyframes rimPulse {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.6; }
        }
        @keyframes waveBounce {
          0%, 100% { transform: scaleY(0.25); opacity: 0.4; }
          50% { transform: scaleY(1); opacity: 1; }
        }
      `}</style>
    </div>
  )
}
