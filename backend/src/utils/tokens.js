import { createHash, randomBytes } from 'crypto'
import jwt from 'jsonwebtoken'

const ACCESS_TOKEN_TTL = '15m'
const REFRESH_TOKEN_TTL = '7d'
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000

const COOKIE_NAME = 'gk_refresh'

function getAccessSecret() {
  const secret = process.env.JWT_ACCESS_SECRET
  if (!secret) throw new Error('JWT_ACCESS_SECRET is not set.')
  return secret
}

function getRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET
  if (!secret) throw new Error('JWT_REFRESH_SECRET is not set.')
  return secret
}

export function signAccessToken(userId) {
  return jwt.sign({ sub: userId.toString() }, getAccessSecret(), {
    expiresIn: ACCESS_TOKEN_TTL,
  })
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getAccessSecret())
}

export function signRefreshToken(userId) {
  const raw = randomBytes(40).toString('hex')
  const signed = jwt.sign({ sub: userId.toString(), jti: raw }, getRefreshSecret(), {
    expiresIn: REFRESH_TOKEN_TTL,
  })
  return { raw: signed, hash: hashToken(signed), expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS) }
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, getRefreshSecret())
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)

export function setRefreshCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: REFRESH_TOKEN_TTL_MS,
    path: '/',
  })
}

export function clearRefreshCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  })
}

export { COOKIE_NAME }
