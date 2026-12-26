import 'dotenv/config'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import { connectDB } from './db/connect.js'
import authRouter from './routes/auth.js'
import exercisesRouter from './routes/exercises.js'

const app = express()

const SARVAM_ENDPOINT = 'https://api.sarvam.ai/v1/chat/completions'
const SARVAM_MODEL = 'sarvam-105b'
const SARVAM_MAX_TOKENS = 2048
const MAX_HISTORY_MESSAGES = 30

function getAllowedOrigins() {
  const configured = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  if (!process.env.VERCEL) {
    configured.push('http://localhost:5173', 'http://127.0.0.1:5173')
  }

  return new Set(configured)
}

const allowedOrigins = getAllowedOrigins()

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
        callback(null, true)
        return
      }
      callback(new Error(`Origin not allowed by CORS: ${origin}`))
    },
    credentials: true,
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  let mongoConfigured = false
  try {
    if (process.env.MONGODB_URI) {
      await connectDB()
      mongoConfigured = true
    }
  } catch {
    mongoConfigured = false
  }

  res.json({
    status: 'ok',
    service: 'guru-kaya-backend',
    sarvamConfigured: Boolean(getSarvamApiKey()),
    workoutxConfigured: Boolean(process.env.WORKOUTX_KEY?.trim()),
    mongoConfigured,
  })
})

// ── Auth routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter)

// ── Exercise routes ───────────────────────────────────────────────────────────
app.use('/api/exercises', exercisesRouter)

// ── Chat route ────────────────────────────────────────────────────────────────
function getSarvamApiKey() {
  const raw = process.env.SARVAM_API_KEY
  if (typeof raw !== 'string') return ''
  return raw.trim().replace(/^["']|["']$/g, '')
}

function sanitizeMessages(input) {
  if (!Array.isArray(input)) return null

  const cleaned = input
    .filter(
      (item) =>
        item &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        item.content.trim().length > 0,
    )
    .map((item) => ({
      role: item.role,
      content: item.content.trim(),
    }))
    .slice(-MAX_HISTORY_MESSAGES)

  return cleaned.length > 0 ? cleaned : null
}

app.post('/api/chat', async (req, res) => {
  const apiKey = getSarvamApiKey()
  if (!apiKey) {
    res.status(503).json({
      error: 'SARVAM_API_KEY is not configured on the backend.',
    })
    return
  }

  const messages = sanitizeMessages(req.body?.messages)
  if (!messages) {
    res.status(400).json({
      error: 'Request body must include a non-empty messages array.',
    })
    return
  }

  try {
    const upstream = await fetch(SARVAM_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: SARVAM_MODEL,
        messages,
        max_tokens: SARVAM_MAX_TOKENS,
      }),
    })

    if (!upstream.ok) {
      const errorText = await upstream.text().catch(() => '')
      console.error(`Sarvam API error (${upstream.status}):`, errorText.slice(0, 300))
      res.status(upstream.status).json({
        error: `Sarvam API returned HTTP ${upstream.status}.`,
      })
      return
    }

    const data = await upstream.json()
    const reply = data?.choices?.[0]?.message?.content?.trim()

    if (!reply) {
      res.status(502).json({
        error: 'Sarvam API returned an empty message.',
      })
      return
    }

    res.json({ reply, source: 'sarvam' })
  } catch (error) {
    console.error('Failed to call Sarvam API:', error)
    res.status(502).json({
      error: 'Failed to reach Sarvam AI upstream service.',
    })
  }
})

// ── Local dev server ──────────────────────────────────────────────────────────
if (!process.env.VERCEL) {
  const PORT = Number(process.env.PORT) || 3001
  app.listen(PORT, () => {
    console.log(`Guru Kaya backend running on http://localhost:${PORT}`)
  })
}

export default app
