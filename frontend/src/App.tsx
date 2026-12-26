import { useEffect, useState } from 'react'
import { ExplorePage } from './pages/ExplorePage'
import { SignupPage } from './pages/SignupPage'
import { registerAuthExpiredCallback } from './services/apiClient'
import { logoutUser, restoreSession } from './services/authApi'
import type { UserProfile } from './types/auth'

type AppState = 'loading' | 'auth' | 'explore'

function App() {
  const [appState, setAppState] = useState<AppState>('loading')
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)

  // On mount: attempt silent session restore via the refresh-token cookie
  useEffect(() => {
    restoreSession().then((user) => {
      if (user) {
        setCurrentUser(user)
        setAppState('explore')
      } else {
        setAppState('auth')
      }
    })
  }, [])

  // Register a callback so apiClient can force sign-out when both tokens expire
  useEffect(() => {
    registerAuthExpiredCallback(() => {
      setCurrentUser(null)
      setAppState('auth')
    })
  }, [])

  function handleAuthenticated(user: UserProfile) {
    setCurrentUser(user)
    setAppState('explore')
  }

  async function handleSignOut() {
    await logoutUser()
    setCurrentUser(null)
    setAppState('auth')
  }

  if (appState === 'loading') {
    // Minimal loading state while we check the refresh-token cookie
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
