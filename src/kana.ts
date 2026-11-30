import kanaData from './characters.json';

export type Character = {
  id: string;
  character: string;
  script: 'hiragana' | 'katakana';
  reading: string;
  strokes: string[];
};

// The two paths for い use relative curves after their initial move.
function shiftRelativeStroke(path: string, offset: number): string {
  return path.replace(/^M([0-9.]+),/, (_, x) => 'M' + (Number(x) + offset) + ',');
}

export const characters: Character[] = kanaData.map(character => {
  const [leftStroke, rightStroke] = character.strokes;
  return {
    ...character,
    script: character.script === 'hiragana' ? 'hiragana' : 'katakana',
    strokes: character.id === 'hiragana-i'
      ? [shiftRelativeStroke(leftStroke, 8), shiftRelativeStroke(rightStroke, -8)]
      : character.strokes,
  };
});
