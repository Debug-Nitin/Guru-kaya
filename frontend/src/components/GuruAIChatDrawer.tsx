import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react'
import guruAvatar from '../assets/guru-avatar.svg'
import closeIcon from '../assets/icons/close.svg'
import micIcon from '../assets/icons/mic.svg'
import micOffIcon from '../assets/icons/mic-off.svg'
import sendIcon from '../assets/icons/send.svg'
import speakerIcon from '../assets/icons/speaker.svg'
import speakerOffIcon from '../assets/icons/speaker-off.svg'
import { useVoiceChat } from '../hooks/useVoiceChat'
import { sendChatMessage, type ChatTurn } from '../services/chatApi'
import type { Exercise } from '../types/exercise'
import './GuruAIChatDrawer.css'

interface GuruAIChatDrawerProps {
  open: boolean
  onClose: () => void
  exerciseContext: Exercise | null
  onClearContext: () => void
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  source?: 'sarvam' | 'mock'
  note?: string
}

function buildContextPrefix(exercise: Exercise): string {
  return `[Exercise context: ${exercise.name} | Target: ${exercise.target} | Body part: ${exercise.bodyPart} | Difficulty: ${exercise.difficulty} | Equipment: ${exercise.equipment}. Keep the response concise, practical, and easy to follow.]\n\n`
}

interface DrawerBodyProps {
  onClose: () => void
  exerciseContext: Exercise | null
  onClearContext: () => void
  messages: ChatMessage[]
  isLoading: boolean
  query: string
  onQueryChange: (val: string) => void
  onSend: (rawText: string) => void
  voice: ReturnType<typeof useVoiceChat>
}

function DrawerBody({
  onClose,
  exerciseContext,
  onClearContext,
  messages,
  isLoading,
  query,
  onQueryChange,
  onSend,
  voice,
}: DrawerBodyProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isLoading])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!query.trim() || isLoading) return
    onSend(query)
  }

  const starterPrompts = exerciseContext
    ? [
        `Give me an easier modification for ${exerciseContext.name}.`,
        `Key form cues to avoid injury on ${exerciseContext.name}?`,
      ]
    : [
        'Suggest a 3-day warrior strength split.',
        'Too tough on squats—what should I try instead?',
      ]

  return (
    <div className="gk-guru-shell">
      <div className="gk-guru-header">
        <h2 className="gk-guru-title">Guru AI Chatbot</h2>
        <div className="gk-guru-header-actions">
          {voice.ttsSupported ? (
            <button
              type="button"
              className={`gk-icon-chip ${voice.autoSpeak ? 'is-active' : ''}`}
              onClick={() => {
                if (voice.autoSpeak) voice.stopSpeaking()
                voice.setAutoSpeak((prev) => !prev)
              }}
              aria-label={
                voice.autoSpeak ? 'Disable voice replies' : 'Enable voice replies'
              }
              aria-pressed={voice.autoSpeak}
              title={
                voice.autoSpeak ? 'Voice replies ON' : 'Voice replies OFF'
              }
            >
              <img
                src={voice.autoSpeak ? speakerIcon : speakerOffIcon}
                alt=""
                width={17}
                height={17}
              />
            </button>
          ) : null}
          <button
            type="button"
            className="gk-icon-chip"
            onClick={onClose}
            aria-label="Close Guru AI"
          >
            <img src={closeIcon} alt="" width={16} height={16} />
          </button>
        </div>
      </div>

      {exerciseContext ? (
        <div className="gk-guru-context">
          <span className="gk-guru-context-text">
            Discussing: <strong>{exerciseContext.name}</strong>
          </span>
          <button
            type="button"
            className="gk-guru-context-clear"
            onClick={onClearContext}
            aria-label="Clear exercise context"
          >
            <img src={closeIcon} alt="" width={12} height={12} />
          </button>
        </div>
      ) : null}

      <div className="gk-guru-messages" role="log" aria-live="polite">
        {messages.length === 0 ? (
          <div className="gk-guru-empty">
            <img
              src={guruAvatar}
              alt="Guru AI avatar"
              className="gk-guru-avatar"
              width={92}
              height={92}
            />
            <p className="gk-guru-empty-title">
              Need a modification?
              <br />
              Ask Guru AI
            </p>
            <div className="gk-guru-starters">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="gk-starter-btn"
                  onClick={() => onSend(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isSpeakingThis = voice.isSpeakingId === msg.id
            return (
              <div
                key={msg.id}
                className={`gk-guru-msg gk-guru-${msg.role}`}
              >
                <div className="gk-guru-msg-meta">
                  <span className="gk-guru-msg-role">
                    {msg.role === 'user' ? 'You' : 'Guru AI'}
                  </span>
                  <div className="gk-guru-msg-tools">
                    {msg.source ? (
                      <span
                        className={`gk-chat-badge gk-badge-${msg.source}`}
                      >
                        {msg.source === 'sarvam' ? 'Sarvam AI' : 'Mock'}
                      </span>
                    ) : null}
                    {msg.role === 'assistant' && voice.ttsSupported ? (
                      <button
                        type="button"
                        className="gk-speak-btn"
                        aria-label={
                          isSpeakingThis ? 'Stop reading' : 'Read reply aloud'
                        }
                        onClick={() =>
                          isSpeakingThis
                            ? voice.stopSpeaking()
                            : voice.speakMessage(msg.id, msg.text)
                        }
                      >
                        <img
                          src={isSpeakingThis ? speakerOffIcon : speakerIcon}
                          alt=""
                          width={14}
                          height={14}
                        />
                      </button>
                    ) : null}
                  </div>
                </div>
                <p className="gk-guru-msg-text">{msg.text}</p>
                {msg.note ? <p className="gk-guru-msg-note">{msg.note}</p> : null}
              </div>
            )
          })
        )}

        {isLoading ? (
          <div className="gk-guru-msg gk-guru-assistant is-loading">
            <span className="gk-guru-msg-role">Guru AI</span>
            <p className="gk-guru-msg-text">Thinking...</p>
          </div>
        ) : null}
        <div ref={bottomRef} />
      </div>

      {voice.voiceError ? (
        <div className="gk-voice-error" role="alert">
          <span>{voice.voiceError}</span>
          <button type="button" onClick={voice.clearVoiceError}>
            Dismiss
          </button>
        </div>
      ) : null}

      {voice.isListening ? (
        <div className="gk-listening-banner" aria-live="polite">
          <span className="gk-listening-dot" aria-hidden="true" />
          Listening... speak your question
        </div>
      ) : null}

      <form className="gk-guru-form" onSubmit={handleSubmit}>
        <button
          type="button"
          className={`gk-mic-btn ${voice.isListening ? 'is-listening' : ''}`}
          onClick={voice.toggleListening}
          disabled={!voice.sttSupported || isLoading}
          aria-label={
            voice.isListening ? 'Stop voice input' : 'Start voice input'
          }
          title={
            voice.sttSupported
              ? voice.isListening
                ? 'Listening — tap to stop'
                : 'Ask with voice'
              : 'Voice input unsupported in this browser'
          }
        >
          <img
            src={voice.isListening ? micOffIcon : micIcon}
            alt=""
            width={18}
            height={18}
          />
        </button>

        <label htmlFor="guru-ai-input" className="sr-only">
          Ask doubts or find similar exercises
        </label>
        <input
          id="guru-ai-input"
          type="text"
          className="gk-guru-input"
          placeholder={
            exerciseContext
              ? `Ask about ${exerciseContext.name}...`
              : 'Ask doubts or find exercises...'
          }
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          disabled={isLoading}
          autoComplete="off"
        />

        <button
          type="submit"
          className="gk-guru-send"
          aria-label="Send message"
          disabled={!query.trim() || isLoading}
        >
          <img src={sendIcon} alt="" width={17} height={17} />
        </button>
      </form>
    </div>
  )
}

export function GuruAIChatDrawer({
  open,
  onClose,
  exerciseContext,
  onClearContext,
}: GuruAIChatDrawerProps) {
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1280px)').matches
      : true,
  )
  const sendRef = useRef<(rawText: string) => void>(() => {})

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1280px)')
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const handleVoiceTranscript = useCallback((transcript: string) => {
    setQuery(transcript)
    sendRef.current(transcript)
  }, [])

  const voice = useVoiceChat(handleVoiceTranscript)

  const handleSend = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim()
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

      const promptToSend = exerciseContext
        ? `${buildContextPrefix(exerciseContext)}${trimmed}`
        : trimmed

      const reply = await sendChatMessage(promptToSend, history)
      const assistantId = `a-${Date.now()}`

      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        text: reply.text,
        source: reply.source,
        note: reply.note,
      }

      setMessages((prev) => [...prev, assistantMessage])
      setIsLoading(false)

      if (voice.autoSpeak && voice.ttsSupported) {
        voice.speakMessage(assistantId, reply.text)
      }
    },
    [exerciseContext, isLoading, messages, voice],
  )

  useEffect(() => {
    sendRef.current = (text) => {
      void handleSend(text)
    }
  }, [handleSend])

  const bodyProps: DrawerBodyProps = {
    onClose,
    exerciseContext,
    onClearContext,
    messages,
    isLoading,
    query,
    onQueryChange: setQuery,
    onSend: (text) => {
      void handleSend(text)
    },
    voice,
  }

  if (isDesktop) {
    return open ? (
      <aside className="gk-guru-desktop-rail" aria-label="Guru AI Chatbot">
        <DrawerBody {...bodyProps} />
      </aside>
    ) : null
  }

  return (
    <Dialog open={open} onClose={onClose} className="gk-guru-mobile-root">
      <DialogBackdrop className="gk-guru-mobile-backdrop" />
      <div className="gk-guru-mobile-wrap">
        <DialogPanel className="gk-guru-mobile-panel">
          <DrawerBody {...bodyProps} />
        </DialogPanel>
      </div>
    </Dialog>
  )
}
