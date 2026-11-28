import { describe, expect, it } from 'vitest';
import { compileRule, compileRules, matchAll, matchAny, matchesRule, normalizeCard } from '../../src/core/matcher';
import type { MatchStrategy, Rule } from '../../src/core/types';

function rule(text: string, match: MatchStrategy = 'phrase', enabled = true): Rule {
  return { id: text, text, normalized: text.toLowerCase(), match, enabled };
}
function hit(text: string, match: MatchStrategy, haystack: string): boolean {
  const c = compileRule(rule(text, match));
  if (!c) throw new Error('rule did not compile');
  return matchesRule(c, normalizeCard({ title: haystack, channel: null }).title);
}

describe('matchesRule', () => {
  it('phrase: matches the consecutive phrase mid-title', () => {
    expect(hit('avengers doomsday', 'phrase', 'Marvel Avengers: Doomsday Theory')).toBe(true);
    expect(hit('Avengers Doomsday', 'phrase', 'What Happens in AVENGERS: DOOMSDAY?')).toBe(true);
  });
  it('phrase: no false positives', () => {
    expect(hit('avengers doomsday', 'phrase', 'Avengers Endgame Rewatch')).toBe(false);
    expect(hit('avengers doomsday', 'phrase', 'Doomsday Preppers Season 2')).toBe(false);
    expect(hit('avengers doomsday', 'phrase', 'Avengers Endgame, Doomsday')).toBe(false);
  });
  it('word vs substring (T5/T6)', () => {
    expect(hit('tesla', 'substring', 'Teslas on the Road')).toBe(true);
    expect(hit('tesla', 'word', 'Teslas on the Road')).toBe(false);
    expect(hit('tesla', 'word', 'tesla-coil demo')).toBe(true);
  });
  it('substring false positive is documented behaviour', () => {
    expect(hit('cat', 'substring', 'education')).toBe(true);
    expect(hit('cat', 'phrase', 'education')).toBe(false);
  });
  it('GTA VI variants collapse (T7)', () => {
    expect(hit('GTA VI', 'phrase', 'GTA-VI Trailer 2')).toBe(true);
  });
  it('matches the spaceless hashtag form as a whole token', () => {
    expect(hit('avengers doomsday', 'phrase', 'Magneto removes Dr. Doom’s mask #avengersdoomsday')).toBe(true);
    expect(hit('GTA VI', 'phrase', 'Trailer #GTAVI')).toBe(true);
    expect(hit('avengers doomsday', 'phrase', 'my avengersdoomsdayfan video')).toBe(false);
    expect(hit('avengers doomsday', 'substring', 'my avengersdoomsdayfan video')).toBe(true);
  });
  it('accents (T10)', () => {
    expect(hit('pokemon', 'phrase', 'Pokémon Review')).toBe(true);
  });
  it('treats rule text as plain text, never a regex', () => {
    expect(hit('a.b', 'substring', 'axb')).toBe(false); // "." is not a wildcard
    expect(hit('a|b', 'phrase', 'a')).toBe(false); // "|" is not alternation
    expect(compileRule(rule('.*'))).toBeNull(); // pure punctuation is an empty rule
  });
});

describe('compileRule(s)', () => {
  it('returns null for a rule that normalises to empty', () => {
    expect(compileRule(rule('!!!'))).toBeNull();
  });
  it('skips disabled rules', () => {
    expect(compileRules([rule('a'), rule('b', 'phrase', false)]).map((r) => r.needle)).toEqual(['a']);
  });
});

describe('matchAny / matchAll', () => {
  it('checks fields separately (no cross-field phrase)', () => {
    const c = compileRules([rule('tesla owners')]);
    expect(matchAny(c, normalizeCard({ title: 'My Tesla', channel: 'Owners Club' }))).toBeNull();
  });
  it('reports the matching field', () => {
    const c = compileRules([rule('marvel')]);
    const r = matchAny(c, normalizeCard({ title: 'Movie Review', channel: 'Marvel Entertainment' }));
    expect(r?.field).toBe('channel');
  });
  it('matchAll requires every rule', () => {
    const c = compileRules([rule('tesla'), rule('review')]);
    expect(matchAll(c, normalizeCard({ title: 'Tesla Review', channel: null }))).toBe(true);
    expect(matchAll(c, normalizeCard({ title: 'Tesla News', channel: null }))).toBe(false);
    expect(matchAll([], normalizeCard({ title: 'x', channel: null }))).toBe(false);
  });
  it('is fast: 200 rules x 100 cards', () => {
    const rules = compileRules(Array.from({ length: 200 }, (_, i) => rule(`keyword number ${i}`)));
    const cards = Array.from({ length: 100 }, (_, i) => normalizeCard({ title: `Some video title ${i}`, channel: 'Chan' }));
    const t0 = performance.now();
    for (const card of cards) matchAny(rules, card);
    expect(performance.now() - t0).toBeLessThan(50);
  });
});
