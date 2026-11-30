import { useState, type ReactNode } from 'react'
import { Pronounce } from './audio'
import DrawingPad, { type WritingMode } from './DrawingPad'
import { characters } from './kana'
import wordBank from './wordPractice.json'

type WordPrompt = {
  word: string
  romaji: string
  meaning: string
  note?: string
}

const kanaBySymbol = new Map(characters.map((kana) => [kana.character, kana]))
export const wordPracticePrompts: Record<keyof typeof wordBank, WordPrompt[]> = wordBank

export function WordPractice({ prompt, mode, navigation }: {
  prompt: WordPrompt
  mode: WritingMode
  navigation: ReactNode
}) {
  const isRecall = mode === 'recall'

  return <section className="panel stack word-practice">
    <div className="word-details stack">
      {navigation}
      <div className="word-prompt controls between">
        <div>
          <h1>{prompt.meaning}</h1>
          <p>{!isRecall && <><strong lang="ja">{prompt.word}</strong> · </>}{prompt.romaji}</p>
        </div>
        <Pronounce text={prompt.word} />
      </div>
      {!isRecall && prompt.note && <p className="muted">{prompt.note}</p>}
    </div>
    <div className="stack">
      <WordPads key={prompt.word + mode} word={prompt.word} mode={mode} />
    </div>
  </section>
}

function WordPads({ word, mode }: { word: string; mode: WritingMode }) {
  const [completed, setCompleted] = useState<Record<number, boolean>>({})
  const kana = Array.from(word, (symbol) => kanaBySymbol.get(symbol)!)
  const complete = kana.every((_, index) => completed[index])

  return <>
    <div className="word-pads" role="group" aria-label="Draw one kana in each box" data-length={kana.length}>
      {kana.map((character, index) => <fieldset className="word-pad" key={index}>
        <legend aria-label={`Box ${index + 1} of ${kana.length}`}>{index + 1}</legend>
        <DrawingPad character={character} mode={mode} onCompletionChange={(finished) => {
          setCompleted((current) => ({ ...current, [index]: finished }))
        }} />
      </fieldset>)}
    </div>
    <p aria-live="polite">{complete ? 'Word complete.' : ''}</p>
  </>
}
