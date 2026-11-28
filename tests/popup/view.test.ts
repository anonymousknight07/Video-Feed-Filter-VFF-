import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/storage/defaults';
import { sanitizeSettings, type Settings } from '../../src/storage/schema';
import { activeKind, statusFor } from '../../src/popup/view';
import { isChannelResponse, isMessage, isStatusResponse } from '../../src/shared/messages';

const rule = (t: string) => ({ id: t, text: t, normalized: t, match: 'phrase' as const, enabled: true });
const s = (p: Partial<Settings>) => sanitizeSettings({ ...DEFAULTS, ...p });

describe('popup status line', () => {
  it('off', () => {
    expect(statusFor(s({}), null)).toEqual({ text: 'Filtering off.', dot: 'off' });
    expect(statusFor(s({ enabled: false, mode: 'block' }), null).dot).toBe('off');
  });
  it('block mode with count and hidden', () => {
    const v = statusFor(s({ mode: 'block', blockRules: [rule('a'), rule('b'), rule('c')] }), 12);
    expect(v).toEqual({ text: 'Block Mode on · 3 keywords · 12 hidden', dot: 'on' });
    expect(statusFor(s({ mode: 'block', blockRules: [rule('a')] }), null).text).toBe('Block Mode on · 1 keyword');
  });
  it('mentions blocked channels', () => {
    expect(statusFor(s({ mode: 'block', blockedChannels: ['A', 'B'] }), null).text).toBe(
      'Block Mode on · 0 keywords · 2 channels',
    );
  });
  it('focus with no topics warns (T14)', () => {
    const v = statusFor(s({ mode: 'focus' }), null);
    expect(v.dot).toBe('warn');
    expect(v.text).toContain('no topics');
  });
  it('focus with topics', () => {
    expect(statusFor(s({ mode: 'focus', focusRules: [rule('a'), rule('b')] }), 4).text).toBe(
      'Focus Mode on · showing 2 topics · 4 hidden',
    );
  });
  it('edits the focus list only in focus mode', () => {
    expect(activeKind(s({ mode: 'focus' }))).toBe('focus');
    expect(activeKind(s({ mode: 'block' }))).toBe('block');
    expect(activeKind(s({ mode: 'off' }))).toBe('block');
  });
});

describe('message validation', () => {
  it('accepts only known shapes', () => {
    expect(isMessage({ type: 'VFF_GET_STATUS' })).toBe(true);
    expect(isMessage({ type: 'VFF_GET_CHANNEL' })).toBe(true);
    expect(isChannelResponse({ type: 'VFF_CHANNEL', channel: null })).toBe(true);
    expect(isChannelResponse({ type: 'VFF_CHANNEL', channel: 5 })).toBe(false);
    for (const bad of [null, undefined, 'x', 1, {}, { type: 'OTHER' }, []]) expect(isMessage(bad)).toBe(false);
    expect(isStatusResponse({ type: 'VFF_STATUS', hidden: 3 })).toBe(true);
    expect(isStatusResponse({ type: 'VFF_STATUS', hidden: '3' })).toBe(false);
    expect(isStatusResponse({ type: 'VFF_STATUS', hidden: NaN })).toBe(false);
  });
});
