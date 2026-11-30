import { writeFile } from 'node:fs/promises';

const revision = '9b39713b8901dbd8ac7fc69d27935168e3e44553';
const hiragana = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const katakana = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
const readings = 'a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n'.split(' ');

async function importCharacter(character, script, reading) {
  const code = character.codePointAt(0).toString(16).padStart(5, '0');
  const url = `https://raw.githubusercontent.com/KanjiVG/kanjivg/${revision}/kanji/${code}.svg`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`KanjiVG ${code}: HTTP ${response.status}`);
  const svg = await response.text();
  const strokes = Array.from(svg.matchAll(/<path id="kvg:[^"]+-s(\d+)"[^>]*?\bd="([^"]+)"/g));
  if (!strokes.length || strokes.some((stroke, index) => Number(stroke[1]) !== index + 1)) {
    throw new Error(`Missing or out-of-order strokes for ${character}`);
  }
  return { id: `${script}-${reading}`, character, script, reading, strokes: strokes.map(stroke => stroke[2]) };
}

const characters = [];
for (const [script, kana] of Object.entries({ hiragana, katakana })) {
  if (kana.length !== readings.length) throw new Error(`Incomplete ${script} mapping`);
  const entries = Array.from(kana);
  for (let start = 0; start < entries.length; start += 12) {
    characters.push(...await Promise.all(entries.slice(start, start + 12).map(
      (character, index) => importCharacter(character, script, readings[start + index]),
    )));
  }
}

const destination = new URL('../src/characters.json', import.meta.url);
await writeFile(destination, JSON.stringify(characters, null, 2) + '\n');
console.log(`Imported ${characters.length} kana from KanjiVG.`);
