import { motion } from 'framer-motion'
import { Home, MessageSquare, Bot, LayoutGrid, Settings } from 'lucide-react'

interface SidebarProps {
  activeItem: string
  onItemClick: (label: string) => void
  onMinimize?: () => void
  onMaximize?: () => void
  onClose?: () => void
}

const navItems = [
  { icon: Home, label: '首页' },
  { icon: MessageSquare, label: '对话记录' },
  { icon: Bot, label: '智能体' },
  { icon: LayoutGrid, label: '技能中心' },
  { icon: Settings, label: '设置' },
]

export default function Sidebar({ activeItem, onItemClick, onMinimize, onMaximize, onClose }: SidebarProps) {
  return (
    <div className="h-full flex flex-col">
      {/* macOS Window Controls */}
      <div className="flex items-center gap-2.5 mb-8 px-1">
        <button
          onClick={onClose}
          className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-110 transition-all shadow-sm"
        />
        <button
          onClick={onMinimize}
          className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-110 transition-all shadow-sm"
        />
        <button
          onClick={onMaximize}
          className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-110 transition-all shadow-sm"
        />
      </div>

      {/* ===== Brand Header - 品牌头部模块 ===== */}
      <div className="flex flex-col items-center mb-8">
        {/* 发光环形标志 */}
        <motion.div
          animate={{ scale: [1, 1.02, 1] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="relative"
        >
          {/* 外环 glow */}
          <div
            className="absolute inset-[-6px] rounded-full"
            style={{
              background: 'conic-gradient(from 0deg, rgba(34,211,238,0.4), rgba(59,130,246,0.5), rgba(139,92,246,0.4), rgba(99,102,241,0.4), rgba(34,211,238,0.4))',
              filter: 'blur(6px)',
              opacity: 0.5,
              animation: 'brandRingSpin 10s linear infinite',
            }}
          />
          {/* 主环 */}
          <div
            className="relative w-[52px] h-[52px] rounded-full flex items-center justify-center"
            style={{
              background: 'conic-gradient(from 0deg, #22d3ee, #3b82f6, #8b5cf6, #6366f1, #22d3ee)',
              padding: 2,
              boxShadow: '0 0 24px rgba(79,140,255,0.35), 0 0 48px rgba(99,102,241,0.15)',
              animation: 'brandRingSpin 10s linear infinite',
            }}
          >
            <div
              className="w-full h-full rounded-full flex items-center justify-center"
              style={{
                background: `
                  radial-gradient(circle at 35% 30%, rgba(96,165,250,0.25) 0%, transparent 50%),
                  radial-gradient(circle at 50% 50%, rgba(10,20,50,0.9) 40%, rgba(25,40,85,0.7) 100%)
                `,
                border: '1px solid rgba(120,160,255,0.2)',
              }}
            >
              <div
                className="w-5 h-5 rounded-full"
                style={{
                  background: 'radial-gradient(circle, rgba(186,210,255,0.5) 0%, rgba(79,140,255,0.2) 60%, transparent 100%)',
                  boxShadow: '0 0 12px rgba(79,140,255,0.3)',
                }}
              />
            </div>
          </div>
        </motion.div>

        {/* 品牌文字 */}
        <div className="mt-3 text-center">
          <span className="text-[15px] font-semibold text-text-primary tracking-wide">AI Voice</span>
          <span className="block text-[11px] text-text-muted mt-0.5 tracking-wider">助手</span>
        </div>
      </div>

      {/* ===== Navigation ===== */}
      <nav className="flex-1 flex flex-col gap-0.5">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeItem === item.label
          return (
            <motion.button
              key={item.label}
              whileHover={{ scale: 1.01, x: 1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onItemClick(item.label)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
                isActive
                  ? 'text-text-primary'
                  : 'text-text-muted/70 hover:text-text-secondary'
              }`}
              style={isActive ? {
                background: 'linear-gradient(90deg, rgba(79,140,255,0.1) 0%, rgba(79,140,255,0.02) 100%)',
                border: '1px solid rgba(120,160,255,0.12)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
              } : {
                background: 'transparent',
                border: '1px solid transparent',
              }}
            >
              {/* 左侧流光条 */}
              {isActive && (
                <span
                  className="absolute left-0 top-[22%] bottom-[22%] w-[3px] rounded-r-full"
                  style={{
                    background: 'linear-gradient(180deg, #22d3ee, #3b82f6, #8b5cf6)',
                    boxShadow: '0 0 8px rgba(59,130,246,0.6), 0 0 16px rgba(99,102,241,0.3)',
                  }}
                />
              )}

              <Icon
                size={18}
                className={isActive ? 'text-accent-blue-light' : ''}
                strokeWidth={isActive ? 2.5 : 1.5}
                style={isActive ? { filter: 'drop-shadow(0 0 4px rgba(79,140,255,0.4))' } : undefined}
              />
              <span>{item.label}</span>
            </motion.button>
          )
        })}
      </nav>

      {/* ===== 底部统计卡 ===== */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="mt-auto pt-5"
      >
        <div className="premium-glass p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] text-text-muted font-light tracking-wide">今日对话时长</span>
            <span className="text-[10px] text-emerald-400 font-medium">+12%</span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold text-text-primary tracking-tight">32</span>
            <span className="text-sm text-text-muted font-light">分钟</span>
          </div>

          {/* 小型声波趋势条 */}
          <div className="flex items-end gap-[3px] mt-3 h-5">
            {[0.3, 0.5, 0.25, 0.7, 0.45, 0.85, 0.4, 0.6, 0.35, 0.8, 0.5, 0.65, 0.4, 0.75, 0.55, 0.9, 0.6, 0.45].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-full"
                style={{
                  height: `${h * 100}%`,
                  background: i > 12
                    ? 'linear-gradient(to top, rgba(79,140,255,0.7), rgba(139,92,246,0.4))'
                    : 'linear-gradient(to top, rgba(79,140,255,0.25), rgba(139,92,246,0.1))',
                  minHeight: 2,
                  opacity: i > 12 ? 1 : 0.5,
                }}
              />
            ))}
          </div>
        </div>
      </motion.div>

      <style>{`
        @keyframes brandRingSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
