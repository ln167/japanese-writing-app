const intervals = [10 / 1440, 1, 3, 7, 14, 30, 90].map((days) => days * 86_400_000)

export const maxReviewLevel = intervals.length - 1

export const reviewTypes = ['read', 'recognize', 'writing', 'meaning', 'recall'] as const
export type ReviewType = typeof reviewTypes[number]
export type Card = {
  id: string
  itemId: string
  type: ReviewType
  level: number
  dueAt: number
  correctCount: number
  incorrectCount: number
}

export function newCard(itemId: string, type: ReviewType, now = Date.now()): Card {
  return { id: itemId + ':' + type, itemId, type, level: 0, dueAt: now, correctCount: 0, incorrectCount: 0 }
}

export function schedule(card: Card, correct: boolean, now = Date.now()): Card {
  const level = correct ? Math.min(card.level + 1, maxReviewLevel) : 0
  return {
    ...card,
    level,
    dueAt: now + intervals[level],
    correctCount: card.correctCount + Number(correct),
    incorrectCount: card.incorrectCount + Number(!correct),
  }
}
