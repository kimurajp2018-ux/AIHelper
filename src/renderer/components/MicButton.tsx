import { motion } from 'framer-motion'
import type { AssistantState } from '../types/assistant'

interface MicButtonProps {
  state: AssistantState
  onClick: () => void
  isInterrupted: boolean
}

export default function MicButton({ state, onClick, isInterrupted }: MicButtonProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onClick}
        className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${
          state === 'recording'
            ? 'bg-gradient-to-r from-accent-cyan to-accent-violet orb-glow'
            : state === 'speaking'
            ? 'bg-gradient-to-r from-accent-violet to-accent-magenta'
            : 'bg-gradient-to-r from-accent-violet/80 to-accent-magenta/80 hover:from-accent-violet hover:to-accent-magenta'
        }`}
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
          <line x1="12" x2="12" y1="19" y2="22"/>
        </svg>
      </motion.button>

      {isInterrupted && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          className="text-xs text-accent-cyan font-medium"
        >
          已打断，正在听你说
        </motion.div>
      )}

      <div className="text-xs text-text-muted">
        点击或按 <span className="text-text-secondary font-medium">⌘ / Ctrl + Space</span> 说话
      </div>
    </div>
  )
}