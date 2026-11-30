import { afterEach, describe, expect, it, vi } from 'vitest'
import { newCard, schedule } from '../src/srs'
import { importState, loadState, resetState, saveState } from '../src/storage'

const now = 1_800_000_000_000
const day = 24 * 60 * 60 * 1000
const itemId = 'hiragana-a'

describe('review scheduling', () => {
  it('makes a new card due immediately and schedules the first success in one day', () => {
    const card = newCard(itemId, 'writing', now)

    expect(card.dueAt).toBe(now)
    expect(schedule(card, true, now)).toMatchObject({
      level: 1,
      dueAt: now + day,
      correctCount: 1,
      incorrectCount: 0,
    })
  })

  it('resets a mature card after a failure and retries in ten minutes', () => {
    const card = { ...newCard(itemId, 'writing', now), level: 5, correctCount: 6, incorrectCount: 2 }

    expect(schedule(card, false, now)).toMatchObject({
      level: 0,
      dueAt: now + 10 * 60 * 1000,
      correctCount: 6,
      incorrectCount: 3,
    })
  })

  it('caps successful reviews at a ninety-day interval', () => {
    const card = { ...newCard(itemId, 'recognize', now), level: 5, correctCount: 5 }
    const finalLevel = schedule(card, true, now)
    const nextReview = schedule(finalLevel, true, finalLevel.dueAt)

    expect(finalLevel).toMatchObject({ level: 6, dueAt: now + 90 * day })
    expect(nextReview).toMatchObject({ level: 6, dueAt: now + 180 * day, correctCount: 7 })
  })

  it('gives writing and recognition independent card identities and schedules', () => {
    const writing = newCard(itemId, 'writing', now)
    const recognition = newCard(itemId, 'recognize', now)
    const reviewedWriting = schedule(writing, true, now)

    expect(writing.id).not.toBe(recognition.id)
    expect(reviewedWriting).toMatchObject({ id: writing.id, type: 'writing', level: 1 })
    expect(recognition).toMatchObject({ type: 'recognize', level: 0, dueAt: now, correctCount: 0 })
  })
})

describe('progress storage', () => {
  const writing = newCard(itemId, 'writing', now)
  const state = resetState()
  state.settings.showRomaji = false
  state.progress.completedLessons.push('hiragana-1')
  state.progress.learnedKana.push('hiragana-a', 'hiragana-i', 'hiragana-u', 'hiragana-e', 'hiragana-o')
  state.reviews[writing.id] = writing

  afterEach(() => vi.unstubAllGlobals())

  it('imports a valid backup with settings, completed lessons and review cards', async () => {
    const file = new File([JSON.stringify(state)], 'progress.json')

    await expect(importState(file)).resolves.toEqual(state)
  })

  it('defaults older backups to forgiving tolerance and preserves their progress', async () => {
    const settings = { ...state.settings, strokeTolerance: undefined }
    const file = new File([JSON.stringify({ ...state, settings })], 'progress.json')

    await expect(importState(file)).resolves.toEqual({
      ...state, settings: { ...state.settings, strokeTolerance: 'forgiving' },
    })
  })

  it('preserves strict stroke tolerance from a backup', async () => {
    const strictState = { ...state, settings: { ...state.settings, strokeTolerance: 'strict' } }
    const file = new File([JSON.stringify(strictState)], 'progress.json')

    await expect(importState(file)).resolves.toEqual(strictState)
  })

  it('rejects malformed JSON', async () => {
    const file = new File(['{'], 'progress.json')

    await expect(importState(file)).rejects.toBeInstanceOf(SyntaxError)
  })

  it.each([
    ['an unsupported version', { ...state, version: 2 }],
    ['an invalid stroke tolerance', { ...state, settings: { ...state.settings, strokeTolerance: 'unknown' } }],
    ['duplicate lessons', { ...state, progress: { ...state.progress, completedLessons: ['lesson', 'lesson'] } }],
    ['a completed lesson with no learned kana', { ...state, progress: { ...state.progress, learnedKana: [] } }],
    ['an invalid review level', { ...state, reviews: { [writing.id]: { ...writing, level: 7 } } }],
    ['a mismatched review ID', { ...state, reviews: { [writing.id]: { ...writing, type: 'recognize' } } }],
  ])('rejects a backup with %s', async (_description, invalidState) => {
    const file = new File([JSON.stringify(invalidState)], 'progress.json')

    await expect(importState(file)).rejects.toThrow('Invalid Kana Trail backup')
  })

  it('saves progress and reads it back with a clean storage call', () => {
    const saved = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      setItem: (key: string, value: string) => saved.set(key, value),
      getItem: (key: string) => saved.get(key) ?? null,
    })

    expect(saveState(state)).toBe(true)
    expect(loadState()).toEqual(state)
  })

  it('handles storage blocked by the browser', () => {
    const blocked = () => { throw new DOMException('Storage blocked', 'SecurityError') }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })

    expect(loadState()).toEqual(resetState())
    expect(saveState(state)).toBe(false)
  })
})
