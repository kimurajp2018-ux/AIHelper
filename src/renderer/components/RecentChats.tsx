import { motion } from 'framer-motion'
import { ChevronRight, Sparkles, PenLine, CloudSun } from 'lucide-react'

const chats = [
  {
    id: '1',
    icon: Sparkles,
    title: '介绍一下人工智能的发展历史',
    preview: '人工智能的发展可以追溯到20世纪50年代...',
    time: '今天 19:30',
    color: 'text-blue-400',
    bg: 'bg-blue-500/12',
    border: 'border-blue-500/15',
    featured: true,
  },
  {
    id: '2',
    icon: PenLine,
    title: '帮我写一封感谢信',
    preview: '当然可以，以下是一封感谢信的示例...',
    time: '今天 18:15',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/12',
    border: 'border-emerald-500/15',
    featured: false,
  },
  {
    id: '3',
    icon: CloudSun,
    title: '明天北京的天气怎么样?',
    preview: '明天北京天气多云，气温15°C~25°C，东南风3级...',
    time: '今天 17:45',
    color: 'text-amber-400',
    bg: 'bg-amber-500/12',
    border: 'border-amber-500/15',
    featured: false,
  },
]

export default function RecentChats() {
  return (
    <div className="w-full mt-5">
      <div className="flex items-center justify-between mb-3 px-1">
        <span className="text-sm font-medium text-text-primary tracking-wide">最近对话</span>
        <button className="flex items-center gap-1.5 text-xs text-text-muted hover:text-text-secondary transition-colors duration-300">
          <span>全部记录</span>
          <ChevronRight size={12} />
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {chats.map((chat, index) => {
          const Icon = chat.icon
          const isFeatured = chat.featured

          return (
            <motion.div
              key={chat.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 + index * 0.1, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ scale: 1.008, y: -1.5 }}
              whileTap={{ scale: 0.995 }}
              className={`premium-glass flex items-center gap-3.5 px-4 py-3.5 cursor-pointer ${
                isFeatured ? 'border-l-2' : ''
              }`}
              style={isFeatured ? {
                borderLeftColor: 'rgba(59,130,246,0.35)',
                background: `
                  linear-gradient(90deg, rgba(59,130,246,0.06) 0%, rgba(14,24,52,0.55) 20%, rgba(7,14,32,0.65) 100%),
                  linear-gradient(135deg, rgba(79,140,255,0.06) 0%, transparent 50%)
                `,
              } : undefined}
            >
              {/* 图标容器 */}
              <div className={`relative w-10 h-10 rounded-xl ${chat.bg} flex items-center justify-center shrink-0 ${isFeatured ? 'shadow-lg shadow-blue-500/10' : ''}`}>
                <Icon size={18} className={chat.color} strokeWidth={isFeatured ? 2 : 1.5} />
                {isFeatured && (
                  <span
                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-blue-400"
                    style={{ boxShadow: '0 0 6px rgba(59,130,246,0.5)' }}
                  />
                )}
              </div>

              {/* 文字内容 */}
              <div className="flex-1 min-w-0">
                <div className={`truncate ${isFeatured ? 'text-sm font-medium text-text-primary' : 'text-sm font-normal text-text-primary'}`}>
                  {chat.title}
                </div>
                <div className="text-xs text-text-muted truncate mt-1 font-light opacity-70">
                  {chat.preview}
                </div>
              </div>

              {/* 时间 */}
              <div className="text-xs text-text-muted shrink-0 font-light opacity-50">
                {chat.time}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
