/**
 * Thin fetch wrapper that:
 *   1. Attaches the in-memory access token as `Authorization: Bearer <token>`.
 *   2. On 401, attempts a silent token refresh once, then retries.
 *   3. On second 401, clears auth state and forces the app back to the login screen.
 *
 * Access tokens are stored in module-level memory only (never localStorage / sessionStorage)
 * to minimise XSS exposure. Refresh tokens live in an HttpOnly cookie — the browser sends
 * them automatically with `credentials: 'include'`.
 */

type AuthChangeCallback = () => void

let accessToken: string | null = null
let onAuthExpired: AuthChangeCallback | null = null

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

// ── Token store ───────────────────────────────────────────────────────────────

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

export function registerAuthExpiredCallback(cb: AuthChangeCallback): void {
  onAuthExpired = cb
}

// ── Silent refresh ─────────────────────────────────────────────────────────────

let refreshPromise: Promise<boolean> | null = null

async function silentRefresh(): Promise<boolean> {
  // Deduplicate concurrent refresh attempts
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      })

      if (!res.ok) {
        accessToken = null
        onAuthExpired?.()
        return false
      }

      const data = (await res.json()) as { accessToken?: string }
      if (data.accessToken) {
        accessToken = data.accessToken
        return true
      }

      accessToken = null
      onAuthExpired?.()
      return false
    } catch {
      accessToken = null
      onAuthExpired?.()
      return false
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

// ── Core fetch wrapper ────────────────────────────────────────────────────────

export async function apiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const url = `${BASE_URL}${path}`

  const headers = new Headers(init.headers as HeadersInit)
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }
  if (!headers.has('Content-Type') && init.method && init.method !== 'GET') {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  })

  if (response.status !== 401) return response

  // Try a silent refresh once
  const refreshed = await silentRefresh()
  if (!refreshed) {
    // Return the original 401 — the caller handles it
    return response
  }

  // Retry with the new access token
  const retryHeaders = new Headers(init.headers as HeadersInit)
  if (accessToken) {
    retryHeaders.set('Authorization', `Bearer ${accessToken}`)
  }

  return fetch(url, {
    ...init,
    headers: retryHeaders,
    credentials: 'include',
  })
}
