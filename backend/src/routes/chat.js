import { Router } from 'express'

const router = Router()

const SARVAM_ENDPOINT = 'https://api.sarvam.ai/v1/chat/completions'
const SARVAM_MODEL = 'sarvam-105b'
const SARVAM_MAX_TOKENS = 2048
const MAX_HISTORY_MESSAGES = 30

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

// ── POST /api/chat ─────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  const apiKey = getSarvamApiKey()
  if (!apiKey) {
    res.status(503).json({ error: 'SARVAM_API_KEY is not configured on the backend.' })
    return
  }

  const messages = sanitizeMessages(req.body?.messages)
  if (!messages) {
    res.status(400).json({ error: 'Request body must include a non-empty messages array.' })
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
      res.status(502).json({ error: 'Sarvam API returned an empty message.' })
      return
    }

    res.json({ reply, source: 'sarvam' })
  } catch (error) {
    console.error('Sarvam chat error:', error?.message ?? error)
    res.status(502).json({ error: 'Failed to reach Sarvam AI.' })
  }
})

export default router
