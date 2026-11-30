import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { AudioRate } from './audio'
import { StrokeToleranceContext } from './DrawingPad'
import { Learn } from './Learn'
import { MenuDialog } from './MenuDialog'
import { completedLessonIds } from './lessons'
import { Review } from './Review'
import Stories from './Stories'
import { exportState, importState, loadState, saveState, storageKey, type State } from './storage'
import { newCard, schedule, type Card, type ReviewType } from './srs'
import { isStrokeTolerance } from './strokes'

const screens = ['Learn', 'Stories', 'Review'] as const
type Screen = typeof screens[number]
type MenuPage = 'main' | 'practice' | 'story' | 'settings' | 'reading' | 'handwriting' | 'backup'

function addCards(state: State, id: string, types: ReviewType[]) {
  const reviews = { ...state.reviews }
  for (const type of types) {
    const card = newCard(id, type)
    reviews[card.id] ??= card
  }
  return { ...state, reviews }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('Learn')
  const [menu, setMenu] = useState<MenuPage | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  function closeMenu() {
    setMenu(null)
    requestAnimationFrame(() => menuButton.current?.focus())
  }
  const [state, setState] = useState(() => loadState())
  const [storageAvailable, setStorageAvailable] = useState(true)
  const [cacheStatus, setCacheStatus] = useState('')
  const [backupStatus, setBackupStatus] = useState('')
  const [imported, setImported] = useState(0)

  const currentState = useRef(state)
  const canSave = useRef(true)

  useEffect(() => {
    const synchronize = (event: StorageEvent) => {
      if (event.key !== storageKey || !canSave.current) return
      currentState.current = loadState(currentState.current)
      setState(currentState.current)
    }
    window.addEventListener('storage', synchronize)
    return () => window.removeEventListener('storage', synchronize)
  }, [])

  function updateState(update: (current: State) => State) {
    const previous = canSave.current ? loadState(currentState.current) : currentState.current
    const next = update(previous)
    canSave.current = saveState(next)
    currentState.current = next
    setStorageAvailable(canSave.current)
    setState(next)
  }
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const workers = navigator.serviceWorker
    workers.register('./sw.js')
      .then((registration) => {
        const installing = registration.installing
        if (installing) {
          installing.addEventListener('statechange', () => {
            if (installing.state === 'redundant' && !registration.active) {
              setCacheStatus('Offline setup failed')
            }
          })
        }
        return workers.ready
      })
      .then(() => setCacheStatus('Ready offline'))
      .catch(() => setCacheStatus('Offline setup failed'))
  }, [])

  function learn(id: string) {
    updateState((current) => {
      if (current.progress.learnedKana.includes(id)) return current
      const learnedKana = [...current.progress.learnedKana, id]
      const completedLessons = completedLessonIds(learnedKana)
      const progress = { ...current.progress, learnedKana, completedLessons, pendingRecall: null }
      return addCards({ ...current, progress }, id, ['read', 'recognize', 'writing'])
    })
  }

  function grade(card: Card, correct: boolean) {
    updateState((current) => ({
      ...current, reviews: { ...current.reviews, [card.id]: schedule(card, correct) },
    }))
  }

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    try {
      const restored = await importState(file)
      if (!window.confirm('Replace your current progress with this backup?')) return
      updateState(() => restored)
      setImported((count) => count + 1)
      setBackupStatus('Progress restored.')
    } catch {
      setBackupStatus('This file is not a valid Kana Trail backup.')
    }
  }

  const views: Record<Screen, ReactNode> = {
    Learn: <Learn optionsOpen={menu === 'practice'} onCloseOptions={closeMenu} progress={state.progress} onLearn={learn} onTrace={(id) => updateState((current) => ({
      ...current, progress: { ...current.progress, pendingRecall: id },
    }))} />,
    Stories: <Stories optionsOpen={menu === 'story'} onCloseOptions={closeMenu} completedChapters={state.progress.completedChapters} showRomaji={state.settings.showRomaji}
      showFurigana={state.settings.showFurigana}
      onAddVocabulary={(id) => updateState((current) => addCards(current, id, ['meaning', 'recall']))}
      onComplete={(id) => updateState((current) => ({
        ...current, progress: { ...current.progress, completedChapters: [...new Set([...current.progress.completedChapters, id])] },
      }))} />,
    Review: <Review cards={state.reviews} onGrade={grade} />,
  }

  return <AudioRate.Provider value={state.settings.audioRate}>
    <header className="site-header">
      <div className="site-header-inner">
        <button className="brand" onClick={() => { setScreen('Learn') }}>
          <span className="brand-mark" lang="ja" aria-hidden="true">あ</span><span>Kana Trail</span>
        </button>
        <button ref={menuButton} type="button" aria-haspopup="dialog" aria-expanded={menu !== null} onClick={() => setMenu('main')}>
          <span aria-hidden="true">☰</span> Menu
        </button>
      </div>
    </header>
    <main className="shell">
      {!storageAvailable && <p role="status" className="status">Storage unavailable. Export your progress before closing.</p>}
      <StrokeToleranceContext.Provider value={state.settings.strokeTolerance}>
        <div key={imported}>{views[screen]}</div>
      </StrokeToleranceContext.Provider>
    </main>
    {menu === 'main' && <MenuDialog title="Menu" onClose={closeMenu}>
      <nav className="controls" aria-label="Learning screens">
        {screens.map((label) => <button key={label} aria-current={screen === label ? 'page' : undefined}
          onClick={() => { setScreen(label); closeMenu() }}>{label}</button>)}
      </nav>
      {screen === 'Learn' && <button onClick={() => setMenu('practice')}>Practice options</button>}
      {screen === 'Stories' && <button onClick={() => setMenu('story')}>Story options</button>}
      <button onClick={() => setMenu('settings')}>Settings</button>
      {cacheStatus && <p className="muted" role="status">{cacheStatus}</p>}
    </MenuDialog>}
    {menu === 'settings' && <MenuDialog title="Settings" onClose={closeMenu} onBack={() => setMenu('main')}>
      <button onClick={() => setMenu('reading')}>Reading and audio</button>
      <button onClick={() => setMenu('handwriting')}>Handwriting</button>
      <button onClick={() => setMenu('backup')}>Progress and backup</button>
    </MenuDialog>}
    {menu === 'reading' && <MenuDialog title="Reading and audio" onClose={closeMenu} onBack={() => setMenu('settings')}>
      <label className="check"><input type="checkbox" checked={state.settings.showRomaji} onChange={(event) => {
        const showRomaji = event.target.checked
        updateState((current) => ({ ...current, settings: { ...current.settings, showRomaji } }))
      }} /> Show romaji in stories</label>
      <label className="check"><input type="checkbox" checked={state.settings.showFurigana} onChange={(event) => {
        const showFurigana = event.target.checked
        updateState((current) => ({ ...current, settings: { ...current.settings, showFurigana } }))
      }} /> Show furigana in stories</label>
      <label className="field">Pronunciation speed
        <select value={state.settings.audioRate} onChange={(event) => {
          const audioRate = event.target.value === '1' ? 1 : 0.85
          updateState((current) => ({ ...current, settings: { ...current.settings, audioRate } }))
        }}><option value="0.85">Slow</option><option value="1">Normal</option></select>
      </label>
    </MenuDialog>}
    {menu === 'handwriting' && <MenuDialog title="Handwriting" onClose={closeMenu} onBack={() => setMenu('settings')}>
      <label className="field">Stroke tolerance
        <select value={state.settings.strokeTolerance} onChange={(event) => {
          const strokeTolerance = event.target.value
          if (!isStrokeTolerance(strokeTolerance)) return
          updateState((current) => ({ ...current, settings: { ...current.settings, strokeTolerance } }))
        }}><option value="forgiving">Forgiving</option><option value="strict">Strict</option></select>
      </label>
    </MenuDialog>}
    {menu === 'backup' && <MenuDialog title="Progress and backup" onClose={closeMenu} onBack={() => setMenu('settings')}>
      <p>Progress stays in this browser. Export a copy to keep or move it to another device.</p>
      <button onClick={() => exportState(state)}>Export JSON</button>
      <label className="field">Restore from JSON<input type="file" accept=".json,application/json" onChange={restore} /></label>
      {backupStatus && <p role="status">{backupStatus}</p>}
      <p><a href="./kanjivg-license.txt">Stroke data credits</a></p>
    </MenuDialog>}
  </AudioRate.Provider>
}
