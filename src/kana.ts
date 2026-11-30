import kanaData from './characters.json';

export type Character = {
  id: string;
  character: string;
  script: 'hiragana' | 'katakana';
  reading: string;
  strokes: string[];
};

export const characters: Character[] = kanaData.map(character => ({
  ...character,
  script: character.script === 'hiragana' ? 'hiragana' : 'katakana',
}));
