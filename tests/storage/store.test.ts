import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../../src/shared/constants';
import { DEFAULTS } from '../../src/storage/defaults';
import { sanitizeSettings } from '../../src/storage/schema';
import {
  addChannel,
  removeChannel,
  addRule,
  getSettings,
  initializeOnInstall,
  removeRule,
  restoreRule,
  runMigration,
  setMatchStrategy,
  subscribe,
  updateSettings,
} from '../../src/storage/store';
import { installFakeChrome, type FakeChrome } from '../helpers/fakeChrome';

let fake: FakeChrome;
beforeEach(() => {
  fake = installFakeChrome();
});

describe('store', () => {
  it('returns defaults on empty storage', async () => {
    expect(await getSettings()).toEqual(DEFAULTS);
  });

  it('adds then reads a rule, bumping rulesVersion', async () => {
    const r = await addRule('block', '  Avengers   Doomsday ');
    expect(r.ok).toBe(true);
    const s = await getSettings();
    expect(s.blockRules).toHaveLength(1);
    expect(s.blockRules[0]?.text).toBe('Avengers   Doomsday');
    expect(s.blockRules[0]?.normalized).toBe('avengers doomsday');
    expect(s.rulesVersion).toBe(1);
  });

  it('rejects duplicates after normalisation (FR-3)', async () => {
    await addRule('block', 'GTA VI');
    for (const dup of ['gta  vi', 'GTA-VI', 'Gta vi!']) {
      expect(await addRule('block', dup)).toEqual({ ok: false, reason: 'duplicate' });
    }
    expect((await getSettings()).blockRules).toHaveLength(1);
  });

  it('keeps block and focus lists separate', async () => {
    await addRule('block', 'tesla');
    expect((await addRule('focus', 'tesla')).ok).toBe(true);
    const s = await getSettings();
    expect(s.blockRules).toHaveLength(1);
    expect(s.focusRules).toHaveLength(1);
  });

  it('rejects empty and over-long input', async () => {
    expect(await addRule('block', '   ')).toEqual({ ok: false, reason: 'empty' });
    expect(await addRule('block', '!!!')).toEqual({ ok: false, reason: 'empty' });
    expect(await addRule('block', 'a'.repeat(201))).toEqual({ ok: false, reason: 'too_long' });
  });

  it('removes a rule and restores it at its old index (undo)', async () => {
    await addRule('block', 'one');
    await addRule('block', 'two');
    await addRule('block', 'three'); // list order: three, two, one
    const before = (await getSettings()).blockRules;
    const two = before[1];
    if (!two) throw new Error('missing rule');
    await removeRule('block', two.id);
    expect((await getSettings()).blockRules.map((r) => r.text)).toEqual(['three', 'one']);
    await restoreRule('block', two, 1);
    expect((await getSettings()).blockRules.map((r) => r.text)).toEqual(['three', 'two', 'one']);
  });

  it('setMatchStrategy applies to existing rules too', async () => {
    await addRule('block', 'tesla');
    await setMatchStrategy('substring');
    const s = await getSettings();
    expect(s.defaultMatch).toBe('substring');
    expect(s.blockRules[0]?.match).toBe('substring');
  });

  it('new rules use the default match strategy', async () => {
    await setMatchStrategy('word');
    await addRule('block', 'tesla');
    expect((await getSettings()).blockRules[0]?.match).toBe('word');
  });

  it('subscribe receives the new value, ignores other keys, and can unsubscribe', async () => {
    const cb = vi.fn();
    const off = subscribe(cb);
    await updateSettings({ mode: 'focus' });
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb.mock.calls[0]?.[0].mode).toBe('focus');
    await fake.listeners.values().next().value?.({ other: { newValue: 1 } }, 'local');
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    await updateSettings({ mode: 'block' });
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('falls back to defaults for a corrupted stored value', async () => {
    fake.data[STORAGE_KEY] = 'garbage';
    expect(await getSettings()).toEqual(DEFAULTS);
    fake.data[STORAGE_KEY] = { mode: 'nonsense', action: 42, blockRules: 'x', enabled: 'yes', rulesVersion: -3 };
    expect(await getSettings()).toEqual(DEFAULTS);
  });

  it('drops invalid rules but keeps valid ones', () => {
    const s = sanitizeSettings({
      blockRules: [
        { id: 'a', text: 'Good', match: 'bogus', enabled: false },
        { id: '', text: 'no id' },
        { id: 'c', text: 123 },
        { id: 'd', text: '!!!' },
        { id: 'e', text: 'good' }, // duplicate after normalisation
        null,
      ],
    });
    expect(s.blockRules).toHaveLength(1);
    expect(s.blockRules[0]).toMatchObject({ id: 'a', normalized: 'good', match: 'phrase', enabled: false });
  });
});

describe('blocked channels', () => {
  it('adds, dedupes (normalised) and removes channels', async () => {
    expect((await addChannel('  ONE   Media ')).ok).toBe(true);
    expect(await addChannel('one media')).toEqual({ ok: false, reason: 'duplicate' });
    expect(await addChannel('   ')).toEqual({ ok: false, reason: 'empty' });
    await addChannel('T-Series');
    expect((await getSettings()).blockedChannels).toEqual(['T-Series', 'ONE Media']);
    await removeChannel('ONE Media');
    expect((await getSettings()).blockedChannels).toEqual(['T-Series']);
  });

  it('drops empty and duplicate channel entries from stored data', () => {
    const s = sanitizeSettings({ blockedChannels: ['A', 'a', '!!!', 7, 'B'] });
    expect(s.blockedChannels).toEqual(['A', 'B']);
  });
});

describe('install and migration', () => {
  it('writes defaults on install only when storage is empty', async () => {
    await initializeOnInstall();
    expect(fake.data[STORAGE_KEY]).toEqual(DEFAULTS);
    await addRule('block', 'keep me');
    await initializeOnInstall();
    expect((await getSettings()).blockRules).toHaveLength(1);
  });

  it('migrates an older stored shape without losing rules', async () => {
    fake.data[STORAGE_KEY] = {
      mode: 'block',
      action: 'blur',
      blockRules: [{ id: '1', text: 'Avengers Doomsday', normalized: 'avengers doomsday', match: 'phrase', enabled: true }],
      focusRules: [],
      rulesVersion: 7,
    };
    await runMigration();
    const s = await getSettings();
    expect(s.schemaVersion).toBe(2);
    expect(s.enabled).toBe(true);
    expect(s.mode).toBe('block');
    expect(s.blockRules).toHaveLength(1);
    expect(s.rulesVersion).toBe(7);
  });
});

describe('per-site switches (schema 2)', () => {
  it('defaults every site to on', async () => {
    expect((await getSettings()).sites).toEqual({ youtube: true, instagram: true, x: true });
  });

  it('migrates a version 1 object: sites on, rules untouched', async () => {
    fake.data[STORAGE_KEY] = { schemaVersion: 1, enabled: true, mode: 'block', blockRules: [], focusRules: [], rulesVersion: 3 };
    await runMigration();
    const s = await getSettings();
    expect(s.schemaVersion).toBe(2);
    expect(s.sites).toEqual({ youtube: true, instagram: true, x: true });
    expect(s.rulesVersion).toBe(3);
  });

  it('keeps a switched-off site and repairs a bad value to on', () => {
    const s = sanitizeSettings({ sites: { youtube: false, instagram: 'no' } });
    expect(s.sites).toEqual({ youtube: false, instagram: true, x: true });
  });
});
