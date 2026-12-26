import { verifyAccessToken } from '../utils/tokens.js'

/**
 * Express middleware that checks the Authorization: Bearer <accessToken> header.
 * Attaches the decoded payload to req.auth = { userId }.
 */
export function requireAuth(req, res, next) {
  const header = req.headers['authorization'] || ''
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or malformed Authorization header.' })
    return
  }

  const token = header.slice(7).trim()
  if (!token) {
    res.status(401).json({ error: 'Missing access token.' })
    return
  }

  try {
    const payload = verifyAccessToken(token)
    req.auth = { userId: payload.sub }
    next()
  } catch {
    res.status(401).json({ error: 'Access token is invalid or expired.' })
  }
}
