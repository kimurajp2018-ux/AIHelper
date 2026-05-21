import { motion } from 'framer-motion'
import { ChevronDown, Mic, Languages, CheckSquare, CalendarDays, Music, MoreHorizontal } from 'lucide-react'
import WeatherCard from './WeatherCard'

const quickFunctions = [
  { icon: Mic, label: '语音速记', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  { icon: Languages, label: '翻译', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  { icon: CheckSquare, label: '待办事项', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { icon: CalendarDays, label: '日程管理', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  { icon: Music, label: '音乐播放', color: 'text-rose-400', bg: 'bg-rose-500/10' },
  { icon: MoreHorizontal, label: '更多', color: 'text-text-muted', bg: 'bg-white/5' },
]

export default function RightPanel() {
  return (
    <div className="h-full flex flex-col gap-5">
      {/* User Profile */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center gap-3 px-1"
      >
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent-blue to-accent-violet flex items-center justify-center text-white text-sm font-medium shadow-lg shadow-accent-blue/20">
          A
        </div>
        <span className="text-sm font-medium text-text-primary">Hi, Alex</span>
        <ChevronDown size={14} className="text-text-muted ml-auto" />
      </motion.div>

      {/* Weather Card */}
      <WeatherCard />

      {/* Quick Functions */}
      <div className="flex-1">
        <div className="text-sm font-medium text-text-primary mb-3 px-1">快捷功能</div>
        <div className="grid grid-cols-2 gap-3">
          {quickFunctions.map((fn, index) => {
            const Icon = fn.icon
            return (
              <motion.div
                key={fn.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 + index * 0.06 }}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="premium-glass flex flex-col items-center gap-2.5 p-4 cursor-pointer"
              >
                <div className={`w-11 h-11 rounded-xl ${fn.bg} flex items-center justify-center transition-transform duration-300`}>
                  <Icon size={22} className={fn.color} />
                </div>
                <span className="text-xs text-text-secondary">{fn.label}</span>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
