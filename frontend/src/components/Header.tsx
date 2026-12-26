import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react'
import closeIcon from '../assets/icons/close.svg'
import searchIcon from '../assets/icons/search.svg'
import userIcon from '../assets/icons/user.svg'
import parashuLogo from '../assets/parashu-logo.svg'
import './Header.css'

interface HeaderProps {
  userEmail?: string
  onSignOut?: () => void
  searchQuery?: string
  onSearchChange?: (value: string) => void
  showExploreNav?: boolean
  onComingSoonTab?: (tabName: string) => void
}

const UPCOMING_TABS = ['My Routine', 'Voice Track', 'Analysis'] as const

export function Header({
  userEmail,
  onSignOut,
  searchQuery,
  onSearchChange,
  showExploreNav = false,
  onComingSoonTab,
}: HeaderProps) {
  const showSearch = typeof searchQuery === 'string' && Boolean(onSearchChange)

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

        {showSearch ? (
          <div className="gk-header-search" role="search">
            <img
              src={searchIcon}
              alt=""
              className="gk-header-search-icon"
              width={17}
              height={17}
              aria-hidden="true"
            />
            <input
              type="search"
              className="gk-header-search-input"
              placeholder="Search exercises, muscles, equipment..."
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              aria-label="Search exercises"
            />
            {searchQuery ? (
              <button
                type="button"
                className="gk-header-search-clear"
                onClick={() => onSearchChange?.('')}
                aria-label="Clear search"
              >
                <img src={closeIcon} alt="" width={14} height={14} />
              </button>
            ) : null}
          </div>
        ) : null}

        {userEmail && onSignOut ? (
          <div className="gk-header-right">
            {showExploreNav ? (
              <nav className="gk-header-nav" aria-label="Primary navigation">
                <a
                  href="#explore"
                  className="gk-nav-link is-active"
                  aria-current="page"
                >
                  Explore
                </a>
                {UPCOMING_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className="gk-nav-link gk-nav-upcoming"
                    onClick={() => onComingSoonTab?.(tab)}
                    title={`${tab} — coming soon`}
                  >
                    {tab}
                  </button>
                ))}
              </nav>
            ) : null}

            <Menu as="div" className="gk-profile-menu">
              <MenuButton
                className="gk-profile-btn"
                aria-label="Open account menu"
              >
                <img src={userIcon} alt="" width={20} height={20} />
              </MenuButton>
              <MenuItems anchor="bottom end" className="gk-profile-dropdown">
                <div className="gk-profile-email" title={userEmail}>
                  {userEmail}
                </div>
                <MenuItem>
                  <button
                    type="button"
                    className="gk-profile-signout"
                    onClick={onSignOut}
                  >
                    Sign Out
                  </button>
                </MenuItem>
              </MenuItems>
            </Menu>
          </div>
        ) : null}
      </div>
    </header>
  )
}
