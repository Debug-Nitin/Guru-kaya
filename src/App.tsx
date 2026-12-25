import { useState } from 'react'
import { SignupPage } from './pages/SignupPage'
import { WorkspacePlaceholder } from './pages/WorkspacePlaceholder'
import { getSessionUser, logoutUser } from './services/mockAuth'
import type { UserProfile } from './types/auth'

function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() =>
    getSessionUser(),
  )

  function handleSignOut() {
    logoutUser()
    setCurrentUser(null)
  }

  if (currentUser) {
    return (
      <WorkspacePlaceholder user={currentUser} onSignOut={handleSignOut} />
    )
  }

  return <SignupPage onAuthenticated={setCurrentUser} />
}

export default App
