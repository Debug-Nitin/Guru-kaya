export const FITNESS_GOALS = [
  'Build Warrior Strength',
  'Muscle Hypertrophy',
  'Fat Loss & Conditioning',
  'Mobility & Yoga Flow',
  'Endurance & Stamina',
] as const

export const EXPERIENCE_LEVELS = [
  'Beginner (New to training)',
  'Intermediate (6–24 months)',
  'Advanced (2+ years)',
] as const

export type AuthMode = 'signup' | 'signin'

export type SocialProvider = 'Google' | 'LinkedIn'

export interface UserProfile {
  id: string
  email: string
  fitnessGoal: string
  experienceLevel: string
  provider?: SocialProvider
  createdAt: string
}

export interface SignupPayload {
  email: string
  password: string
  fitnessGoal: string
  experienceLevel: string
}

export interface SigninPayload {
  email: string
  password: string
}

export type AuthResult =
  | { ok: true; user: UserProfile }
  | { ok: false; error: string }
