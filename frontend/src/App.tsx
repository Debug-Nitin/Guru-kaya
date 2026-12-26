import { useState } from 'react'
import { ExplorePage } from './pages/ExplorePage'
import { SignupPage } from './pages/SignupPage'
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
    return <ExplorePage user={currentUser} onSignOut={handleSignOut} />
  }

  return <SignupPage onAuthenticated={setCurrentUser} />
}

export default App
