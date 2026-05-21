import { contextBridge, ipcRenderer } from 'electron'

console.log("[Preload] loaded")

try {
  const auraAPI = {
    ping: () => 'pong',
    getSettings: () => ipcRenderer.invoke('settings:get'),
    saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
    testLLM: (input) => ipcRenderer.invoke('llm:test', input),
    testTTS: (input) => ipcRenderer.invoke('tts:test', input),
    runManualTextTurn: (input) => ipcRenderer.invoke('conversation:manual-turn', input),
    transcribeAudio: (input) => ipcRenderer.invoke('stt:transcribe', input),
    windowOpenDevTools: () => ipcRenderer.send('window-open-devtools'),
    windowSetMode: (mode: string) => ipcRenderer.invoke('window:set-mode', mode),
    windowGetMode: () => ipcRenderer.invoke('window:get-mode'),
    windowSnapToEdge: () => ipcRenderer.invoke('window:snap-to-edge'),
  }

  const electronAPI = {
    windowMinimize: () => ipcRenderer.send('window-minimize'),
    windowMaximize: () => ipcRenderer.send('window-maximize'),
    windowClose: () => ipcRenderer.send('window-close'),
  }

  console.log("[Preload] auraAPI created:", Object.keys(auraAPI))
  console.log("[Preload] electronAPI created:", Object.keys(electronAPI))

  contextBridge.exposeInMainWorld('auraAPI', auraAPI)
  contextBridge.exposeInMainWorld('electronAPI', electronAPI)

  console.log("[Preload] APIs exposed successfully")
} catch (error) {
  console.error("[Preload] expose failed:", error)
}
