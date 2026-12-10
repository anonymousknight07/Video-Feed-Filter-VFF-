import { describe, expect, it } from 'vitest';
import { buildContext } from '../../src/content/context';
import { DEFAULTS } from '../../src/storage/defaults';
import { sanitizeSettings } from '../../src/storage/schema';

const base = sanitizeSettings({
  ...DEFAULTS,
  mode: 'block',
  blockRules: [{ id: '1', text: 'Avengers Doomsday', match: 'phrase', enabled: true }],
});

describe('buildContext per site', () => {
  it('compiles rules for a site that is on', () => {
    expect(buildContext(base, 'x').mode).toBe('block');
    expect(buildContext(base, 'x').block).toHaveLength(1);
  });

  it('treats a switched-off site as mode off, so nothing is hidden there', () => {
    const off = { ...base, sites: { ...base.sites, instagram: false } };
    expect(buildContext(off, 'instagram').mode).toBe('off');
    expect(buildContext(off, 'instagram').block).toHaveLength(0);
    expect(buildContext(off, 'x').mode).toBe('block');
  });
});
