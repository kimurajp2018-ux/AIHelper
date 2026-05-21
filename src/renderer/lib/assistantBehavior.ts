import type { AssistantBehavior } from '../types/assistant'

export const assistantBehavior: AssistantBehavior = {
  useCasualLanguage: true,
  avoidCode: true,
  avoidTechnicalTerms: true,
  shortResponses: true,
  confirmWhenUncertain: true,
  ignoreBackgroundNoise: true,
}