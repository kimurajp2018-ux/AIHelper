import { motion } from 'framer-motion'
import { RefreshCw, ChevronRight, Newspaper, Dumbbell, Atom, BookOpen } from 'lucide-react'

interface SuggestionCardsProps {
  onAction: (label: string) => void
  disabled: boolean
}

const suggestions = [
  { icon: Newspaper, label: '帮我总结今天的重要新闻', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  { icon: Dumbbell, label: '制定一个一周健身计划', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  { icon: Atom, label: '解释量子计算是什么', color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
  { icon: BookOpen, label: '推荐几本高分书籍', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
]

export default function SuggestionCards({ onAction, disabled }: SuggestionCardsProps) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-sm font-medium text-text-primary tracking-wide">你可以这样问我</span>
        <button className="flex items-center gap-1.5 text-xs text-text-muted hover:text-text-secondary transition-colors">
          <RefreshCw size={12} />
          <span>换一批</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {suggestions.map((item, index) => {
          const Icon = item.icon
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={disabled ? undefined : { scale: 1.005, y: -2 }}
              whileTap={disabled ? undefined : { scale: 0.99 }}
              onClick={disabled ? undefined : () => onAction(item.label)}
              className={`premium-glass flex items-center gap-3 px-4 py-3 ${
                disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg ${item.bg} flex items-center justify-center shrink-0`}>
                <Icon size={16} className={item.color} />
              </div>
              <span className="text-sm text-text-primary flex-1 truncate font-light">{item.label}</span>
              <ChevronRight size={14} className="text-text-muted shrink-0 opacity-60" />
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
