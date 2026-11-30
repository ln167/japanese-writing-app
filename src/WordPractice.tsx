import { useState } from 'react'
import { Pronounce } from './audio'
import DrawingPad, { type WritingMode } from './DrawingPad'
import { characters, type Character } from './kana'
import wordBank from './wordPractice.json'

type WordPrompt = {
  word: string
  romaji: string
  meaning: string
  note?: string
}

const kanaBySymbol = new Map(characters.map((kana) => [kana.character, kana]))

export function WordPractice({ script, mode }: { script: Character['script']; mode: WritingMode }) {
  const [index, setIndex] = useState(0)
  const prompts: WordPrompt[] = wordBank[script]
  const prompt = prompts[index]

  return <section className="panel stack">
    <div className="controls between">
      <h2>{prompt.meaning}</h2>
      <span className="muted">Word {index + 1} of {prompts.length}</span>
    </div>
    <p><strong>{prompt.romaji}</strong>{mode !== 'recall' && <> · <span lang="ja">{prompt.word}</span></>}</p>
    {mode !== 'recall' && prompt.note && <p className="muted">{prompt.note}</p>}
    <div className="controls"><Pronounce text={prompt.word} /></div>
    <WordPads key={prompt.word + mode} word={prompt.word} mode={mode} />
    <div className="controls between">
      <button type="button" onClick={() => setIndex(index - 1)} disabled={index === 0}>Previous word</button>
      <button type="button" onClick={() => setIndex((index + 1) % prompts.length)}>
        {index === prompts.length - 1 ? 'First word' : 'Next word'}
      </button>
    </div>
  </section>
}

function WordPads({ word, mode }: { word: string; mode: WritingMode }) {
  const [completed, setCompleted] = useState<Record<number, boolean>>({})
  const kana = Array.from(word, (symbol) => kanaBySymbol.get(symbol)!)
  const complete = kana.every((_, index) => completed[index])

  return <>
    <p className="muted">Draw one kana in each numbered box.</p>
    <div className="word-pads" data-length={kana.length}>
      {kana.map((character, index) => <fieldset className="word-pad" key={index}>
        <legend>Box {index + 1} of {kana.length}</legend>
        <DrawingPad character={character} mode={mode} onCompletionChange={(finished) => {
          setCompleted((current) => ({ ...current, [index]: finished }))
        }} />
      </fieldset>)}
    </div>
    <p aria-live="polite">{complete ? 'Word complete.' : ''}</p>
  </>
}
