/**
 * Real auth API client — connects to the Express + MongoDB backend.
 * Replaces mockAuth.ts for Phase 2.
 *
 * Access token is stored in module memory via apiClient.setAccessToken.
 * Refresh token lives in the HttpOnly gk_refresh cookie (browser-managed).
 */

import { apiFetch, setAccessToken } from './apiClient'
import type { AuthResult, SigninPayload, SignupPayload, UserProfile } from '../types/auth'

interface AuthResponse {
  accessToken?: string
  user?: {
    id: string
    email: string
    fitnessGoal: string
    experienceLevel: string
    createdAt: string
  }
  error?: string
  code?: string
}

function toUserProfile(raw: NonNullable<AuthResponse['user']>): UserProfile {
  return {
    id: raw.id,
    email: raw.email,
    fitnessGoal: raw.fitnessGoal,
    experienceLevel: raw.experienceLevel,
    createdAt: raw.createdAt,
  }
}

// ── Register ──────────────────────────────────────────────────────────────────

export async function registerUser(payload: SignupPayload): Promise<AuthResult> {
  try {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email,
        password: payload.password,
        fitnessGoal: payload.fitnessGoal,
        experienceLevel: payload.experienceLevel,
      }),
    })

    const data: AuthResponse = await res.json().catch(() => ({}))

    if (!res.ok) {
      return { ok: false, error: data.error ?? `Registration failed (HTTP ${res.status}).` }
    }

    if (data.accessToken) setAccessToken(data.accessToken)
    if (data.user) return { ok: true, user: toUserProfile(data.user) }

    return { ok: false, error: 'Unexpected response from server.' }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

// ── Login ─────────────────────────────────────────────────────────────────────

export async function loginUser(payload: SigninPayload): Promise<AuthResult> {
  try {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: payload.email, password: payload.password }),
    })

    const data: AuthResponse = await res.json().catch(() => ({}))

    if (!res.ok) {
      return { ok: false, error: data.error ?? `Login failed (HTTP ${res.status}).` }
    }

    if (data.accessToken) setAccessToken(data.accessToken)
    if (data.user) return { ok: true, user: toUserProfile(data.user) }

    return { ok: false, error: 'Unexpected response from server.' }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

// ── Logout ────────────────────────────────────────────────────────────────────

export async function logoutUser(): Promise<void> {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' })
  } catch {
    // Best-effort logout
  } finally {
    setAccessToken(null)
  }
}

// ── Restore session on page load (silent refresh) ─────────────────────────────

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

export async function restoreSession(): Promise<UserProfile | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })

    if (!res.ok) return null

    const data: AuthResponse = await res.json().catch(() => ({}))
    if (data.accessToken) setAccessToken(data.accessToken)
    if (data.user) return toUserProfile(data.user)
    return null
  } catch {
    return null
  }
}

// ── Get current user ──────────────────────────────────────────────────────────

export async function getSessionUser(): Promise<UserProfile | null> {
  try {
    const res = await apiFetch('/api/auth/me')
    if (!res.ok) return null
    const data: AuthResponse = await res.json().catch(() => ({}))
    return data.user ? toUserProfile(data.user) : null
  } catch {
    return null
  }
}
