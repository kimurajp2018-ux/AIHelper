import { useState, useEffect } from 'react'
import CompactAssistant from './components/CompactAssistant'
import DashboardAssistant from './components/DashboardAssistant'
import { useVoiceAssistantState } from './hooks/useVoiceAssistantState'

type WindowMode = 'compact' | 'dashboard'

export default function App() {
  const [mode, setMode] = useState<WindowMode>('compact')
  const {
    state,
    handleMicClick,
    audioLevel,
    stopSpeaking,
  } = useVoiceAssistantState()

  useEffect(() => {
    // Ask main process for current mode on mount
    window.auraAPI?.windowGetMode?.().then((m) => {
      if (m === 'compact' || m === 'dashboard') {
        setMode(m)
      }
    }).catch(() => {
      // fallback to compact
      setMode('compact')
    })
  }, [])

  const switchToDashboard = () => {
    setMode('dashboard')
    window.auraAPI?.windowSetMode?.('dashboard').catch(console.error)
  }

  const switchToCompact = () => {
    setMode('compact')
    window.auraAPI?.windowSetMode?.('compact').catch(console.error)
  }

  if (mode === 'compact') {
    return (
      <div
        className="h-full w-full overflow-hidden select-none"
        style={{
          background: 'transparent',
          borderRadius: 28,
        }}
      >
        <CompactAssistant
          state={state}
          audioLevel={audioLevel}
          onMicClick={handleMicClick}
          onExpand={switchToDashboard}
          onStop={stopSpeaking}
        />
      </div>
    )
  }

  return <DashboardAssistant onCollapse={switchToCompact} />
}
