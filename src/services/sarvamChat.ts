/**
 * Temporary client-side Sarvam AI chat client for local API testing.
 * WARNING: Never deploy with VITE_SARVAM_API_KEY exposed in client bundles.
 * Move this call behind a backend API route before shipping.
 */

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatReply {
  text: string
  source: 'sarvam' | 'mock'
  note?: string
}

interface SarvamChoice {
  message?: {
    content?: string | null
  }
}

interface SarvamCompletionResponse {
  choices?: SarvamChoice[]
}

const SARVAM_MODEL = 'sarvam-105b'
const SARVAM_MAX_TOKENS = 2048

function getEndpoint(): string {
  // Use Vite's dev proxy during `npm run dev` to avoid browser CORS errors
  return import.meta.env.DEV
    ? '/api/sarvam/v1/chat/completions'
    : 'https://api.sarvam.ai/v1/chat/completions'
}

function getApiKey(): string {
  const raw = import.meta.env.VITE_SARVAM_API_KEY
  if (typeof raw !== 'string') return ''
  return raw.trim().replace(/^["']|["']$/g, '')
}

function buildMockReply(userMessage: string, note: string): ChatReply {
  return {
    text: `Placeholder response for: "${userMessage}" (client-side mock fallback).`,
    source: 'mock',
    note,
  }
}

export async function sendSarvamChat(
  userMessage: string,
  history: ChatTurn[] = [],
): Promise<ChatReply> {
  const apiKey = getApiKey()
  if (!apiKey) {
    return buildMockReply(
      userMessage,
      'VITE_SARVAM_API_KEY is not set in .env — using mock response.',
    )
  }

  const messages: ChatTurn[] = [
    ...history,
    { role: 'user', content: userMessage },
  ]

  try {
    const response = await fetch(getEndpoint(), {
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

    if (!response.ok) {
      return buildMockReply(
        userMessage,
        `Sarvam API returned HTTP ${response.status} — showing mock response.`,
      )
    }

    const data = (await response.json()) as SarvamCompletionResponse
    const content = data.choices?.[0]?.message?.content?.trim()

    if (!content) {
      return buildMockReply(
        userMessage,
        'Sarvam API returned an empty message — showing mock response.',
      )
    }

    return {
      text: content,
      source: 'sarvam',
    }
  } catch (error) {
    const reason =
      error instanceof Error && error.message
        ? error.message
        : 'Network or CORS error'
    return buildMockReply(
      userMessage,
      `Could not reach Sarvam API (${reason}) — showing mock response.`,
    )
  }
}
