import { useEffect, useState } from 'react'
import { KanaExercise } from './Learn'
import { characters } from './kana'
import { vocabulary } from './Stories'
import type { Card } from './srs'

export function Review({ cards, onGrade }: { cards: Record<string, Card>; onGrade: (card: Card, correct: boolean) => void }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  const queue = Object.values(cards).filter((card) => {
    const known = card.type === 'meaning' || card.type === 'recall'
      ? Object.hasOwn(vocabulary, card.itemId)
      : characters.some((character) => character.id === card.itemId)
    return known && card.dueAt <= now
  }).sort((first, second) => first.dueAt - second.dueAt)
  const card = queue[0]

  return <div className="stack">
    <header className="section-heading">
      <p className="eyebrow">Spaced repetition</p>
      <h1>Daily review</h1>
      <p>{queue.length} {queue.length === 1 ? 'card' : 'cards'} due</p>
    </header>
    {card ? <ReviewCard key={card.id} card={card} onGrade={(correct) => onGrade(card, correct)} />
      : <section className="panel stack"><h2>{Object.keys(cards).length ? 'You’re caught up' : 'Your queue is empty'}</h2>
        <p>Complete a kana exercise in Learn or add a word from Stories to practice here.</p></section>}
  </div>
}

function ReviewCard({ card, onGrade }: { card: Card; onGrade: (correct: boolean) => void }) {
  const [revealed, setRevealed] = useState(false)
  const character = characters.find((item) => item.id === card.itemId)
  const word = vocabulary[card.itemId]
  const prompts = {
    writing: { question: '', front: '', back: '', frontJapanese: false },
    read: { question: 'Which ' + character?.script + ' character makes this sound?', front: character?.reading, back: character?.character, frontJapanese: false },
    recognize: { question: 'How do you read this kana?', front: character?.character, back: character?.reading, frontJapanese: true },
    meaning: { question: 'What does this word mean?', front: word?.word, back: word?.meaning, frontJapanese: true },
    recall: { question: 'How do you say this in Japanese?', front: word?.meaning, back: word && word.word + ' · ' + word.reading, frontJapanese: false },
  }
  const { question, front, back, frontJapanese } = prompts[card.type]
  if (card.type === 'writing' && character) {
    return <div className="stack">
      <KanaExercise character={character} mode="recall" onComplete={(assisted) => onGrade(!assisted)} />
      <button onClick={() => onGrade(false)}>I couldn’t write it</button>
    </div>
  }

  return <section className="panel stack review-card">
    <h2>{question}</h2>
    <p className="review-prompt" lang={frontJapanese ? 'ja' : undefined}>{front}</p>
    {revealed ? <>
      <p className="review-answer" lang={frontJapanese ? undefined : 'ja'}>{back}</p>
      <div className="controls">
        <button onClick={() => onGrade(false)}>Again</button>
        <button className="primary" onClick={() => onGrade(true)}>Got it</button>
      </div>
    </> : <button className="primary" onClick={() => setRevealed(true)}>Show answer</button>}
  </section>
}
