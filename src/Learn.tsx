import { useState, type ReactNode } from 'react'
import { Pronounce } from './audio'
import DrawingPad, { type WritingMode } from './DrawingPad'
import { characters, type Character } from './kana'
import { lessons } from './lessons'
import { MenuDialog } from './MenuDialog'
import type { State } from './storage'
import { WordPractice, wordPracticePrompts } from './WordPractice'

type LearnMode = WritingMode | 'guided'

function adjacentIndex(index: number, offset: number, count: number) {
  return (index + offset + count) % count
}

export function Learn({ progress, onTrace, onLearn, optionsOpen, onCloseOptions }: {
  progress: State['progress']
  onTrace: (id: string) => void
  onLearn: (id: string) => void
  optionsOpen: boolean
  onCloseOptions: () => void
}) {
  const [kind, setKind] = useState<'kana' | 'words'>('kana')
  const [selectedKana, setSelectedKana] = useState('')
  const [script, setScript] = useState<Character['script']>('hiragana')
  const [wordIndex, setWordIndex] = useState(0)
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
  const prompts = wordPracticePrompts[script]

  function moveKana(offset: number) {
    const index = adjacentIndex(kanaIndex, offset, characters.length)
    setSelectedKana(characters[index].id)
  }

  function movePractice(offset: number) {
    if (kind === 'kana') {
      moveKana(offset)
      return
    }
    setWordIndex((current) => adjacentIndex(current, offset, prompts.length))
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

  const itemName = kind === 'kana' ? 'kana' : 'word'
  const navigation = <nav className="practice-nav controls between" aria-label="Practice navigation">
    <button type="button" aria-label={`Previous ${itemName}`} onClick={() => movePractice(-1)}>‹ Previous</button>
    <button type="button" aria-label={`Next ${itemName}`} onClick={() => movePractice(1)}>Next ›</button>
  </nav>

  return <div className="learn-practice">
    {kind === 'kana'
      ? <KanaExercise character={character} mode={kanaMode} onComplete={finishKana} navigation={navigation} />
      : <WordPractice prompt={prompts[wordIndex]} mode={practiceMode} navigation={navigation} />}
    {optionsOpen && <MenuDialog title="Practice options" onClose={onCloseOptions}>
      <div className="controls" role="group" aria-label="What to practice">
        <button type="button" aria-pressed={kind === 'kana'} onClick={() => setKind('kana')}>Kana</button>
        <button type="button" aria-pressed={kind === 'words'} onClick={() => setKind('words')}>Words</button>
      </div>
      {kind === 'kana' && <>
        <div className="controls between">
          <h2>{completed} of {lessons.length} lessons</h2>
          <span className="muted">{progress.learnedKana.length} of {characters.length} kana</span>
        </div>
        <progress max={lessons.length} value={completed} aria-label="Kana course progress" />
      </>}
      <div className="stack">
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
        </> : <>
          <label className="field">Script
            <select value={script} onChange={(event) => {
              setScript(event.target.value === 'katakana' ? 'katakana' : 'hiragana')
              setWordIndex(0)
            }}>
              <option value="hiragana">Hiragana</option>
              <option value="katakana">Katakana</option>
            </select>
          </label>
          <label className="field">Word
            <select value={wordIndex} onChange={(event) => setWordIndex(Number(event.target.value))}>
              {prompts.map(({ word, romaji, meaning }, index) => <option key={word} value={index}>
                {practiceMode === 'recall' ? romaji : word + ' · ' + romaji} · {meaning}
              </option>)}
            </select>
          </label>
        </>}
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
    </MenuDialog>}
  </div>
}

export function KanaExercise({ character, mode, onComplete, navigation, secondaryAction }: {
  character: Character
  mode: WritingMode
  onComplete: (assisted: boolean) => void
  navigation?: ReactNode
  secondaryAction?: ReactNode
}) {
  const isRecall = mode === 'recall'
  const Heading = navigation ? 'h1' : 'h2'

  return <section className="panel exercise">
    <div className="exercise-intro">
      {navigation}
      <div className="kana-prompt controls between">
        <div>
          <Heading>{mode === 'learn' ? 'Trace' : 'Write'} <span lang={isRecall ? undefined : 'ja'}>
            {isRecall ? character.reading : character.character}
          </span></Heading>
          <p className="muted">{character.script}{!isRecall && <> · {character.reading}</>}</p>
        </div>
        <Pronounce text={character.character} />
      </div>
      {secondaryAction && <div className="controls">{secondaryAction}</div>}
    </div>
    <DrawingPad character={character} mode={mode} onComplete={onComplete} />
  </section>
}
