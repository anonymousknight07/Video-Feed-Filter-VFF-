import { describe, expect, it } from 'vitest';
import { decide } from '../../src/core/decide';
import { compileRules } from '../../src/core/matcher';
import type { DecideContext, MatchStrategy, Rule } from '../../src/core/types';

function rules(...texts: string[]): Rule[] {
  return texts.map((text) => ({
    id: text,
    text,
    normalized: text.toLowerCase(),
    match: 'phrase' as MatchStrategy,
    enabled: true,
  }));
}

function ctx(overrides: Partial<DecideContext> = {}): DecideContext {
  return {
    mode: 'block',
    action: 'hide',
    pausedUntil: null,
    block: [],
    focus: [],
    exceptions: [],
    blockedChannels: [],
    allowedChannels: [],
    ...overrides,
  };
}

const NOW = 1_000_000;

describe('decide: priority order (guide Part 2.1)', () => {
  it('1. mode off shows everything', () => {
    const c = ctx({ mode: 'off', block: compileRules(rules('avengers doomsday')) });
    expect(decide(c, { title: 'Avengers Doomsday', channel: null }, NOW)).toBe('show');
  });

  it('1. paused shows everything; expired pause does not', () => {
    const c = ctx({ block: compileRules(rules('avengers doomsday')), pausedUntil: NOW + 1000 });
    expect(decide(c, { title: 'Avengers Doomsday', channel: null }, NOW)).toBe('show');
    expect(decide(c, { title: 'Avengers Doomsday', channel: null }, NOW + 1000)).toBe('hide');
  });

  it('2. unreadable card is shown, even in focus mode (T11)', () => {
    const c = ctx({ mode: 'focus', focus: compileRules(rules('tesla')) });
    expect(decide(c, null, NOW)).toBe('show');
    expect(decide(c, { title: '', channel: null }, NOW)).toBe('show');
    expect(decide(c, { title: '  ', channel: '' }, NOW)).toBe('show');
    expect(decide(c, { title: '!!!', channel: null }, NOW)).toBe('show');
  });

  it('3. exceptions win over blocks', () => {
    const c = ctx({
      block: compileRules(rules('avengers doomsday')),
      exceptions: compileRules(rules('marvel entertainment')),
    });
    expect(decide(c, { title: 'Avengers Doomsday Trailer', channel: 'Marvel Entertainment' }, NOW)).toBe('show');
    expect(decide(c, { title: 'Avengers Doomsday Theory', channel: 'Random Guy' }, NOW)).toBe('hide');
  });

  it('4. channel block', () => {
    const c = ctx({ blockedChannels: ['spoiler channel'] });
    expect(decide(c, { title: 'Hello', channel: 'Spoiler Channel' }, NOW)).toBe('hide');
    expect(decide(c, { title: 'Hello', channel: 'Other' }, NOW)).toBe('show');
  });

  it('5. keyword block returns the chosen action', () => {
    const block = compileRules(rules('avengers doomsday'));
    expect(decide(ctx({ block, action: 'hide' }), { title: 'Avengers Doomsday', channel: null }, NOW)).toBe('hide');
    expect(decide(ctx({ block, action: 'blur' }), { title: 'Avengers Doomsday', channel: null }, NOW)).toBe('blur');
    expect(decide(ctx({ block }), { title: 'Avengers Endgame Rewatch', channel: null }, NOW)).toBe('show');
  });

  it('5. block mode with an empty list hides nothing', () => {
    expect(decide(ctx(), { title: 'Anything', channel: 'Anyone' }, NOW)).toBe('show');
  });

  it('6. focus with empty list never blanks the feed (T14)', () => {
    const c = ctx({ mode: 'focus' });
    expect(decide(c, { title: 'Easy Pasta Recipes', channel: 'Kitchen' }, NOW)).toBe('show');
  });

  it('7. focus shows matches and hides the rest (T12, T13)', () => {
    const c = ctx({ mode: 'focus', focus: compileRules(rules('tesla', 'elon musk')) });
    expect(decide(c, { title: 'Elon Musk Interview', channel: null }, NOW)).toBe('show');
    expect(decide(c, { title: 'Easy Pasta Recipes', channel: 'Kitchen Basics' }, NOW)).toBe('hide');
  });

  it('7. focus matches on channel name', () => {
    const c = ctx({ mode: 'focus', focus: compileRules(rules('tesla')) });
    expect(decide(c, { title: 'Weekend Vlog', channel: 'Tesla Owners Club' }, NOW)).toBe('show');
  });

  it('7. focus channel allowlist', () => {
    const c = ctx({ mode: 'focus', allowedChannels: ['kitchen basics'] });
    expect(decide(c, { title: 'Pasta', channel: 'Kitchen Basics' }, NOW)).toBe('show');
    expect(decide(c, { title: 'Pasta', channel: 'Other' }, NOW)).toBe('hide');
  });

  it('T15: phrase strategy hides "vehicle" for rule "electric vehicles"', () => {
    const c = ctx({ mode: 'focus', focus: compileRules(rules('electric vehicles')) });
    expect(decide(c, { title: 'Best Electric Vehicle Deals', channel: null }, NOW)).toBe('hide');
  });

  it('T9: block matches the channel field', () => {
    const c = ctx({ block: compileRules(rules('marvel')) });
    expect(decide(c, { title: 'Movie Review', channel: 'Marvel Entertainment' }, NOW)).toBe('hide');
  });

  it('guide Part 1.2 example table', () => {
    const c = ctx({ block: compileRules(rules('Avengers Doomsday')) });
    const hidden = [
      'Avengers Doomsday Official Trailer',
      'Avengers Doomsday Leaked Footage',
      'Marvel Avengers Doomsday Theory',
      'What Happens in AVENGERS: DOOMSDAY?',
    ];
    const shown = ['Avengers Endgame Rewatch', 'Doomsday Preppers Season 2'];
    for (const title of hidden) expect(decide(c, { title, channel: null }, NOW)).toBe('hide');
    for (const title of shown) expect(decide(c, { title, channel: null }, NOW)).toBe('show');
  });
});
