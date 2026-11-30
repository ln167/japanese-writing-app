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
  const isRecall = mode === 'recall'

  function moveWord(offset: number) {
    setIndex((current) => (current + offset + prompts.length) % prompts.length)
  }

  return <section className="panel stack">
    <div className="controls between">
      <h2>{prompt.meaning}</h2>
      <span className="muted">Word {index + 1} of {prompts.length}</span>
    </div>
    <label className="field">Word
      <select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
        {prompts.map(({ word, romaji, meaning }, position) => (
          <option key={word} value={position}>
            {isRecall ? romaji : word + ' · ' + romaji} · {meaning}
          </option>
        ))}
      </select>
    </label>
    <div className="controls">
      <button type="button" onClick={() => moveWord(-1)}>Previous word</button>
      <button type="button" onClick={() => moveWord(1)}>Next word</button>
      <Pronounce text={prompt.word} />
    </div>
    <p><strong>{prompt.romaji}</strong>{!isRecall && <> · <span lang="ja">{prompt.word}</span></>}</p>
    {!isRecall && prompt.note && <p className="muted">{prompt.note}</p>}
    <WordPads key={prompt.word + mode} word={prompt.word} mode={mode} />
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
