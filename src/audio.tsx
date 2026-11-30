import { createContext, useContext, useEffect, useState } from 'react'

export const AudioRate = createContext(0.85)

function japaneseVoice() {
  return window.speechSynthesis?.getVoices()
    .find((voice) => voice.localService && /^ja(?:[-_]|$)/i.test(voice.lang))
}

export function Pronounce({ text }: { text: string }) {
  const rate = useContext(AudioRate)
  const [voice, setVoice] = useState(japaneseVoice)

  useEffect(() => {
    const update = () => setVoice(japaneseVoice())
    window.speechSynthesis?.addEventListener('voiceschanged', update)
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', update)
  }, [])

  return <button type="button" disabled={!voice} onClick={() => {
    if (!voice) return
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'ja-JP'
    utterance.voice = voice
    utterance.rate = rate
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
  }}>{voice ? 'Listen' : 'Japanese voice unavailable'}</button>
}
