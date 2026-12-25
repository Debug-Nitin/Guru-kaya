import type {
  AuthResult,
  SigninPayload,
  SignupPayload,
  SocialProvider,
  UserProfile,
} from '../types/auth'

/**
 * Client-side mock authentication store.
 * Swap these functions with real API calls when the backend/DB layer is ready.
 */

interface StoredMockUser extends UserProfile {
  password: string
}

const USERS_STORAGE_KEY = 'gurukaya.mockUsers.v1'
const SESSION_STORAGE_KEY = 'gurukaya.sessionUser.v1'

export const DEMO_CREDENTIALS = {
  email: 'warrior@gurukaya.app',
  password: 'Parashu@123',
} as const

const SEEDED_USERS: StoredMockUser[] = [
  {
    id: 'mock-warrior-1',
    email: DEMO_CREDENTIALS.email,
    password: DEMO_CREDENTIALS.password,
    fitnessGoal: 'Build Warrior Strength',
    experienceLevel: 'Intermediate (6–24 months)',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'mock-demo-2',
    email: 'demo@gurukaya.app',
    password: 'GuruKaya@1',
    fitnessGoal: 'Fat Loss & Conditioning',
    experienceLevel: 'Beginner (New to training)',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
]

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function toPublicProfile(user: StoredMockUser): UserProfile {
  const { password: _password, ...profile } = user
  void _password
  return profile
}

function readStoredUsers(): StoredMockUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY)
    if (!raw) {
      return [...SEEDED_USERS]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return [...SEEDED_USERS]
    }
    // Always keep seeded demo accounts available even if storage was modified
    const existingEmails = new Set(
      parsed
        .filter((u): u is StoredMockUser => Boolean(u && typeof u.email === 'string'))
        .map((u) => normalizeEmail(u.email)),
    )
    const missingSeeds = SEEDED_USERS.filter(
      (seed) => !existingEmails.has(normalizeEmail(seed.email)),
    )
    return [...missingSeeds, ...parsed]
  } catch {
    return [...SEEDED_USERS]
  }
}

function saveStoredUsers(users: StoredMockUser[]): void {
  try {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
  } catch {
    // Ignore quota or private-browsing storage errors in mock mode
  }
}

function saveSession(user: UserProfile): void {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Ignore storage errors in mock mode
  }
}

export function getSessionUser(): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<UserProfile>
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.id !== 'string') {
      return null
    }
    return {
      id: parsed.id,
      email: parsed.email,
      fitnessGoal: parsed.fitnessGoal ?? 'Build Warrior Strength',
      experienceLevel: parsed.experienceLevel ?? 'Beginner (New to training)',
      provider: parsed.provider,
      createdAt: parsed.createdAt ?? new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function registerUser(payload: SignupPayload): AuthResult {
  const email = normalizeEmail(payload.email)
  const users = readStoredUsers()

  if (users.some((u) => normalizeEmail(u.email) === email)) {
    return {
      ok: false,
      error: 'An account with this email already exists. Try signing in instead.',
    }
  }

  const newUser: StoredMockUser = {
    id: `mock-${Date.now()}`,
    email,
    password: payload.password,
    fitnessGoal: payload.fitnessGoal,
    experienceLevel: payload.experienceLevel,
    createdAt: new Date().toISOString(),
  }

  saveStoredUsers([...users, newUser])
  const profile = toPublicProfile(newUser)
  saveSession(profile)
  return { ok: true, user: profile }
}

export function loginUser(payload: SigninPayload): AuthResult {
  const email = normalizeEmail(payload.email)
  const users = readStoredUsers()
  const match = users.find((u) => normalizeEmail(u.email) === email)

  if (!match || match.password !== payload.password) {
    return {
      ok: false,
      error: 'Invalid email or password. Check your details or use the demo account.',
    }
  }

  const profile = toPublicProfile(match)
  saveSession(profile)
  return { ok: true, user: profile }
}

export function loginWithProvider(provider: SocialProvider): AuthResult {
  const mockEmail =
    provider === 'Google' ? 'google.warrior@gurukaya.app' : 'linkedin.warrior@gurukaya.app'
  const profile: UserProfile = {
    id: `mock-${provider.toLowerCase()}-user`,
    email: mockEmail,
    fitnessGoal: 'Build Warrior Strength',
    experienceLevel: 'Intermediate (6–24 months)',
    provider,
    createdAt: new Date().toISOString(),
  }
  saveSession(profile)
  return { ok: true, user: profile }
}

export function logoutUser(): void {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Ignore storage errors in mock mode
  }
}
