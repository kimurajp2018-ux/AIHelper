export type AssistantState = 'idle' | 'recording' | 'transcribing' | 'thinking' | 'speaking' | 'error'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export interface StatusCapability {
  id: string
  label: string
  subLabel: string
  active: boolean
}

export interface QuickAction {
  id: string
  label: string
  icon: string
}

export interface AssistantBehavior {
  useCasualLanguage: boolean
  avoidCode: boolean
  avoidTechnicalTerms: boolean
  shortResponses: boolean
  confirmWhenUncertain: boolean
  ignoreBackgroundNoise: boolean
}