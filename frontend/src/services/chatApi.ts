import { apiFetch } from './apiClient'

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

export async function sendChatMessage(
  userMessage: string,
  history: ChatTurn[] = [],
): Promise<ChatReply> {
  const messages: ChatTurn[] = [
    ...history,
    { role: 'user', content: userMessage },
  ]

  try {
    const response = await apiFetch('/api/chat', {
      method: 'POST',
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
    const reason =
      error instanceof Error ? error.message : 'Backend unreachable'
    return {
      text: `Could not reach Guru AI (${reason}). Check that the backend is running.`,
      source: 'mock',
      note: reason,
    }
  }
}
