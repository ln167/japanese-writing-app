import { useState } from 'react'
import { Pronounce } from './audio'
import { MenuDialog } from './MenuDialog'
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
  optionsOpen: boolean
  onCloseOptions: () => void
}

type Chapter = (typeof chapters)[number]
type ChapterProps = Pick<StoriesProps, 'onComplete' | 'onAddVocabulary' | 'showRomaji' | 'showFurigana'> & {
  chapter: Chapter
  completed: boolean
  showEnglish: boolean
  onNextChapter?: () => void
}

type StoryStep =
  | { kind: 'overview' }
  | { kind: 'word'; id: string }
  | { kind: 'sentence'; sentence: Chapter['sentences'][number] }
  | { kind: 'grammar'; grammar: Chapter['grammar'][number] }
  | { kind: 'question'; question: Chapter['questions'][number] }
  | { kind: 'recall' }
  | { kind: 'finish' }

function chapterSteps(chapter: Chapter): StoryStep[] {
  return [
    { kind: 'overview' },
    ...chapter.vocabulary.map((id) => ({ kind: 'word' as const, id })),
    ...chapter.sentences.map((sentence) => ({ kind: 'sentence' as const, sentence })),
    ...chapter.grammar.map((grammar) => ({ kind: 'grammar' as const, grammar })),
    ...chapter.questions.map((question) => ({ kind: 'question' as const, question })),
    { kind: 'recall' },
    { kind: 'finish' },
  ]
}

export default function Stories({
  completedChapters,
  optionsOpen,
  onCloseOptions,
  ...chapterProps
}: StoriesProps) {
  const [chapterIndex, setChapterIndex] = useState(() =>
    Math.max(0, chapters.findIndex(({ id }) => !completedChapters.includes(id))),
  )
  const [showEnglish, setShowEnglish] = useState(false)
  const chapter = chapters[chapterIndex]

  return (
    <div className="story-screen stack">
      <header>
        <p className="eyebrow">Chapter {chapterIndex + 1}</p>
        <h1>The Blue Key</h1>
      </header>
      <StoryChapter
        key={chapter.id}
        {...chapterProps}
        chapter={chapter}
        completed={completedChapters.includes(chapter.id)}
        showEnglish={showEnglish}
        onNextChapter={chapterIndex < chapters.length - 1 ? () => setChapterIndex(chapterIndex + 1) : undefined}
      />
      {optionsOpen && (
        <MenuDialog title="Story options" onClose={onCloseOptions}>
          <label className="field">Chapter
            <select value={chapterIndex} onChange={(event) => setChapterIndex(Number(event.target.value))}>
              {chapters.map(({ id, title }, index) => (
                <option key={id} value={index}>{index + 1}. {title}{completedChapters.includes(id) ? ' ✓' : ''}</option>
              ))}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={showEnglish} onChange={(event) => setShowEnglish(event.target.checked)} />
            Show English translation
          </label>
        </MenuDialog>
      )}
    </div>
  )
}

function StoryChapter({
  chapter,
  completed,
  onComplete,
  onAddVocabulary,
  showRomaji,
  showFurigana,
  showEnglish,
  onNextChapter,
}: ChapterProps) {
  const [stepIndex, setStepIndex] = useState(0)
  const [selectedWord, setSelectedWord] = useState<string | null>(null)
  const [addedWords, setAddedWords] = useState<string[]>([])
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const steps = chapterSteps(chapter)
  const step = steps[stepIndex]
  const answer = answers[stepIndex]
  const canAdvance = step.kind !== 'question' || answer === step.question.correct

  function wordDefinition(id: string) {
    return (
      <WordDefinition
        entry={vocabulary[id]}
        added={addedWords.includes(id)}
        onAdd={() => {
          onAddVocabulary(id)
          setAddedWords((previous) => [...previous, id])
        }}
      />
    )
  }

  function stepContent() {
    switch (step.kind) {
      case 'overview':
        return <><h2>{chapter.title}</h2><p>{chapter.opening}</p></>
      case 'word':
        return <><h2>Words to know</h2>{wordDefinition(step.id)}</>
      case 'sentence':
        return (
          <>
            <h2>Read and listen</h2>
            <div className="story-sentence">
              <p className="japanese" lang="ja">{step.sentence.tokens.map((id, position) => {
                const entry = vocabulary[id]
                if (!entry) return id
                return (
                  <button type="button" className="story-token" key={position} onClick={() => setSelectedWord(id)}>
                    {showFurigana && /\p{Script=Han}/u.test(entry.word)
                      ? <ruby>{entry.word}<rt>{entry.reading}</rt></ruby>
                      : entry.word}
                  </button>
                )
              })}</p>
              {(showRomaji || showEnglish) && <div className="story-translation stack">
                {showRomaji && <p className="muted">{step.sentence.romaji}</p>}
                {showEnglish && <p>{step.sentence.en}</p>}
              </div>}
            </div>
          </>
        )
      case 'grammar':
        return (
          <>
            <h2>{step.grammar.title}</h2>
            <p lang="ja" className="japanese">{step.grammar.example}</p>
            <p>{step.grammar.explanation}</p>
          </>
        )
      case 'question':
        return (
          <>
            <h2>Check your understanding</h2>
            <p>{step.question.prompt}</p>
            <div className="controls">
              {step.question.choices.map((choice, index) => (
                <button
                  type="button"
                  key={choice}
                  aria-pressed={answer === index}
                  onClick={() => setAnswers((previous) => ({ ...previous, [stepIndex]: index }))}
                >
                  {choice}
                </button>
              ))}
            </div>
            <p role="status">{answer === undefined ? '' : canAdvance ? 'Correct.' : 'Try again.'}</p>
          </>
        )
      case 'recall': {
        const entry = vocabulary[chapter.vocabulary[0]]
        return (
          <>
            <h2>Recall a word</h2>
            <p>What does <strong lang="ja">{entry.word}</strong> mean?</p>
            <details><summary>Show meaning</summary><p>{entry.meaning}</p></details>
          </>
        )
      }
      case 'finish':
        return completed ? (
          <>
            <h2>Chapter complete</h2>
            {onNextChapter && <div className="controls"><button type="button" onClick={onNextChapter}>Next chapter</button></div>}
          </>
        ) : (
          <>
            <h2>Finish this chapter</h2>
            <div className="controls">
              <button className="primary" type="button" onClick={() => onComplete(chapter.id)}>Complete chapter</button>
            </div>
          </>
        )
    }
  }

  return (
    <section className="panel stack story-chapter" aria-label={chapter.title}>
      {stepContent()}
      <div className={step.kind === 'sentence' ? 'story-sentence-controls' : undefined}>
        {step.kind === 'sentence' && <div className="controls">
          <Pronounce text={step.sentence.tokens.map((id) => vocabulary[id]?.word ?? id).join('')} />
        </div>}
        <nav className="controls between" aria-label="Chapter steps">
          <button type="button" disabled={stepIndex === 0} onClick={() => setStepIndex(stepIndex - 1)}>Previous</button>
          <span className="muted" aria-live="polite">{stepIndex + 1} of {steps.length}</span>
          <button
            type="button"
            disabled={!canAdvance || stepIndex === steps.length - 1}
            onClick={() => setStepIndex(stepIndex + 1)}
          >Next</button>
        </nav>
      </div>
      {selectedWord && (
        <MenuDialog title="Word definition" onClose={() => setSelectedWord(null)}>
          {wordDefinition(selectedWord)}
        </MenuDialog>
      )}
    </section>
  )
}

function WordDefinition({ entry, added, onAdd }: { entry: Word; added: boolean; onAdd: () => void }) {
  return (
    <>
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
    </>
  )
}
