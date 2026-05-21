import { motion } from 'framer-motion'
import type { StatusCapability } from '../types/assistant'

interface StatusCardsProps {
  activeState: string
}

const capabilities: StatusCapability[] = [
  { id: 'idle', label: '待命中', subLabel: '随时响应', active: false },
  { id: 'listening', label: '聆听中', subLabel: '可打断', active: false },
  { id: 'thinking', label: '思考中', subLabel: '极速推理', active: false },
  { id: 'speaking', label: '可打断', subLabel: '随时插话', active: false },
  { id: 'low-trigger', label: '低误触发', subLabel: '更精准的唤醒', active: false },
]

export default function StatusCards({ activeState }: StatusCardsProps) {
  const activeId = activeState === 'idle' ? 'idle' : activeState === 'listening' ? 'listening' : activeState === 'thinking' ? 'thinking' : 'speaking'

  return (
    <div className="grid grid-cols-5 gap-3">
      {capabilities.map((cap) => {
        const isActive = cap.id === activeId
        return (
          <motion.div
            key={cap.id}
            className={`px-3 py-3 rounded-xl glass-card transition-all duration-300 ${
              isActive ? 'border-accent-violet/50 status-active-glow bg-gradient-to-br from-accent-violet/15 via-accent-magenta/8 to-transparent' : ''
            }`}
            animate={isActive ? { boxShadow: ['0 0 20px rgba(139, 92, 246, 0.25)', '0 0 35px rgba(139, 92, 246, 0.35)', '0 0 20px rgba(139, 92, 246, 0.25)'] } : {}}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            <div className={`text-xs font-medium ${isActive ? 'text-text-primary' : 'text-text-muted'}`}>
              {cap.label}
            </div>
            <div className="text-xs text-text-muted mt-0.5">{cap.subLabel}</div>
            {isActive && (
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-accent-cyan mt-1.5"
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            )}
          </motion.div>
        )
      })}
    </div>
  )
}