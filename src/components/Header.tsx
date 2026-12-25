import parashuLogo from '../assets/parashu-logo.svg'
import './Header.css'

interface HeaderProps {
  userEmail?: string
  onSignOut?: () => void
}

export function Header({ userEmail, onSignOut }: HeaderProps) {
  return (
    <header className="gk-header">
      <div className="gk-header-inner">
        <a href="#top" className="gk-brand" aria-label="GURU KAYA home">
          <img
            src={parashuLogo}
            alt=""
            className="gk-brand-logo"
            width={34}
            height={34}
          />
          <span className="gk-brand-name">GURU KAYA</span>
        </a>

        {userEmail && onSignOut ? (
          <div className="gk-header-actions">
            <span className="gk-user-pill" title={userEmail}>
              {userEmail}
            </span>
            <button
              type="button"
              className="gk-signout-btn"
              onClick={onSignOut}
            >
              Sign Out
            </button>
          </div>
        ) : null}
      </div>
    </header>
  )
}
