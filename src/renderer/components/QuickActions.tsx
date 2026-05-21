import { motion } from 'framer-motion'

interface QuickActionsProps {
  onAction: (label: string) => void
  disabled: boolean
}

const quickActions = [
  { label: '帮我总结文档', icon: '📄' },
  { label: '制定学习计划', icon: '📚' },
  { label: '翻译这段话', icon: '🌐' },
  { label: '查天气', icon: '🌤️' },
]

export default function QuickActions({ onAction, disabled }: QuickActionsProps) {
  return (
    <div className="flex gap-3 justify-center flex-wrap">
      {quickActions.map((action) => (
        <motion.button
          key={action.label}
          whileHover={{ scale: 1.03, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onAction(action.label)}
          disabled={disabled}
          className={`px-4 py-2.5 rounded-xl glass-card text-sm font-medium text-text-primary transition-all duration-300 ${
            disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-accent-violet/30 hover:bg-gradient-to-r hover:from-accent-violet/10 hover:to-accent-magenta/10'
          }`}
        >
          <span className="mr-2">{action.icon}</span>
          {action.label}
        </motion.button>
      ))}
    </div>
  )
}