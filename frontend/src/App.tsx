import { useEffect, useState } from 'react'
import { ExplorePage } from './pages/ExplorePage'
import { SignupPage } from './pages/SignupPage'
import { registerAuthExpiredCallback } from './services/apiClient'
import { logoutUser, restoreSession } from './services/authApi'
import { getSessionUser as getMockSessionUser, logoutUser as mockLogout } from './services/mockAuth'
import type { UserProfile } from './types/auth'

type AppState = 'loading' | 'auth' | 'explore'

function App() {
  const [appState, setAppState] = useState<AppState>('loading')
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  // Track whether the current session is backed by the real JWT backend or mock localStorage
  const [sessionMode, setSessionMode] = useState<'real' | 'mock'>('real')

  useEffect(() => {
    // 1. Try the real JWT session (refresh-token cookie → /api/auth/refresh)
    restoreSession().then((user) => {
      if (user) {
        setCurrentUser(user)
        setSessionMode('real')
        setAppState('explore')
        return
      }
      // 2. Fall back to the mock localStorage session (Phase 1 / no-backend mode)
      const mockUser = getMockSessionUser()
      if (mockUser) {
        setCurrentUser(mockUser)
        setSessionMode('mock')
        setAppState('explore')
        return
      }
      setAppState('auth')
    })
  }, [])

  useEffect(() => {
    // When the JWT pair expires entirely, the apiClient fires this callback.
    // Drop back to auth — but keep the mock session untouched so it still works.
    registerAuthExpiredCallback(() => {
      if (sessionMode === 'real') {
        setCurrentUser(null)
        setAppState('auth')
      }
    })
  }, [sessionMode])

  function handleAuthenticated(user: UserProfile) {
    setCurrentUser(user)
    // If the new authApi sets an accessToken, we're in real mode
    setSessionMode('real')
    setAppState('explore')
  }

  async function handleSignOut() {
    if (sessionMode === 'real') {
      await logoutUser()
    } else {
      mockLogout()
    }
    setCurrentUser(null)
    setSessionMode('real')
    setAppState('auth')
  }

  if (appState === 'loading') {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100dvh',
          background: 'var(--color-bg, #0d0d0d)',
          color: 'var(--color-text-muted, #888)',
          fontFamily: 'var(--font-body, sans-serif)',
          fontSize: '0.95rem',
        }}
      >
        Loading…
      </div>
    )
  }

  if (appState === 'explore' && currentUser) {
    return <ExplorePage user={currentUser} onSignOut={handleSignOut} />
  }

  return <SignupPage onAuthenticated={handleAuthenticated} />
}

export default App
