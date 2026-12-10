// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { instagramAdapter as adapter } from '../../../src/platforms/instagram/adapter';

function mount(...names: string[]): HTMLElement {
  document.body.innerHTML = names.map((n) => readFileSync(join(__dirname, 'fixtures', n), 'utf8')).join('\n'); // our own fixtures
  return document.body;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('instagram adapter', () => {
  it('matches instagram.com only', () => {
    expect(adapter.matches({ hostname: 'www.instagram.com' })).toBe(true);
    expect(adapter.matches({ hostname: 'instagram.com' })).toBe(true);
    expect(adapter.matches({ hostname: 'x.com' })).toBe(false);
  });

  it('extracts the account and the caption (account name stripped, hashtags kept)', () => {
    const card = adapter.findCards(mount('feed-post.html'))[0]!;
    expect(adapter.extract(card)).toEqual({
      title: 'Avengers Doomsday set photos #doomsday',
      channel: 'marvelfans',
    });
  });

  it('does not take the location link or the Follow button as the account', () => {
    const card = adapter.findCards(mount('feed-post.html'))[0]!;
    expect(adapter.extract(card)?.channel).toBe('marvelfans');
  });

  it('a post without a caption still has an account', () => {
    const card = adapter.findCards(mount('no-caption-post.html'))[0]!;
    expect(adapter.extract(card)).toEqual({ title: '', channel: 'sunsets' });
  });

  it('finds the card from a node added inside it', () => {
    const body = mount('feed-post.html');
    expect(adapter.findCards(body.querySelector('img')!)).toHaveLength(1);
  });

  it('apply blurs with a Show button, and restores', () => {
    const card = adapter.findCards(mount('feed-post.html'))[0]! as HTMLElement;
    adapter.apply(card, 'blur');
    expect(card.dataset.vffState).toBe('blur');
    expect(card.querySelector('[data-vff-ui]')).not.toBeNull();
    adapter.apply(card, 'show');
    expect(card.dataset.vffState).toBeUndefined();
    expect(card.querySelector('[data-vff-ui]')).toBeNull();
  });
});
