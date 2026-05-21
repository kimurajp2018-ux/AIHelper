import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useVoiceAssistantState } from '../hooks/useVoiceAssistantState'
import Sidebar from './Sidebar'
import VoiceOrb from './VoiceOrb'
import SuggestionCards from './SuggestionCards'
import RecentChats from './RecentChats'
import BottomInputBar from './BottomInputBar'
import RightPanel from './RightPanel'
import SettingsPanel from './SettingsPanel'
import ConversationPanel from './ConversationPanel'

const starPositions = [
  { top: '6%', left: '28%' },
  { top: '12%', left: '62%' },
  { top: '18%', left: '45%' },
  { top: '8%', left: '78%' },
  { top: '32%', left: '15%' },
  { top: '48%', left: '55%' },
  { top: '65%', left: '35%' },
  { top: '22%', left: '85%' },
  { top: '55%', left: '75%' },
  { top: '75%', left: '20%' },
]

const dragStyle = { WebkitAppRegion: 'drag' } as React.CSSProperties
const noDragStyle = { WebkitAppRegion: 'no-drag' } as React.CSSProperties

interface DashboardAssistantProps {
  onCollapse: () => void
}

export default function DashboardAssistant({ onCollapse }: DashboardAssistantProps) {
  const { state, messages, handleMicClick, handleQuickAction, errorMessage, audioLevel, stopSpeaking } = useVoiceAssistantState()
  const [activeSidebarItem, setActiveSidebarItem] = useState('首页')

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.code === 'Space') {
        e.preventDefault()
        handleMicClick()
      }
      if (e.altKey && e.code === 'KeyQ') {
        e.preventDefault()
        window.auraAPI?.windowOpenDevTools?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleMicClick])

  const handleWindowMinimize = () => (window as any).electronAPI?.windowMinimize?.()
  const handleWindowMaximize = () => (window as any).electronAPI?.windowMaximize?.()
  const handleWindowClose = () => (window as any).electronAPI?.windowClose?.()

  const isSettings = activeSidebarItem === '设置'
  const isChatHistory = activeSidebarItem === '对话记录'

  return (
    <div className="h-screen w-screen flex app-bg overflow-hidden select-none relative">
      {/* Collapse button */}
      <button
        onClick={onCollapse}
        className="absolute top-4 right-4 z-50 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-105"
        style={{
          background: 'rgba(10, 18, 38, 0.6)',
          border: '1px solid rgba(120, 160, 255, 0.16)',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.06)',
          WebkitAppRegion: 'no-drag',
        } as React.CSSProperties}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-text-muted">
          <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />
        </svg>
      </button>

      <div className="star-field">
        {starPositions.map((pos, i) => (
          <div
            key={i}
            className="star"
            style={{
              top: pos.top,
              left: pos.left,
              animationDelay: `${i * 0.7}s`,
              animationDuration: `${3 + Math.random() * 3}s`,
            }}
          />
        ))}
      </div>

      <aside
        className="w-[220px] h-full shrink-0 py-6 px-4 relative z-10"
        style={dragStyle}
      >
        <div style={noDragStyle}>
          <Sidebar
            activeItem={activeSidebarItem}
            onItemClick={setActiveSidebarItem}
            onMinimize={handleWindowMinimize}
            onMaximize={handleWindowMaximize}
            onClose={handleWindowClose}
          />
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full min-w-0 relative z-10">
        {!isSettings && !isChatHistory && (
          <div className="pt-6 px-8 shrink-0" style={dragStyle}>
            <div style={noDragStyle}>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <h1 className="text-[28px] font-semibold text-text-primary tracking-tight">
                  晚上好，Alex <span className="text-accent-blue-light">✨</span>
                </h1>
                <p className="mt-1 text-text-muted text-sm">
                  我是你的 AI 语音助手，随时为你提供帮助
                </p>
              </motion.div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto scrollbar-hide min-h-0">
          {isSettings ? (
            <div className="pt-6 px-8 h-full">
              <SettingsPanel />
            </div>
          ) : isChatHistory ? (
            <div className="pt-6 px-8 h-full">
              <ConversationPanel messages={messages} />
            </div>
          ) : (
            <div className="flex flex-col items-center w-full max-w-[800px] mx-auto px-6 pb-5">
              <VoiceOrb state={state} audioLevel={audioLevel} onStop={stopSpeaking} />
              <SuggestionCards
                onAction={handleQuickAction}
                disabled={state !== 'idle' && state !== 'speaking'}
              />
              <RecentChats />
              <div className="w-full mt-3">
                <BottomInputBar state={state} onMicClick={handleMicClick} />
              </div>
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400 text-center w-full"
                >
                  {errorMessage}
                </motion.div>
              )}
            </div>
          )}
        </div>
      </main>

      <aside
        className="w-[300px] h-full shrink-0 py-6 px-4 relative z-10"
        style={dragStyle}
      >
        <div style={noDragStyle}>
          {isSettings ? (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="h-full flex items-start justify-center pt-8"
            >
              <div className="text-sm text-text-muted">设置面板已在左侧主区域显示</div>
            </motion.div>
          ) : (
            <RightPanel />
          )}
        </div>
      </aside>
    </div>
  )
}
