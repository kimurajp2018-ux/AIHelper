import { motion } from 'framer-motion'

interface TopBarProps {
  onMinimize: () => void
  onMaximize: () => void
  onClose: () => void
  onOpenDevTools?: () => void
}

export default function TopBar({ onMinimize, onMaximize, onClose, onOpenDevTools }: TopBarProps) {
  return (
    <div
      className="h-12 flex items-center justify-between px-5 bg-background-secondary/40 border-b border-white/[0.03]"
      {...({ style: { WebkitAppRegion: 'drag' } } as React.HTMLAttributes<HTMLDivElement>)}
    >
      <div className="flex items-center gap-8">
        <span className="text-sm font-semibold gradient-text">Aura</span>
        <div className="flex items-center gap-6 text-xs text-text-muted">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse status-dot-glow" />
            <span>在线</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-accent-cyan">⚡</span>
            <span>极速响应</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-accent-violet">☰</span>
            <span>模拟延迟：18ms</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-accent-magenta">◎</span>
            <span>低误触发</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1" {...({ style: { WebkitAppRegion: 'no-drag' } } as React.HTMLAttributes<HTMLDivElement>)}>
        {onOpenDevTools && (
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenDevTools}
            title="打开 DevTools (Alt+Q)"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/10 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
          </motion.button>
        )}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={onMinimize}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/10 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12h14" />
          </svg>
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={onMaximize}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/10 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="4" width="16" height="16" rx="2" />
          </svg>
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={onClose}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-red-400 hover:bg-red-500/20 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </motion.button>
      </div>
    </div>
  )
}