import { useState } from 'react'
import { Pronounce } from './audio'
import DrawingPad, { type WritingMode } from './DrawingPad'
import { characters, type Character } from './kana'
import { lessons } from './lessons'
import type { State } from './storage'
import { WordPractice } from './WordPractice'

export function Learn({ progress, onTrace, onLearn }: { progress: State['progress']; onTrace: (id: string) => void; onLearn: (id: string) => void }) {
  const [selectedId, setSelectedId] = useState('')
  const completed = progress.completedLessons.length
  const next = lessons.find((lesson) => !progress.completedLessons.includes(lesson.id))
  const pendingLesson = progress.pendingRecall
    ? lessons.find((item) => item.items.some((kana) => kana.id === progress.pendingRecall))
    : undefined
  const lesson = lessons.find((item) => item.id === selectedId) ?? pendingLesson ?? next
  const character = lesson?.items.find((item) => !progress.learnedKana.includes(item.id))

  const recall = character?.id === progress.pendingRecall

  return <div className="stack">
    <header className="section-heading">
      <p className="eyebrow">The kana course</p>
      <h1>Learn to write Japanese</h1>
      <p>Trace each character, then write it from memory.</p>
    </header>
    <section className="panel stack">
      <div className="controls between">
        <h2>{completed} of {lessons.length} lessons</h2>
        <span className="muted">{progress.learnedKana.length} of {characters.length} kana</span>
      </div>
      <progress max={lessons.length} value={completed} aria-label="Kana course progress" />
      <label className="field">Lesson
        <select value={lesson?.id ?? ''} onChange={(event) => setSelectedId(event.target.value)}>
          {!lesson && <option value="" disabled>Choose a lesson</option>}
          {lessons.map((item, index) => <option key={item.id} value={item.id}>
            {index + 1}. {item.script} · {item.title}{progress.completedLessons.includes(item.id) ? ' ✓' : ''}
          </option>)}
        </select>
      </label>
    </section>
    {lesson && character && <KanaExercise
      character={character}
      mode={recall ? 'recall' : 'learn'}
      onComplete={() => {
        if (!recall) {
          onTrace(character.id)
          return
        }
        if (lesson.id !== next?.id) setSelectedId(lesson.id)
        onLearn(character.id)
      }}
    />}
    {lesson && !character && <section className="panel stack">
      <h2>Lesson complete</h2>
      <p className="japanese" lang="ja">{lesson.items.map((item) => item.character).join(' ')}</p>
      {next && <button onClick={() => setSelectedId(next.id)}>Continue with the recommended lesson</button>}
    </section>}
    {!lesson && <section className="panel"><h2>You’ve finished the basic kana course.</h2><p>Use Write to practice any kana or Review to revisit what you’ve learned.</p></section>}
    {progress.learnedKana.includes('hiragana-a') && progress.learnedKana.includes('hiragana-o') &&
      <aside className="panel"><h2>Your first kana word</h2><p><span className="japanese" lang="ja">あお</span> · blue</p><Pronounce text="あお" /></aside>}
  </div>
}

export function KanaExercise({ character, mode, onComplete }: {
  character: Character
  mode: WritingMode
  onComplete: (assisted: boolean) => void
}) {
  return <section className="panel exercise">
    <div className="exercise-intro stack">
      <p className="eyebrow">{character.script}</p>
      <h2>{mode === 'learn' ? 'Trace' : 'Write'} <span lang={mode === 'recall' ? undefined : 'ja'}>
        {mode === 'recall' ? character.reading : character.character}
      </span></h2>
      <p className="muted">{mode === 'recall' ? 'Write from memory.' : 'Follow the stroke order on the pad.'}</p>
      {mode !== 'recall' && <p className="reading">{character.reading}</p>}
      <Pronounce text={character.character} />
    </div>
    <DrawingPad character={character} mode={mode} onComplete={onComplete} />
  </section>
}

export function Write() {
  const [script, setScript] = useState<Character['script']>('hiragana')
  const [index, setIndex] = useState(0)
  const [mode, setMode] = useState<WritingMode>('practice')
  const [practice, setPractice] = useState<'kana' | 'words'>('kana')
  const items = characters.filter((item) => item.script === script)

  return <div className="stack">
    <header className="section-heading"><p className="eyebrow">Handwriting</p><h1>{practice === 'kana' ? 'Practice kana' : 'Practice words'}</h1></header>
    <div className="controls" role="group" aria-label="What to practice">
      <button type="button" aria-pressed={practice === 'kana'} onClick={() => setPractice('kana')}>Single kana</button>
      <button type="button" aria-pressed={practice === 'words'} onClick={() => setPractice('words')}>Words</button>
    </div>
    <section className="panel controls">
      <label className="field">Script<select value={script} onChange={(event) => {
        setScript(event.target.value === 'katakana' ? 'katakana' : 'hiragana')
        setIndex(0)
      }}><option value="hiragana">Hiragana</option><option value="katakana">Katakana</option></select></label>
      {practice === 'kana' && <label className="field">Kana<select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
        {items.map((item, position) => <option key={item.id} value={position}>
          {mode === 'recall' ? item.reading : item.character + ' · ' + item.reading}
        </option>)}
      </select></label>}
      <label className="field">Mode<select value={mode} onChange={(event) => {
        const value = event.target.value
        if (value === 'learn' || value === 'practice' || value === 'recall') setMode(value)
      }}><option value="learn">Trace</option><option value="practice">Practice</option><option value="recall">Recall</option></select></label>
    </section>
    {practice === 'kana'
      ? <KanaExercise character={items[index]} mode={mode} onComplete={() => setIndex((index + 1) % items.length)} />
      : <WordPractice key={script} script={script} mode={mode} />}
  </div>
}
