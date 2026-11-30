import { useState } from 'react'
import { Pronounce } from './audio'
import DrawingPad, { type WritingMode } from './DrawingPad'
import { characters, type Character } from './kana'
import { lessons } from './lessons'
import type { State } from './storage'
import { WordPractice } from './WordPractice'

type LearnMode = WritingMode | 'guided'

export function Learn({ progress, onTrace, onLearn }: { progress: State['progress']; onTrace: (id: string) => void; onLearn: (id: string) => void }) {
  const [kind, setKind] = useState<'kana' | 'words'>('kana')
  const [selectedKana, setSelectedKana] = useState('')
  const [script, setScript] = useState<Character['script']>('hiragana')
  const [mode, setMode] = useState<LearnMode>('guided')
  const learned = new Set(progress.learnedKana)
  const completed = progress.completedLessons.length
  const next = characters.find((kana) => !learned.has(kana.id))
  const pending = characters.find((kana) => kana.id === progress.pendingRecall && !learned.has(kana.id))
  const character = characters.find((kana) => kana.id === selectedKana) ?? pending ?? next ?? characters[0]
  const lesson = lessons.find((item) => item.items.includes(character))!
  const kanaIndex = characters.indexOf(character)
  const guided = mode === 'guided' && !learned.has(character.id)
  const recall = character.id === pending?.id
  const practiceMode = mode === 'guided' ? 'practice' : mode
  const kanaMode = guided ? (recall ? 'recall' : 'learn') : practiceMode

  function moveKana(offset: number) {
    const index = (kanaIndex + offset + characters.length) % characters.length
    setSelectedKana(characters[index].id)
  }

  function finishKana() {
    if (!guided) {
      moveKana(1)
      return
    }
    if (!recall) {
      onTrace(character.id)
      return
    }

    const upcoming = characters.slice(kanaIndex + 1).concat(characters.slice(0, kanaIndex))
    setSelectedKana(upcoming.find((kana) => !learned.has(kana.id))?.id ?? '')
    onLearn(character.id)
  }

  return <div className="stack">
    <header className="section-heading">
      <h1>Learn to write Japanese</h1>
    </header>
    <div className="controls" role="group" aria-label="What to practice">
      <button type="button" aria-pressed={kind === 'kana'} onClick={() => setKind('kana')}>Kana</button>
      <button type="button" aria-pressed={kind === 'words'} onClick={() => setKind('words')}>Words</button>
    </div>
    <section className="panel stack">
      {kind === 'kana' && <>
        <div className="controls between">
          <h2>{completed} of {lessons.length} lessons</h2>
          <span className="muted">{progress.learnedKana.length} of {characters.length} kana</span>
        </div>
        <progress max={lessons.length} value={completed} aria-label="Kana course progress" />
      </>}
      <div className="controls">
        {kind === 'kana' ? <>
          <label className="field">Lesson
            <select value={lesson.id} onChange={(event) => {
              const chosen = lessons.find((item) => item.id === event.target.value)
              if (chosen) {
                const first = chosen.items.find((item) => !learned.has(item.id)) ?? chosen.items[0]
                setSelectedKana(first.id)
              }
            }}>
              {lessons.map((item, index) => <option key={item.id} value={item.id}>
                {index + 1}. {item.script} · {item.title}{progress.completedLessons.includes(item.id) ? ' ✓' : ''}
              </option>)}
            </select>
          </label>
          <label className="field">Kana
            <select value={character.id} onChange={(event) => setSelectedKana(event.target.value)}>
              {lessons.map((group) => <optgroup key={group.id} label={group.script + ' · ' + group.title}>
                {group.items.map((item) => <option key={item.id} value={item.id}>
                  {kanaMode === 'recall' ? item.reading : item.character + ' · ' + item.reading}
                </option>)}
              </optgroup>)}
            </select>
          </label>
        </> : <label className="field">Script
          <select value={script} onChange={(event) => setScript(event.target.value === 'katakana' ? 'katakana' : 'hiragana')}>
            <option value="hiragana">Hiragana</option>
            <option value="katakana">Katakana</option>
          </select>
        </label>}
        <label className="field">Mode
          <select value={kind === 'kana' ? mode : practiceMode} onChange={(event) => {
            const value = event.target.value
            if (value === 'guided' || value === 'learn' || value === 'practice' || value === 'recall') setMode(value)
          }}>
            {kind === 'kana' && <option value="guided">Guided (trace and recall)</option>}
            <option value="learn">Trace</option>
            <option value="practice">Practice</option>
            <option value="recall">Recall</option>
          </select>
        </label>
      </div>
      {kind === 'kana' && <div className="controls">
        <button type="button" onClick={() => moveKana(-1)}>Previous kana</button>
        <button type="button" onClick={() => moveKana(1)}>Next kana</button>
      </div>}
    </section>
    {kind === 'kana'
      ? <KanaExercise character={character} mode={kanaMode} onComplete={finishKana} />
      : <WordPractice key={script} script={script} mode={practiceMode} />}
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
