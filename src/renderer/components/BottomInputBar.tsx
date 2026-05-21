import { motion } from 'framer-motion'
import { Mic, Keyboard } from 'lucide-react'
import type { AssistantState } from '../types/assistant'

interface BottomInputBarProps {
  state: AssistantState
  onMicClick: () => void
}

export default function BottomInputBar({ state, onMicClick }: BottomInputBarProps) {
  const isRecording = state === 'recording'

  return (
    <div className="w-full relative">
      {/* 外层 gradient border + glow */}
      <div
        className="rounded-full p-[1.5px] transition-all duration-500"
        style={{
          background: isRecording
            ? 'linear-gradient(135deg, rgba(79,140,255,0.6), rgba(139,92,246,0.5), rgba(79,140,255,0.6))'
            : 'linear-gradient(135deg, rgba(79,140,255,0.25), rgba(139,92,246,0.15), rgba(79,140,255,0.25))',
          backgroundSize: '200% 200%',
          animation: 'gradientShift 5s ease infinite',
          boxShadow: isRecording
            ? '0 0 30px rgba(79,140,255,0.25), 0 0 60px rgba(139,92,246,0.1)'
            : '0 0 15px rgba(79,140,255,0.08)',
        }}
      >
        {/* 内层玻璃 */}
        <div
          className="rounded-full flex items-center gap-3 px-5 py-3 transition-all duration-300"
          style={{
            background: `
              linear-gradient(180deg, rgba(14,24,52,0.7) 0%, rgba(8,16,36,0.8) 100%),
              linear-gradient(135deg, rgba(79,140,255,0.04) 0%, transparent 50%)
            `,
            backdropFilter: 'blur(24px)',
          }}
        >
          <span className={`flex-1 text-sm text-center font-light tracking-wider transition-colors duration-300 ${isRecording ? 'text-accent-blue-light' : 'text-text-muted'}`}>
            {isRecording ? '录音中... 点击停止' : '按住空格键 说话'}
          </span>

          {/* 麦克风按钮 - 立体玻璃圆按钮 */}
          <motion.button
            whileHover={{ scale: 1.14 }}
            whileTap={{ scale: 0.86 }}
            onClick={onMicClick}
            className="relative w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-300"
            style={{
              background: isRecording
                ? 'linear-gradient(135deg, rgba(59,130,246,0.9), rgba(99,102,241,0.9))'
                : 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)',
              border: isRecording
                ? '1px solid rgba(120,180,255,0.4)'
                : '1px solid rgba(255,255,255,0.08)',
              boxShadow: isRecording
                ? '0 0 20px rgba(79,140,255,0.5), inset 0 1px 0 rgba(255,255,255,0.2)'
                : 'inset 0 1px 0 rgba(255,255,255,0.06), 0 2px 8px rgba(0,0,0,0.2)',
            }}
          >
            <Mic size={18} strokeWidth={2} className={isRecording ? 'text-white' : 'text-text-muted'} />
            {isRecording && (
              <span
                className="absolute inset-0 rounded-full"
                style={{
                  animation: 'micPulse 1.5s ease-in-out infinite',
                  boxShadow: '0 0 0 0 rgba(79,140,255,0.4)',
                }}
              />
            )}
          </motion.button>

          {/* 键盘按钮 - 立体玻璃圆按钮 */}
          <motion.button
            whileHover={{ scale: 1.14 }}
            whileTap={{ scale: 0.86 }}
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-300"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
              border: '1px solid rgba(255,255,255,0.06)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04), 0 2px 8px rgba(0,0,0,0.2)',
            }}
          >
            <Keyboard size={18} strokeWidth={1.5} className="text-text-muted" />
          </motion.button>
        </div>
      </div>

      <style>{`
        @keyframes gradientShift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes micPulse {
          0% { box-shadow: 0 0 0 0 rgba(79,140,255,0.4); }
          70% { box-shadow: 0 0 0 10px rgba(79,140,255,0); }
          100% { box-shadow: 0 0 0 0 rgba(79,140,255,0); }
        }
      `}</style>
    </div>
  )
}
