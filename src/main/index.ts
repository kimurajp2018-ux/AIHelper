import { app, BrowserWindow, ipcMain, session, screen } from 'electron'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { getSafeSettings, getSettings, saveSettings, updateSetting, updateWindowMode, updateWindowBounds, updateDockEdge, type AuraSettings, type WindowMode, type DockEdge } from './settingsStore'
import { testLLM, runManualTextTurn } from './llmService'
import { testTTS } from './ttsService'
import { transcribeAudio } from './sttService'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

process.env.DIST_ELECTRON = path.join(__dirname, '..')
process.env.DIST = path.join(process.env.DIST_ELECTRON, '..')
process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL
  ? path.join(process.env.DIST_ELECTRON, '..')
  : path.join(process.env.DIST, 'public')

let mainWindow: BrowserWindow | null = null

const preload = path.join(__dirname, '../preload/index.js')
const indexPath = path.join(__dirname, '..', '..', 'dist', 'index.html')

console.log('[Main] __dirname:', __dirname)
console.log('[Main] preload path:', preload)
console.log('[Main] preload exists:', fs.existsSync(preload))
console.log('[Main] indexPath:', indexPath)


// ============================================================
// Window Mode System
// ============================================================
const COMPACT_WIDTH = 420
const COMPACT_HEIGHT = 150
const DASHBOARD_WIDTH = 1600
const DASHBOARD_HEIGHT = 950
const SNAP_THRESHOLD = 24

function getCenteredPosition(width: number, height: number) {
  const primaryDisplay = screen.getPrimaryDisplay()
  const { workArea } = primaryDisplay
  return {
    x: Math.round(workArea.x + (workArea.width - width) / 2),
    y: Math.round(workArea.y + (workArea.height - height) / 2),
  }
}

function getDefaultCompactPosition() {
  const primaryDisplay = screen.getPrimaryDisplay()
  const { workArea } = primaryDisplay
  return {
    x: Math.round(workArea.x + workArea.width - COMPACT_WIDTH - 20),
    y: Math.round(workArea.y + workArea.height - COMPACT_HEIGHT - 40),
  }
}

function applyWindowMode(mode: WindowMode) {
  if (!mainWindow) return
  console.log('[Main] applyWindowMode:', mode)

  const settings = getSettings()

  if (mode === 'compact') {
    const compactBounds = settings.window.compactBounds
    const pos = compactBounds
      ? { x: compactBounds.x, y: compactBounds.y }
      : getDefaultCompactPosition()

    mainWindow.setResizable(false)
    mainWindow.setMinimumSize(COMPACT_WIDTH, COMPACT_HEIGHT)
    mainWindow.setMaximumSize(COMPACT_WIDTH, COMPACT_HEIGHT)
    mainWindow.setSize(COMPACT_WIDTH, COMPACT_HEIGHT)
    mainWindow.setPosition(pos.x, pos.y)
    mainWindow.setAlwaysOnTop(true, 'floating')
    mainWindow.setSkipTaskbar(true)
  } else {
    const dashboardBounds = settings.window.dashboardBounds
    const pos = dashboardBounds
      ? { x: dashboardBounds.x, y: dashboardBounds.y }
      : getCenteredPosition(DASHBOARD_WIDTH, DASHBOARD_HEIGHT)
    const size = dashboardBounds
      ? { width: dashboardBounds.width, height: dashboardBounds.height }
      : { width: DASHBOARD_WIDTH, height: DASHBOARD_HEIGHT }

    mainWindow.setResizable(true)
    mainWindow.setMinimumSize(1280, 760)
    mainWindow.setMaximumSize(0, 0)
    mainWindow.setSize(size.width, size.height)
    mainWindow.setPosition(pos.x, pos.y)
    mainWindow.setAlwaysOnTop(false)
    mainWindow.setSkipTaskbar(false)
  }
}

function snapToNearestEdge(win: BrowserWindow): { edge: DockEdge; bounds: { x: number; y: number; width: number; height: number } } {
  const bounds = win.getBounds()
  const nearestDisplay = screen.getDisplayNearestPoint({ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 })
  const workArea = nearestDisplay.workArea

  const distLeft = Math.abs(bounds.x - workArea.x)
  const distRight = Math.abs((bounds.x + bounds.width) - (workArea.x + workArea.width))
  const distTop = Math.abs(bounds.y - workArea.y)
  const distBottom = Math.abs((bounds.y + bounds.height) - (workArea.y + workArea.height))

  let edge: DockEdge = null
  let snappedBounds = { ...bounds }

  const minDist = Math.min(distLeft, distRight, distTop, distBottom)
  if (minDist <= SNAP_THRESHOLD) {
    if (minDist === distLeft) {
      edge = 'left'
      snappedBounds.x = workArea.x
    } else if (minDist === distRight) {
      edge = 'right'
      snappedBounds.x = workArea.x + workArea.width - bounds.width
    } else if (minDist === distTop) {
      edge = 'top'
      snappedBounds.y = workArea.y
    } else {
      edge = 'bottom'
      snappedBounds.y = workArea.y + workArea.height - bounds.height
    }
  }

  return { edge, bounds: snappedBounds }
}

function createWindow() {
  const settings = getSettings()
  const initialMode = settings.window.mode || 'compact'

  const isCompact = initialMode === 'compact'
  const width = isCompact ? COMPACT_WIDTH : DASHBOARD_WIDTH
  const height = isCompact ? COMPACT_HEIGHT : DASHBOARD_HEIGHT

  let x = 0, y = 0
  if (isCompact) {
    const pos = settings.window.compactBounds
      ? { x: settings.window.compactBounds.x, y: settings.window.compactBounds.y }
      : getDefaultCompactPosition()
    x = pos.x
    y = pos.y
  } else {
    const pos = getCenteredPosition(width, height)
    x = pos.x
    y = pos.y
  }

  mainWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    minWidth: isCompact ? COMPACT_WIDTH : 1280,
    minHeight: isCompact ? COMPACT_HEIGHT : 760,
    maxWidth: isCompact ? COMPACT_WIDTH : undefined,
    maxHeight: isCompact ? COMPACT_HEIGHT : undefined,
    frame: false,
    transparent: false,
    backgroundColor: '#070A16',
    alwaysOnTop: isCompact,
    skipTaskbar: isCompact,
    resizable: !isCompact,
    webPreferences: {
      preload,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  })

  mainWindow.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error('[Main] preload-error:', preloadPath, error)
  })

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Main] did-finish-load')
  })

  mainWindow.webContents.on('dom-ready', () => {
    console.log('[Main] dom-ready')
  })

  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    console.log('[Renderer console]', { level, message, line, sourceId })
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    if (process.env.VITE_DEVTOOLS === 'true') {
      mainWindow.webContents.openDevTools()
    }
  } else {
    mainWindow.loadFile(indexPath)
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Compact mode: save position
  mainWindow.on('moved', () => {
    if (!mainWindow) return
    const settings = getSettings()
    if (settings.window.mode !== 'compact') return
    const bounds = mainWindow.getBounds()
    updateWindowBounds('compact', bounds)
  })

  // Dashboard mode: save bounds
  mainWindow.on('resize', () => {
    if (!mainWindow) return
    const settings = getSettings()
    if (settings.window.mode !== 'dashboard') return
    const bounds = mainWindow.getBounds()
    updateWindowBounds('dashboard', bounds)
  })

  mainWindow.on('move', () => {
    if (!mainWindow) return
    const settings = getSettings()
    if (settings.window.mode !== 'dashboard') return
    const bounds = mainWindow.getBounds()
    updateWindowBounds('dashboard', bounds)
  })
}

app.whenReady().then(() => {
  // Set up media permission handler - auto-grant microphone access
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    if (permission === 'media') {
      callback(true)
    } else {
      callback(false)
    }
  })

  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

// Window controls
ipcMain.on('window-minimize', () => {
  mainWindow?.minimize()
})

ipcMain.on('window-maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})

ipcMain.on('window-close', () => {
  mainWindow?.close()
})

// DevTools
ipcMain.on('window-open-devtools', () => {
  mainWindow?.webContents.openDevTools()
})

ipcMain.handle('window-is-maximized', () => {
  return mainWindow?.isMaximized()
})

// Window Mode IPC
ipcMain.handle('window:get-mode', () => {
  const settings = getSettings()
  return settings.window.mode
})

ipcMain.handle('window:set-mode', (_event, mode: WindowMode) => {
  console.log('[Main] window:set-mode', mode)
  updateWindowMode(mode)
  applyWindowMode(mode)
  return { ok: true, mode }
})

ipcMain.handle('window:snap-to-edge', () => {
  if (!mainWindow) return { ok: false, edge: null }
  const { edge, bounds } = snapToNearestEdge(mainWindow)
  if (edge) {
    mainWindow.setPosition(bounds.x, bounds.y)
    updateWindowBounds('compact', bounds)
    updateDockEdge(edge)
  }
  return { ok: true, edge, bounds }
})

// Settings IPC handlers
console.log('[Main IPC] registering settings:get')
ipcMain.handle('settings:get', () => {
  console.log('[Main] settings:get called')
  return getSafeSettings()
})

console.log('[Main IPC] registering settings:save')
ipcMain.handle('settings:save', (_event, settings: {
  llm?: { provider?: string; baseUrl?: string; model?: string; apiKey?: string }
  tts?: { provider?: string; endpoint?: string; model?: string; voiceId?: string; apiKey?: string }
  stt?: { provider?: string; baseUrl?: string; model?: string; apiKey?: string; language?: string; server?: string; functionId?: string }
}) => {
  console.log('[Main] settings:save called')

  const currentSettings = getSettings()

  if (settings.llm) {
    const llmUpdates: Partial<typeof currentSettings.llm> = {}
    if (settings.llm.provider !== undefined) llmUpdates.provider = settings.llm.provider as any
    if (settings.llm.baseUrl !== undefined) llmUpdates.baseUrl = settings.llm.baseUrl
    if (settings.llm.model !== undefined) llmUpdates.model = settings.llm.model
    if (settings.llm.apiKey !== undefined && settings.llm.apiKey !== '') {
      llmUpdates.apiKey = settings.llm.apiKey
    }
    if (Object.keys(llmUpdates).length > 0) {
      updateSetting('llm', llmUpdates)
    }
  }

  if (settings.tts) {
    const ttsUpdates: Partial<typeof currentSettings.tts> = {}
    if (settings.tts.provider !== undefined) ttsUpdates.provider = settings.tts.provider as any
    if (settings.tts.endpoint !== undefined) ttsUpdates.endpoint = settings.tts.endpoint
    if (settings.tts.model !== undefined) ttsUpdates.model = settings.tts.model
    if (settings.tts.voiceId !== undefined) { ttsUpdates.voiceId = settings.tts.voiceId; console.log('[Main] saving voiceId:', settings.tts.voiceId) }
    if (settings.tts.apiKey !== undefined && settings.tts.apiKey !== '') {
      ttsUpdates.apiKey = settings.tts.apiKey
    }
    if (Object.keys(ttsUpdates).length > 0) {
      updateSetting('tts', ttsUpdates)
    }
  }

  if (settings.stt) {
    const sttUpdates: Partial<typeof currentSettings.stt> = {}
    if (settings.stt.provider !== undefined) sttUpdates.provider = settings.stt.provider as any
    if (settings.stt.baseUrl !== undefined) sttUpdates.baseUrl = settings.stt.baseUrl
    if (settings.stt.model !== undefined) sttUpdates.model = settings.stt.model
    if (settings.stt.apiKey !== undefined && settings.stt.apiKey !== '') {
      sttUpdates.apiKey = settings.stt.apiKey
    }
    if (settings.stt.language !== undefined) sttUpdates.language = settings.stt.language
    if (settings.stt.server !== undefined) sttUpdates.server = settings.stt.server
    if (settings.stt.functionId !== undefined) sttUpdates.functionId = settings.stt.functionId
    if (Object.keys(sttUpdates).length > 0) {
      updateSetting('stt', sttUpdates)
    }
  }

  const updatedSettings = getSafeSettings()
  return {
    ok: true,
    apiKeySuffixes: {
      llm: updatedSettings.llm.apiKeySuffix,
      tts: updatedSettings.tts.apiKeySuffix,
      stt: updatedSettings.stt.apiKeySuffix,
    },
  }
})

// LLM test handler
console.log('[Main IPC] registering llm:test')
ipcMain.handle('llm:test', async (_event, input?: { prompt?: string }) => {
  console.log('[Main] llm:test called')
  return testLLM(input?.prompt)
})

// TTS test handler
console.log('[Main IPC] registering tts:test')
ipcMain.handle('tts:test', async (_event, input?: { text?: string }) => {
  console.log('[Main] tts:test called')
  return testTTS(input?.text)
})

// Conversation manual turn handler
console.log('[Main IPC] registering conversation:manual-turn')
ipcMain.handle('conversation:manual-turn', async (_event, input: { text: string }) => {
  console.log('[Main] conversation:manual-turn called')
  return runManualTextTurn(input.text)
})

// STT transcription handler
console.log('[Main IPC] registering stt:transcribe')
ipcMain.handle('stt:transcribe', async (_event, input: { audioBase64: string; mimeType?: string; language?: string; audioSize?: number; durationMs?: number; sampleRate?: number; channels?: number; bitDepth?: number }) => {
  console.log('[Main] stt:transcribe called')
  console.log('[Main] audio base64 length:', input.audioBase64?.length || 0)
  console.log('[Main] audioSize:', input.audioSize)
  console.log('[Main] durationMs:', input.durationMs)
  if (input.mimeType === 'audio/wav') {
    console.log('[Aura STT] audio format:', input.mimeType)
    console.log('[Aura STT] sampleRate:', input.sampleRate)
    console.log('[Aura STT] channels:', input.channels)
    console.log('[Aura STT] bitDepth:', input.bitDepth)
    console.log('[Aura STT] audioSize:', input.audioSize)
  }
  return transcribeAudio(input.audioBase64, input.mimeType || 'audio/webm', input.language || 'zh-CN', input.audioSize, input.durationMs)
})