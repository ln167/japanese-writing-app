import { completedLessonIds } from './lessons'
import { maxReviewLevel, reviewTypes, type Card } from './srs'
import { defaultStrokeTolerance, isStrokeTolerance, type StrokeTolerance } from './strokes'

export const storageKey = 'kana-trail'

export type State = {
  version: 1
  settings: { showRomaji: boolean; showFurigana: boolean; audioRate: 0.85 | 1; strokeTolerance: StrokeTolerance }
  progress: { completedLessons: string[]; completedChapters: string[]; learnedKana: string[]; pendingRecall: string | null }
  reviews: Record<string, Card>
}

export function resetState(): State {
  return {
    version: 1,
    settings: { showRomaji: true, showFurigana: true, audioRate: 0.85, strokeTolerance: defaultStrokeTolerance },
    progress: { completedLessons: [], completedChapters: [], learnedKana: [], pendingRecall: null },
    reviews: {},
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string') &&
    new Set(value).size === value.length
}

function nonnegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function validCard(id: string, card: unknown): boolean {
  return record(card) && card.id === id && typeof card.itemId === 'string' && card.itemId.length > 0 &&
    reviewTypes.some((type) => card.type === type && id === card.itemId + ':' + type) &&
    nonnegativeInteger(card.level) && card.level <= maxReviewLevel && nonnegativeInteger(card.dueAt) &&
    nonnegativeInteger(card.correctCount) && nonnegativeInteger(card.incorrectCount)
}

function parseState(json: string): State {
  const value: unknown = JSON.parse(json)
  if (!record(value) || value.version !== 1 || !record(value.settings) || !record(value.progress) ||
      !record(value.reviews) || typeof value.settings.showRomaji !== 'boolean' ||
      typeof value.settings.showFurigana !== 'boolean' ||
      (value.settings.audioRate !== 0.85 && value.settings.audioRate !== 1) ||
      (value.settings.strokeTolerance !== undefined && !isStrokeTolerance(value.settings.strokeTolerance)) ||
      !stringList(value.progress.completedLessons) || !stringList(value.progress.completedChapters) || !stringList(value.progress.learnedKana) ||
      (value.progress.pendingRecall !== null && typeof value.progress.pendingRecall !== 'string') ||
      !Object.entries(value.reviews).every(([id, card]) => validCard(id, card))) {
    throw new Error('Invalid Kana Trail backup')
  }
  const earned = completedLessonIds(value.progress.learnedKana)
  if (earned.length !== value.progress.completedLessons.length ||
      earned.some((id) => !(value.progress as State['progress']).completedLessons.includes(id))) {
    throw new Error('Invalid Kana Trail backup')
  }
  const state = value as State
  return {
    ...state,
    settings: { ...state.settings, strokeTolerance: state.settings.strokeTolerance ?? defaultStrokeTolerance },
  }
}

export function loadState(fallback = resetState()): State {
  try {
    const json = localStorage.getItem(storageKey)
    return json ? parseState(json) : fallback
  } catch {
    return fallback
  }
}

export function saveState(state: State): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function exportState(state: State) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'kana-trail-progress.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function importState(file: File): Promise<State> {
  return parseState(await file.text())
}
