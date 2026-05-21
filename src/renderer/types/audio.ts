export interface AudioLevelData {
  current: number
  average: number
  peak: number
}

export type PermissionStatus = 'pending' | 'granted' | 'denied'

export interface UseMicrophoneInputReturn {
  audioLevel: number
  audioLevelData: AudioLevelData
  permissionStatus: PermissionStatus
  errorMessage: string | null
  isActive: boolean
  currentDeviceLabel: string | null
  simulateAudioLevel: boolean
  setSimulateAudioLevel: (v: boolean) => void
  startListening: () => Promise<void>
  stopListening: () => void
}