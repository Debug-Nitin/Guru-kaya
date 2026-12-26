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

function getChatEndpoint(): string {
  const baseUrl = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
  return `${baseUrl}/api/chat`
}

function buildMockReply(userMessage: string, note: string): ChatReply {
  return {
    text: `Placeholder response for: "${userMessage}" (client-side mock fallback).`,
    source: 'mock',
    note,
  }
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
    const response = await fetch(getChatEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages }),
    })

    const data = (await response.json().catch(() => ({}))) as BackendChatResponse

    if (!response.ok) {
      const reason = data.error || `HTTP ${response.status}`
      return buildMockReply(
        userMessage,
        `Backend chat error (${reason}) — showing mock response.`,
      )
    }

    const reply = data.reply?.trim()
    if (!reply) {
      return buildMockReply(
        userMessage,
        'Backend returned an empty reply — showing mock response.',
      )
    }

    return {
      text: reply,
      source: 'sarvam',
    }
  } catch (error) {
    const reason =
      error instanceof Error && error.message
        ? error.message
        : 'Backend unreachable'
    return buildMockReply(
      userMessage,
      `Could not reach backend API (${reason}) — showing mock response.`,
    )
  }
}
