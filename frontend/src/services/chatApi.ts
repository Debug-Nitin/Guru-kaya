import { getAccessToken } from './apiClient'

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatReply {
  text: string
  source: 'sarvam' | 'mock'
  note?: string
}

interface BackendChatResponse {
  reply?: string
  source?: 'sarvam'
  error?: string
}

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

export async function sendChatMessage(
  userMessage: string,
  history: ChatTurn[] = [],
): Promise<ChatReply> {
  const messages: ChatTurn[] = [
    ...history,
    { role: 'user', content: userMessage },
  ]

  // Attach the access token if one is in memory (real auth sessions).
  // The /api/chat route doesn't require auth, so this is optional — it just
  // allows the backend to log which user sent the request if needed.
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  const token = getAccessToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({ messages }),
    })

    const data = (await response.json().catch(() => ({}))) as BackendChatResponse

    if (!response.ok) {
      const reason = data.error ?? `HTTP ${response.status}`
      return {
        text: `Could not reach Guru AI (${reason}). Please try again.`,
        source: 'mock',
        note: reason,
      }
    }

    const reply = data.reply?.trim()
    if (!reply) {
      return {
        text: 'Guru AI returned an empty reply. Please try again.',
        source: 'mock',
        note: 'Empty reply from backend.',
      }
    }

    return { text: reply, source: 'sarvam' }
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Backend unreachable'
    return {
      text: `Could not reach Guru AI (${reason}). Make sure the backend is running.`,
      source: 'mock',
      note: reason,
    }
  }
}
