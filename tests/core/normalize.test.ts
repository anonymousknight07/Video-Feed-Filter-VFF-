import { describe, expect, it } from 'vitest';
import { normalize } from '../../src/core/normalize';

const cases: [string, string][] = [
  ['Avengers: Doomsday', 'avengers doomsday'],
  ['  AVENGERS   DOOMSDAY  ', 'avengers doomsday'],
  ['GTA-VI', 'gta vi'],
  ['gta  vi', 'gta vi'],
  ['Pokémon', 'pokemon'],
  ['ＴＥＳＬＡ', 'tesla'],
  ["Elon's   Musk?", 'elons musk'],
  ['Elon’s Musk', 'elons musk'],
  ['What Happens in AVENGERS: DOOMSDAY?', 'what happens in avengers doomsday'],
  ['Stranger Things Season 5!!!', 'stranger things season 5'],
  ['', ''],
  ['   ', ''],
  ['!!!', ''],
  ['東京 タワー', '東京 タワー'],
];

describe('normalize', () => {
  it.each(cases)('%j -> %j', (input, expected) => {
    expect(normalize(input)).toBe(expected);
  });

  it('is idempotent', () => {
    for (const [input] of cases) expect(normalize(normalize(input))).toBe(normalize(input));
  });
});
