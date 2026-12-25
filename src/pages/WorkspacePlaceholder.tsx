import { useEffect, useRef, useState, type FormEvent } from 'react'
import sendIcon from '../assets/icons/send.svg'
import { Header } from '../components/Header'
import { sendSarvamChat, type ChatTurn } from '../services/sarvamChat'
import type { UserProfile } from '../types/auth'
import './WorkspacePlaceholder.css'

interface WorkspacePlaceholderProps {
  user: UserProfile
  onSignOut: () => void
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  source?: 'sarvam' | 'mock'
  note?: string
}

export function WorkspacePlaceholder({
  user,
  onSignOut,
}: WorkspacePlaceholderProps) {
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isLoading])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed || isLoading) return

    const history: ChatTurn[] = messages.map((msg) => ({
      role: msg.role,
      content: msg.text,
    }))

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    }

    setMessages((prev) => [...prev, userMessage])
    setQuery('')
    setIsLoading(true)

    const reply = await sendSarvamChat(trimmed, history)

    const assistantMessage: ChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: reply.text,
      source: reply.source,
      note: reply.note,
    }

    setMessages((prev) => [...prev, assistantMessage])
    setIsLoading(false)
  }

  return (
    <div id="top" className="gk-workspace">
      <Header userEmail={user.email} onSignOut={onSignOut} />

      <main className="gk-workspace-main">
        <div
          className="gk-response-holder"
          role="log"
          aria-live="polite"
          aria-label="Chat responses"
        >
          {messages.length === 0 ? (
            <p className="gk-response-empty">
              Responses will appear here. Type a message below to test.
            </p>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`gk-chat-msg gk-chat-${message.role}`}
              >
                <div className="gk-chat-meta">
                  <span className="gk-chat-role">
                    {message.role === 'user' ? 'You' : 'Guru Kaya'}
                  </span>
                  {message.source ? (
                    <span
                      className={`gk-chat-badge gk-badge-${message.source}`}
                    >
                      {message.source === 'sarvam'
                        ? 'Sarvam AI'
                        : 'Mock fallback'}
                    </span>
                  ) : null}
                </div>
                <p className="gk-chat-text">{message.text}</p>
                {message.note ? (
                  <p className="gk-chat-note">{message.note}</p>
                ) : null}
              </div>
            ))
          )}

          {isLoading ? (
            <div className="gk-chat-msg gk-chat-assistant gk-chat-loading">
              <span className="gk-chat-role">Guru Kaya</span>
              <p className="gk-chat-text">Thinking...</p>
            </div>
          ) : null}

          <div ref={bottomRef} />
        </div>

        <form className="gk-chat-form" onSubmit={handleSubmit}>
          <label htmlFor="workspace-search" className="sr-only">
            Ask or search
          </label>
          <input
            id="workspace-search"
            type="text"
            className="gk-chat-input"
            placeholder="Type a message..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            disabled={isLoading}
          />
          <button
            type="submit"
            className="gk-chat-send-btn"
            aria-label="Send message"
            disabled={!query.trim() || isLoading}
          >
            <img src={sendIcon} alt="" width={18} height={18} />
          </button>
        </form>
      </main>
    </div>
  )
}
