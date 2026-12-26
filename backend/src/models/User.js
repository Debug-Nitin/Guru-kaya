import { randomBytes, scryptSync } from 'crypto'
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    fitnessGoal: {
      type: String,
      default: '',
    },
    experienceLevel: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  },
)

// ── Static helpers ────────────────────────────────────────────────────────────

/**
 * Hash a plain-text password using scrypt + a fresh random salt.
 * Returns the stored string in the format `salt:hash` (both hex-encoded).
 */
userSchema.statics.hashPassword = function (password) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

/**
 * Verify a plain-text password against a stored `salt:hash` string.
 */
userSchema.statics.verifyPassword = function (password, stored) {
  const [salt, expected] = stored.split(':')
  if (!salt || !expected) return false
  const actual = scryptSync(password, salt, 64).toString('hex')
  // Constant-time comparison via XOR-based diff (avoid timing attacks)
  const a = Buffer.from(actual, 'hex')
  const b = Buffer.from(expected, 'hex')
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

// Return public-safe user object (no passwordHash)
userSchema.methods.toPublicJSON = function () {
  return {
    id: this._id.toString(),
    email: this.email,
    fitnessGoal: this.fitnessGoal,
    experienceLevel: this.experienceLevel,
    createdAt: this.createdAt.toISOString(),
  }
}

export const User = mongoose.model('User', userSchema)
