import { AuthCard } from '../components/AuthCard'
import { Header } from '../components/Header'
import { HeroSection } from '../components/HeroSection'
import type { UserProfile } from '../types/auth'
import './SignupPage.css'

interface SignupPageProps {
  onAuthenticated: (user: UserProfile) => void
}

export function SignupPage({ onAuthenticated }: SignupPageProps) {
  return (
    <div id="top" className="gk-signup-page">
      <Header />
      <main className="gk-signup-main">
        <div className="gk-signup-grid">
          <HeroSection />
          <div className="gk-signup-card-col">
            <AuthCard onAuthenticated={onAuthenticated} />
          </div>
        </div>
      </main>
    </div>
  )
}
