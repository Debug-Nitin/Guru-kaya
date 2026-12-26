import 'dotenv/config'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import { connectDB } from './db/connect.js'
import authRouter from './routes/auth.js'
import chatRouter from './routes/chat.js'
import exercisesRouter from './routes/exercises.js'

const app = express()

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

  const sarvamKey = (process.env.SARVAM_API_KEY ?? '').trim().replace(/^["']|["']$/g, '')

  res.json({
    status: 'ok',
    service: 'guru-kaya-backend',
    sarvamConfigured: Boolean(sarvamKey),
    workoutxConfigured: Boolean(process.env.WORKOUTX_KEY?.trim()),
    mongoConfigured,
  })
})

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter)
app.use('/api/chat', chatRouter)
app.use('/api/exercises', exercisesRouter)

// ── Local dev server ──────────────────────────────────────────────────────────
if (!process.env.VERCEL) {
  const PORT = Number(process.env.PORT) || 3001
  app.listen(PORT, () => {
    console.log(`Guru Kaya backend running on http://localhost:${PORT}`)
  })
}

export default app
