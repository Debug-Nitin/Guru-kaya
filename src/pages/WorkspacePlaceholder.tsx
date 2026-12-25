import { useState, type FormEvent } from 'react'
import sendIcon from '../assets/icons/send.svg'
import { Header } from '../components/Header'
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
}

export function WorkspacePlaceholder({
  user,
  onSignOut,
}: WorkspacePlaceholderProps) {
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return

    const timestamp = Date.now()
    const userMessage: ChatMessage = {
      id: `u-${timestamp}`,
      role: 'user',
      text: trimmed,
    }
    const assistantMessage: ChatMessage = {
      id: `a-${timestamp}`,
      role: 'assistant',
      text: `Placeholder response for: "${trimmed}" (client-side mock — backend chat API will be connected later).`,
    }

    setMessages((prev) => [...prev, userMessage, assistantMessage])
    setQuery('')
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
                <span className="gk-chat-role">
                  {message.role === 'user' ? 'You' : 'Guru Kaya'}
                </span>
                <p className="gk-chat-text">{message.text}</p>
              </div>
            ))
          )}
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
          />
          <button
            type="submit"
            className="gk-chat-send-btn"
            aria-label="Send message"
            disabled={!query.trim()}
          >
            <img src={sendIcon} alt="" width={18} height={18} />
          </button>
        </form>
      </main>
    </div>
  )
}
