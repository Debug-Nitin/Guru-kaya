import { useCallback, useEffect, useRef, useState } from 'react'

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike
  length: number
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null
}

function getSpeechSynthesis(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null
  }
  return window.speechSynthesis
}

export function useVoiceChat(onFinalTranscript: (text: string) => void) {
  const [sttSupported] = useState(() => Boolean(getSpeechRecognitionCtor()))
  const [ttsSupported] = useState(() => Boolean(getSpeechSynthesis()))
  const [isListening, setIsListening] = useState(false)
  const [isSpeakingId, setIsSpeakingId] = useState<string | null>(null)
  const [autoSpeak, setAutoSpeak] = useState(false)
  const [voiceError, setVoiceError] = useState('')

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const onTranscriptRef = useRef(onFinalTranscript)

  useEffect(() => {
    onTranscriptRef.current = onFinalTranscript
  }, [onFinalTranscript])

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current
    if (rec) {
      rec.stop()
      recognitionRef.current = null
    }
    setIsListening(false)
  }, [])

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      setVoiceError('Voice input is not supported in this browser.')
      return
    }

    setVoiceError('')
    getSpeechSynthesis()?.cancel()
    setIsSpeakingId(null)

    try {
      const recognition = new Ctor()
      recognition.lang = 'en-US'
      recognition.interimResults = false
      recognition.continuous = false

      recognition.onresult = (event) => {
        const parts: string[] = []
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i]
          if (item && item.length > 0 && item[0]?.transcript) {
            parts.push(item[0].transcript.trim())
          }
        }
        const transcript = parts.join(' ').trim()
        if (transcript) {
          onTranscriptRef.current(transcript)
        }
      }

      recognition.onerror = (event) => {
        if (event.error !== 'aborted' && event.error !== 'no-speech') {
          setVoiceError(`Mic error: ${event.error}`)
        }
        setIsListening(false)
        recognitionRef.current = null
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
      }

      recognitionRef.current = recognition
      setIsListening(true)
      recognition.start()
    } catch {
      setVoiceError('Could not start microphone. Check browser permissions.')
      setIsListening(false)
      recognitionRef.current = null
    }
  }, [])

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }, [isListening, startListening, stopListening])

  const stopSpeaking = useCallback(() => {
    getSpeechSynthesis()?.cancel()
    setIsSpeakingId(null)
  }, [])

  const speakMessage = useCallback((id: string, text: string) => {
    const synth = getSpeechSynthesis()
    if (!synth) return

    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1
    utterance.pitch = 1
    utterance.onend = () => setIsSpeakingId(null)
    utterance.onerror = () => setIsSpeakingId(null)
    setIsSpeakingId(id)
    synth.speak(utterance)
  }, [])

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
      getSpeechSynthesis()?.cancel()
    }
  }, [])

  return {
    sttSupported,
    ttsSupported,
    isListening,
    isSpeakingId,
    autoSpeak,
    setAutoSpeak,
    voiceError,
    clearVoiceError: () => setVoiceError(''),
    toggleListening,
    stopListening,
    speakMessage,
    stopSpeaking,
  }
}
