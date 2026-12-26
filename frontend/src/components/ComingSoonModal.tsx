import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react'
import closeIcon from '../assets/icons/close.svg'
import googleIcon from '../assets/icons/google.svg'
import './ComingSoonModal.css'

interface ComingSoonModalProps {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  icon?: 'google' | 'none'
}

export function ComingSoonModal({
  open,
  onClose,
  title = 'Google OAuth Coming Soon',
  description = 'Google sign-in is not enabled yet. Please use email and password to sign up or log in for now.',
  icon = 'google',
}: ComingSoonModalProps) {
  return (
    <Dialog open={open} onClose={onClose} className="gk-modal-root">
      <DialogBackdrop className="gk-modal-backdrop" />
      <div className="gk-modal-positioner">
        <DialogPanel className="gk-modal-panel">
          <button
            type="button"
            className="gk-modal-close"
            onClick={onClose}
            aria-label="Close popup"
          >
            <img src={closeIcon} alt="" width={18} height={18} />
          </button>

          {icon === 'google' ? (
            <div className="gk-modal-icon-badge" aria-hidden="true">
              <img src={googleIcon} alt="" width={26} height={26} />
            </div>
          ) : null}

          <DialogTitle className="gk-modal-title">{title}</DialogTitle>
          <p className="gk-modal-description">{description}</p>

          <button type="button" className="gk-modal-cta" onClick={onClose}>
            Got it, Close
          </button>
        </DialogPanel>
      </div>
    </Dialog>
  )
}
