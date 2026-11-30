import { characters } from './kana'

const rows = [
  { title: 'Vowels', readings: 'a i u e o' },
  { title: 'K row', readings: 'ka ki ku ke ko' },
  { title: 'S row', readings: 'sa shi su se so' },
  { title: 'T row', readings: 'ta chi tsu te to' },
  { title: 'N row', readings: 'na ni nu ne no' },
  { title: 'H row', readings: 'ha hi fu he ho' },
  { title: 'M row', readings: 'ma mi mu me mo' },
  { title: 'Y row', readings: 'ya yu yo' },
  { title: 'R row', readings: 'ra ri ru re ro' },
  { title: 'W row and N', readings: 'wa wo n' },
]

export const lessons = (['hiragana', 'katakana'] as const).flatMap((script) =>
  rows.map(({ title, readings }, index) => ({
    id: script + '-' + (index + 1),
    title,
    script,
    items: characters.filter((kana) => kana.script === script && readings.split(' ').includes(kana.reading)),
  })),
)

export function completedLessonIds(learnedKana: string[]) {
  return lessons.filter((lesson) => lesson.items.every((item) => learnedKana.includes(item.id)))
    .map((lesson) => lesson.id)
}
