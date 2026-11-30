import { describe, expect, it } from 'vitest'
import characters from '../src/characters.json'
import wordPractice from '../src/wordPractice.json'

describe.each(['hiragana', 'katakana'] as const)('%s word practice', (script) => {
  const words = wordPractice[script]

  it('offers both two-kana and three-kana prompts', () => {
    expect(new Set(words.map(({ word }) => [...word].length))).toEqual(new Set([2, 3]))
  })

  it('uses each spelling once and supplies a reading and meaning for every prompt', () => {
    expect(new Set(words.map(({ word }) => word)).size).toBe(words.length)
    for (const { romaji, meaning } of words) {
      expect(romaji.trim()).not.toBe('')
      expect(meaning.trim()).not.toBe('')
    }
  })

  it('covers exactly the basic kana in its own script', () => {
    const basicKana = characters.filter((character) => character.script === script)
      .map(({ character }) => character)
    expect(basicKana).toHaveLength(46)
    expect(new Set(words.flatMap(({ word }) => [...word]))).toEqual(new Set(basicKana))
  })
})
