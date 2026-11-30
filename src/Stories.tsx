import { useState } from 'react'
import { Pronounce } from './audio'
import storyData from './stories.json'

type Word = {
  word: string
  reading: string
  meaning: string
  note?: string
}

export const vocabulary: Record<string, Word> = storyData.vocabulary

const { chapters } = storyData

type StoriesProps = {
  completedChapters: string[]
  onComplete: (id: string) => void
  onAddVocabulary: (id: string) => void
  showRomaji: boolean
  showFurigana: boolean
}

type Chapter = (typeof chapters)[number]

type ChapterProps = Omit<StoriesProps, 'completedChapters'> & {
  chapter: Chapter
  completed: boolean
}

type WordSelection = {
  id: string
  sentence: number | null
}

export default function Stories(props: StoriesProps) {
  const [chapterId, setChapterId] = useState(
    () => chapters.find(({ id }) => !props.completedChapters.includes(id))?.id ?? chapters[0].id,
  )
  const chapter = chapters.find(({ id }) => id === chapterId) ?? chapters[0]

  return (
    <div className="stack">
      <header>
        <p className="eyebrow">Beginner story</p>
        <h1>The Blue Key</h1>
      </header>
      <nav aria-label="Story chapters" className="controls">
        {chapters.map(({ id, title }, index) => (
          <button type="button" key={id} aria-pressed={id === chapter.id} onClick={() => setChapterId(id)}>
            {index + 1}. {title}
          </button>
        ))}
      </nav>
      <StoryChapter key={chapter.id} {...props} chapter={chapter} completed={props.completedChapters.includes(chapter.id)} />
    </div>
  )
}

function StoryChapter({ chapter, completed, onComplete, onAddVocabulary, showRomaji, showFurigana }: ChapterProps) {
  const [showEnglish, setShowEnglish] = useState(false)
  const [selection, setSelection] = useState<WordSelection | null>(null)
  const [addedWords, setAddedWords] = useState<string[]>([])
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const allCorrect = chapter.questions.every(({ correct }, index) => answers[index] === correct)

  function selectWord(id: string, sentence: number | null) {
    setSelection(previous => previous?.id === id && previous.sentence === sentence ? null : { id, sentence })
  }

  function definitionFor(sentence: number | null) {
    if (!selection || selection.sentence !== sentence) return null
    const entry = vocabulary[selection.id]
    if (!entry) return null

    return (
      <WordDefinition
        entry={entry}
        added={addedWords.includes(selection.id)}
        onAdd={() => {
          onAddVocabulary(selection.id)
          setAddedWords(previous => [...previous, selection.id])
        }}
      />
    )
  }

  return (
    <>
      <header>
        <h2>{chapter.title}</h2>
        <p>{chapter.opening}</p>
      </header>
      <section className="panel stack">
        <h3>Words to know</h3>
        <div className="controls">
          {chapter.vocabulary.map(id => (
            <button
              type="button"
              key={id}
              lang="ja"
              aria-pressed={selection?.id === id && selection.sentence === null}
              onClick={() => selectWord(id, null)}
            >
              {vocabulary[id]?.word}
            </button>
          ))}
        </div>
        {definitionFor(null)}
      </section>
      <section className="panel stack">
        <div className="controls">
          <h3>Read and listen</h3>
          <button type="button" aria-pressed={showEnglish} onClick={() => setShowEnglish(previous => !previous)}>
            {showEnglish ? 'Hide English' : 'Show English'}
          </button>
        </div>
        {chapter.sentences.map(({ tokens, romaji, en }, index) => (
          <div className="stack" key={romaji}>
            <div className="story-line">
              <p className="japanese" lang="ja">{tokens.map((id, position) => {
                const entry = vocabulary[id]
                if (!entry) return id
                const needsRuby = showFurigana && /\p{Script=Han}/u.test(entry.word)
                return (
                  <button
                    type="button"
                    className="story-token"
                    key={position}
                    aria-pressed={selection?.id === id && selection.sentence === index}
                    onClick={() => selectWord(id, index)}
                  >
                    {needsRuby ? <ruby>{entry.word}<rt>{entry.reading}</rt></ruby> : entry.word}
                  </button>
                )
              })}</p>
              <Pronounce text={tokens.map(id => vocabulary[id]?.word ?? id).join('')} />
            </div>
            {showRomaji && <p className="muted">{romaji}</p>}
            {showEnglish && <p>{en}</p>}
            {definitionFor(index)}
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h3>Grammar in this chapter</h3>
        {chapter.grammar.map(({ title, example, explanation }) => (
          <div key={title}>
            <h4>{title}</h4>
            <p lang="ja" className="japanese">{example}</p>
            <p>{explanation}</p>
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h3>Check your understanding</h3>
        {chapter.questions.map(({ prompt, choices, correct }, index) => (
          <fieldset key={prompt}>
            <legend>{prompt}</legend>
            <div className="controls">
              {choices.map((choice, choiceIndex) => (
                <button
                  type="button"
                  className="choice"
                  key={choice}
                  aria-pressed={answers[index] === choiceIndex}
                  onClick={() => setAnswers(previous => ({ ...previous, [index]: choiceIndex }))}
                >
                  {choice}
                </button>
              ))}
            </div>
            <p className="status" role="status">
              {answers[index] === undefined ? '' : answers[index] === correct ? 'Correct.' : 'Try again.'}
            </p>
          </fieldset>
        ))}
        <VocabularyRecall entry={vocabulary[chapter.vocabulary[0]]} />
        {completed ? <p className="status">Chapter complete.</p> : (
          <div className="controls">
            <button type="button" disabled={!allCorrect} onClick={() => onComplete(chapter.id)}>Complete chapter</button>
            {!allCorrect && <p className="muted">Answer both questions to complete this chapter.</p>}
          </div>
        )}
      </section>
    </>
  )
}

function WordDefinition({ entry, added, onAdd }: { entry: Word; added: boolean; onAdd: () => void }) {
  return (
    <aside className="panel stack" aria-label="Word definition">
      <p>
        <strong lang="ja">{entry.word}</strong>
        {entry.reading !== entry.word && <> <span lang="ja">({entry.reading})</span></>}
        {' · '}{entry.meaning}
      </p>
      {entry.note && <p>{entry.note}</p>}
      <div className="controls">
        <Pronounce text={entry.reading} />
        <button type="button" disabled={added} onClick={onAdd}>{added ? 'Added to review' : 'Add to review'}</button>
      </div>
    </aside>
  )
}

function VocabularyRecall({ entry }: { entry?: Word }) {
  if (!entry) return null
  return (
    <details>
      <summary>Recall the meaning of <span lang="ja">{entry.word}</span></summary>
      <p>{entry.meaning}</p>
    </details>
  )
}
