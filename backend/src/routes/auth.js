import { Router } from 'express'
import { connectDB } from '../db/connect.js'
import { User } from '../models/User.js'
import { RefreshToken } from '../models/RefreshToken.js'
import { requireAuth } from '../middleware/requireAuth.js'
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  setRefreshCookie,
  clearRefreshCookie,
  COOKIE_NAME,
} from '../utils/tokens.js'

const router = Router()
const MAX_USERS = 10

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    await connectDB()

    const { email, password, fitnessGoal = '', experienceLevel = '' } = req.body ?? {}

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email is required.' })
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' })
    }

    // Hard cap: max 10 registrations
    const userCount = await User.countDocuments()
    if (userCount >= MAX_USERS) {
      return res.status(403).json({
        error: 'Registration is closed. The maximum number of users has been reached.',
        code: 'REGISTRATION_CLOSED',
      })
    }

    const existing = await User.findOne({ email: email.trim().toLowerCase() })
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' })
    }

    const passwordHash = User.hashPassword(password)
    const user = await User.create({
      email: email.trim().toLowerCase(),
      passwordHash,
      fitnessGoal,
      experienceLevel,
    })

    const accessToken = signAccessToken(user._id)
    const { raw, hash, expiresAt } = signRefreshToken(user._id)

    await RefreshToken.create({ userId: user._id, tokenHash: hash, expiresAt })
    setRefreshCookie(res, raw)

    return res.status(201).json({ accessToken, user: user.toPublicJSON() })
  } catch (err) {
    console.error('POST /api/auth/register error:', err)
    return res.status(500).json({ error: 'Internal server error.' })
  }
})

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    await connectDB()

    const { email, password } = req.body ?? {}

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
    if (!user || !User.verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    const accessToken = signAccessToken(user._id)
    const { raw, hash, expiresAt } = signRefreshToken(user._id)

    await RefreshToken.create({ userId: user._id, tokenHash: hash, expiresAt })
    setRefreshCookie(res, raw)

    return res.json({ accessToken, user: user.toPublicJSON() })
  } catch (err) {
    console.error('POST /api/auth/login error:', err)
    return res.status(500).json({ error: 'Internal server error.' })
  }
})

// ── POST /api/auth/refresh ────────────────────────────────────────────────────
router.post('/refresh', async (req, res) => {
  try {
    await connectDB()

    const rawToken = req.cookies?.[COOKIE_NAME]
    if (!rawToken) {
      return res.status(401).json({ error: 'No refresh token cookie.' })
    }

    // Verify JWT signature first
    let payload
    try {
      payload = verifyRefreshToken(rawToken)
    } catch {
      clearRefreshCookie(res)
      return res.status(401).json({ error: 'Refresh token is invalid or expired.' })
    }

    const incomingHash = hashToken(rawToken)
    const storedToken = await RefreshToken.findOne({ tokenHash: incomingHash })

    if (!storedToken || storedToken.revokedAt) {
      clearRefreshCookie(res)
      return res.status(401).json({ error: 'Refresh token has been revoked.' })
    }

    // Revoke the old token (rotation)
    storedToken.revokedAt = new Date()
    await storedToken.save()

    const user = await User.findById(payload.sub)
    if (!user) {
      clearRefreshCookie(res)
      return res.status(401).json({ error: 'User not found.' })
    }

    // Issue a fresh pair
    const accessToken = signAccessToken(user._id)
    const { raw, hash, expiresAt } = signRefreshToken(user._id)

    await RefreshToken.create({ userId: user._id, tokenHash: hash, expiresAt })
    setRefreshCookie(res, raw)

    return res.json({ accessToken, user: user.toPublicJSON() })
  } catch (err) {
    console.error('POST /api/auth/refresh error:', err)
    return res.status(500).json({ error: 'Internal server error.' })
  }
})

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
router.post('/logout', async (req, res) => {
  try {
    await connectDB()

    const rawToken = req.cookies?.[COOKIE_NAME]
    if (rawToken) {
      const incomingHash = hashToken(rawToken)
      await RefreshToken.updateOne(
        { tokenHash: incomingHash, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      )
    }

    clearRefreshCookie(res)
    return res.json({ ok: true })
  } catch (err) {
    console.error('POST /api/auth/logout error:', err)
    return res.status(500).json({ error: 'Internal server error.' })
  }
})

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
router.get('/me', requireAuth, async (req, res) => {
  try {
    await connectDB()

    const user = await User.findById(req.auth.userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found.' })
    }
    return res.json({ user: user.toPublicJSON() })
  } catch (err) {
    console.error('GET /api/auth/me error:', err)
    return res.status(500).json({ error: 'Internal server error.' })
  }
})

// ── GET /api/auth/status ──────────────────────────────────────────────────────
router.get('/status', async (req, res) => {
  try {
    await connectDB()

    const userCount = await User.countDocuments()
    return res.json({
      userCount,
      maxUsers: MAX_USERS,
      registrationOpen: userCount < MAX_USERS,
    })
  } catch (err) {
    console.error('GET /api/auth/status error:', err)
    return res.status(500).json({ error: 'Internal server error.' })
  }
})

export default router
