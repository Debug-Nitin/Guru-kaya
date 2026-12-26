import { useState, type FormEvent } from 'react'
import chevronDownIcon from '../assets/icons/chevron-down.svg'
import eyeIcon from '../assets/icons/eye.svg'
import eyeOffIcon from '../assets/icons/eye-off.svg'
import googleIcon from '../assets/icons/google.svg'
import { loginUser, registerUser } from '../services/authApi'
import {
  loginUser as mockLogin,
  registerUser as mockRegister,
} from '../services/mockAuth'
import {
  EXPERIENCE_LEVELS,
  FITNESS_GOALS,
  type AuthMode,
  type UserProfile,
} from '../types/auth'
import { ComingSoonModal } from './ComingSoonModal'
import './AuthCard.css'

const DEMO_CREDENTIALS = {
  email: 'warrior@gurukaya.app',
  password: 'Parashu@123',
} as const

interface AuthCardProps {
  onAuthenticated: (user: UserProfile) => void
}

interface FieldErrors {
  email?: string
  password?: string
  fitnessGoal?: string
  experienceLevel?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthCard({ onAuthenticated }: AuthCardProps) {
  const [mode, setMode] = useState<AuthMode>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fitnessGoal, setFitnessGoal] = useState('')
  const [experienceLevel, setExperienceLevel] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showOAuthModal, setShowOAuthModal] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isSignUp = mode === 'signup'

  function clearError(field: keyof FieldErrors) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    if (formError) setFormError('')
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode)
    setFieldErrors({})
    setFormError('')
    setShowPassword(false)
  }

  function fillDemoAccount() {
    setEmail(DEMO_CREDENTIALS.email)
    setPassword(DEMO_CREDENTIALS.password)
    setFieldErrors({})
    setFormError('')
  }

  function validate(): boolean {
    const errors: FieldErrors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      errors.email = 'Please enter your email address.'
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.'
    }

    if (!password) {
      errors.password = 'Please enter your password.'
    } else if (isSignUp && password.length < 8) {
      errors.password = 'Password must be at least 8 characters.'
    }

    if (isSignUp) {
      if (!fitnessGoal) {
        errors.fitnessGoal = 'Select your primary fitness goal.'
      }
      if (!experienceLevel) {
        errors.experienceLevel = 'Select your experience level.'
      }
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')

    if (!validate()) return

    setIsSubmitting(true)

    const authCall = isSignUp
      ? registerUser({ email, password, fitnessGoal, experienceLevel })
      : loginUser({ email, password })

    Promise.resolve(authCall).then((result) => {
      setIsSubmitting(false)
      if (result.ok) {
        onAuthenticated(result.user)
        return
      }
      // If the real backend is unreachable, silently fall back to mock auth
      // so the app stays usable during local development without MongoDB.
      const isNetworkError =
        result.error.toLowerCase().includes('could not reach') ||
        result.error.toLowerCase().includes('network') ||
        result.error.toLowerCase().includes('failed to fetch')

      if (isNetworkError) {
        const mockResult = isSignUp
          ? mockRegister({ email, password, fitnessGoal, experienceLevel })
          : mockLogin({ email, password })
        if (mockResult.ok) {
          onAuthenticated(mockResult.user)
          return
        }
      }

      setFormError(result.error)
    }).catch(() => {
      setIsSubmitting(false)
      setFormError('Something went wrong. Please try again.')
    })
  }

  function handleGoogleClick() {
    setFormError('')
    setShowOAuthModal(true)
  }

  return (
    <section className="gk-auth-card" aria-labelledby="auth-card-title">
      <h2 id="auth-card-title" className="gk-auth-title">
        Sign Up / Log In
      </h2>

      <div className="gk-mode-tabs" role="tablist" aria-label="Authentication mode">
        <button
          type="button"
          role="tab"
          aria-selected={isSignUp}
          className={`gk-mode-tab ${isSignUp ? 'is-active' : ''}`}
          onClick={() => switchMode('signup')}
        >
          Sign Up
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isSignUp}
          className={`gk-mode-tab ${!isSignUp ? 'is-active' : ''}`}
          onClick={() => switchMode('signin')}
        >
          Sign In
        </button>
      </div>

      {formError ? (
        <div className="gk-form-alert" role="alert">
          {formError}
        </div>
      ) : null}

      <form className="gk-auth-form" onSubmit={handleSubmit} noValidate>
        <div className="gk-field">
          <label htmlFor="auth-email" className="gk-label">
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="warrior@example.com"
            className={`gk-input ${fieldErrors.email ? 'is-invalid' : ''}`}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clearError('email')
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
          />
          {fieldErrors.email ? (
            <span id="auth-email-error" className="gk-field-error" role="alert">
              {fieldErrors.email}
            </span>
          ) : null}
        </div>

        <div className="gk-field">
          <label htmlFor="auth-password" className="gk-label">
            Password
          </label>
          <div className="gk-input-wrap">
            <input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              placeholder={isSignUp ? 'Minimum 8 characters' : 'Enter your password'}
              className={`gk-input gk-input-password ${
                fieldErrors.password ? 'is-invalid' : ''
              }`}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                clearError('password')
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? 'auth-password-error' : undefined
              }
            />
            <button
              type="button"
              className="gk-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              <img
                src={showPassword ? eyeOffIcon : eyeIcon}
                alt=""
                width={20}
                height={20}
              />
            </button>
          </div>
          {fieldErrors.password ? (
            <span id="auth-password-error" className="gk-field-error" role="alert">
              {fieldErrors.password}
            </span>
          ) : null}
        </div>

        {isSignUp ? (
          <>
            <div className="gk-field">
              <label htmlFor="auth-goal" className="gk-label">
                Fitness Goal
              </label>
              <div className="gk-select-wrap">
                <select
                  id="auth-goal"
                  name="fitnessGoal"
                  className={`gk-select ${
                    !fitnessGoal ? 'is-placeholder' : ''
                  } ${fieldErrors.fitnessGoal ? 'is-invalid' : ''}`}
                  value={fitnessGoal}
                  onChange={(e) => {
                    setFitnessGoal(e.target.value)
                    clearError('fitnessGoal')
                  }}
                  aria-invalid={Boolean(fieldErrors.fitnessGoal)}
                  aria-describedby={
                    fieldErrors.fitnessGoal ? 'auth-goal-error' : undefined
                  }
                >
                  <option value="">Select your fitness goal</option>
                  {FITNESS_GOALS.map((goal) => (
                    <option key={goal} value={goal}>
                      {goal}
                    </option>
                  ))}
                </select>
                <img
                  src={chevronDownIcon}
                  alt=""
                  className="gk-select-chevron"
                  width={18}
                  height={18}
                  aria-hidden="true"
                />
              </div>
              {fieldErrors.fitnessGoal ? (
                <span id="auth-goal-error" className="gk-field-error" role="alert">
                  {fieldErrors.fitnessGoal}
                </span>
              ) : null}
            </div>

            <div className="gk-field">
              <label htmlFor="auth-experience" className="gk-label">
                Experience Level
              </label>
              <div className="gk-select-wrap">
                <select
                  id="auth-experience"
                  name="experienceLevel"
                  className={`gk-select ${
                    !experienceLevel ? 'is-placeholder' : ''
                  } ${fieldErrors.experienceLevel ? 'is-invalid' : ''}`}
                  value={experienceLevel}
                  onChange={(e) => {
                    setExperienceLevel(e.target.value)
                    clearError('experienceLevel')
                  }}
                  aria-invalid={Boolean(fieldErrors.experienceLevel)}
                  aria-describedby={
                    fieldErrors.experienceLevel
                      ? 'auth-experience-error'
                      : undefined
                  }
                >
                  <option value="">Select your experience level</option>
                  {EXPERIENCE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
                <img
                  src={chevronDownIcon}
                  alt=""
                  className="gk-select-chevron"
                  width={18}
                  height={18}
                  aria-hidden="true"
                />
              </div>
              {fieldErrors.experienceLevel ? (
                <span
                  id="auth-experience-error"
                  className="gk-field-error"
                  role="alert"
                >
                  {fieldErrors.experienceLevel}
                </span>
              ) : null}
            </div>
          </>
        ) : (
          <div className="gk-demo-hint">
            <div className="gk-demo-text">
              <strong>Demo user:</strong> {DEMO_CREDENTIALS.email} /{' '}
              {DEMO_CREDENTIALS.password}
            </div>
            <button
              type="button"
              className="gk-demo-fill-btn"
              onClick={fillDemoAccount}
            >
              Fill
            </button>
          </div>
        )}

        <button type="submit" className="gk-submit-btn" disabled={isSubmitting}>
          {isSubmitting
            ? 'Please wait…'
            : isSignUp
            ? 'Begin Your Sadhana / Register'
            : 'Resume Your Sadhana / Sign In'}
        </button>
      </form>

      <p className="gk-switch-prompt">
        {isSignUp ? 'Already have an account? ' : 'New to Guru Kaya? '}
        <button
          type="button"
          className="gk-link-btn"
          onClick={() => switchMode(isSignUp ? 'signin' : 'signup')}
        >
          {isSignUp ? 'Sign In' : 'Sign Up'}
        </button>
      </p>

      <div className="gk-social-row">
        <span className="gk-social-label">Or sign in via:</span>
        <div className="gk-social-buttons">
          <button
            type="button"
            className="gk-social-btn"
            aria-label="Sign in with Google (coming soon)"
            onClick={handleGoogleClick}
          >
            <img src={googleIcon} alt="" width={19} height={19} />
          </button>
        </div>
      </div>

      <ComingSoonModal
        open={showOAuthModal}
        onClose={() => setShowOAuthModal(false)}
      />
    </section>
  )
}
