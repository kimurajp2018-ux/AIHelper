export function calculateRMS(dataArray: Uint8Array): number {
  let sum = 0
  for (let i = 0; i < dataArray.length; i++) {
    sum += dataArray[i] * dataArray[i]
  }
  return Math.sqrt(sum / dataArray.length)
}

export function normalizeAudioLevel(rms: number, maxRaw: number = 255): number {
  return Math.min(1, rms / maxRaw)
}

export function smoothLevel(current: number, previous: number, smoothing: number = 0.3): number {
  return previous * (1 - smoothing) + current * smoothing
}

export function clampLevel(level: number, min: number = 0, max: number = 1): number {
  return Math.max(min, Math.min(max, level))
}