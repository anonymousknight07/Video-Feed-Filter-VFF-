// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { youtubeAdapter as adapter } from '../../../src/platforms/youtube/adapter';

function fixture(name: string): string {
  return readFileSync(join(__dirname, 'fixtures', name), 'utf8');
}
function mount(...names: string[]): HTMLElement {
  document.body.innerHTML = names.map(fixture).join('\n'); // trusted, our own fixture files
  return document.body;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('youtube adapter: extract', () => {
  it('home card: title and channel (no duplicated tooltip text)', () => {
    const body = mount('home-card.html');
    const card = adapter.findCards(body)[0]!;
    expect(adapter.extract(card)).toEqual({
      title: 'Avengers Doomsday Official Trailer',
      channel: 'Marvel Entertainment',
    });
  });

  it('search card', () => {
    const card = adapter.findCards(mount('search-card.html'))[0]!;
    expect(adapter.extract(card)).toEqual({ title: 'Tesla Cybertruck Long-Term Review', channel: 'Car Reviews' });
  });

  it('lockup card: channel is the first metadata row, not the view count', () => {
    const card = adapter.findCards(mount('lockup-card.html'))[0]!;
    expect(adapter.extract(card)).toEqual({ title: 'GTA-VI Trailer 2', channel: 'Rockstar Fans' });
  });

  it('community post: body text is the title, author is the channel', () => {
    const cards = adapter.findCards(mount('post-card.html'));
    expect(cards).toHaveLength(1);
    expect(adapter.extract(cards[0]!)).toEqual({
      title: 'Denis Villeneuve was deeply disappointed by AVENGERS: DOOMSDAY sharing a release date',
      channel: 'Movie Fan',
    });
  });

  it('card without a channel returns channel: null', () => {
    const card = adapter.findCards(mount('no-channel-card.html'))[0]!;
    expect(adapter.extract(card)).toEqual({ title: 'Weekend Vlog', channel: null });
  });

  it('card with nothing readable returns null', () => {
    const card = adapter.findCards(mount('empty-title-card.html'))[0]!;
    expect(adapter.extract(card)).toBeNull();
  });

  it('falls back to the title attribute when text is empty', () => {
    document.body.innerHTML = `<ytd-video-renderer><a id="video-title" title="From Attribute"></a></ytd-video-renderer>`;
    const card = adapter.findCards(document.body)[0]!;
    expect(adapter.extract(card)?.title).toBe('From Attribute');
  });
});

describe('youtube adapter: findCards', () => {
  it('finds every card in a multi-card container', () => {
    const body = mount('home-card.html', 'search-card.html', 'no-channel-card.html');
    expect(adapter.findCards(body)).toHaveLength(3);
  });

  it('returns only the outermost card for nested markup', () => {
    const cards = adapter.findCards(mount('lockup-card.html'));
    expect(cards).toHaveLength(1);
    expect(cards[0]!.tagName.toLowerCase()).toBe('ytd-rich-item-renderer');
  });

  it('resolves a card from an inner added node', () => {
    mount('home-card.html');
    const inner = document.querySelector('#video-title')!;
    const cards = adapter.findCards(inner);
    expect(cards).toHaveLength(1);
    expect(cards[0]!.tagName.toLowerCase()).toBe('ytd-rich-item-renderer');
  });

  it('isCard recognises card tags only', () => {
    mount('home-card.html');
    expect(adapter.isCard(document.querySelector('ytd-rich-item-renderer')!)).toBe(true);
    expect(adapter.isCard(document.querySelector('#content')!)).toBe(false);
  });

  it('matches only www.youtube.com', () => {
    expect(adapter.matches({ hostname: 'www.youtube.com' })).toBe(true);
    expect(adapter.matches({ hostname: 'example.com' })).toBe(false);
  });
});

describe('youtube adapter: apply', () => {
  it('hide sets and show clears the state', () => {
    const card = adapter.findCards(mount('home-card.html'))[0]!;
    adapter.apply(card, 'hide');
    expect(card.getAttribute('data-vff-state')).toBe('hide');
    adapter.apply(card, 'show');
    expect(card.hasAttribute('data-vff-state')).toBe(false);
  });

  it('blur adds one reveal button and makes content inert', () => {
    const card = adapter.findCards(mount('home-card.html'))[0]!;
    adapter.apply(card, 'blur');
    adapter.apply(card, 'blur');
    expect(card.getAttribute('data-vff-state')).toBe('blur');
    expect(card.querySelectorAll('[data-vff-ui]')).toHaveLength(1);
    expect(card.querySelector('#content')!.hasAttribute('inert')).toBe(true);
  });

  it('reveal button reveals without navigating and removes itself', () => {
    const card = adapter.findCards(mount('home-card.html'))[0]!;
    adapter.apply(card, 'blur');
    const button = card.querySelector<HTMLButtonElement>('[data-vff-ui]')!;
    let bubbled = false;
    document.body.addEventListener('click', () => (bubbled = true));
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    button.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(bubbled).toBe(false);
    expect((card as HTMLElement).dataset.vffRevealed).toBe('1');
    expect(card.querySelector('[data-vff-ui]')).toBeNull();
    expect(card.querySelector('#content')!.hasAttribute('inert')).toBe(false);
    adapter.apply(card, 'blur'); // revealed stays revealed
    expect(card.querySelector('[data-vff-ui]')).toBeNull();
  });

  it('show removes every leftover attribute and element', () => {
    const body = mount('home-card.html');
    const card = adapter.findCards(body)[0]!;
    adapter.apply(card, 'blur');
    adapter.apply(card, 'show');
    expect(body.querySelectorAll('[data-vff-state],[data-vff-ui],[inert],[data-vff-inert],[data-vff-revealed]')).toHaveLength(0);
  });

  it('hide after blur cleans up the blur UI', () => {
    const card = adapter.findCards(mount('home-card.html'))[0]!;
    adapter.apply(card, 'blur');
    adapter.apply(card, 'hide');
    expect(card.querySelector('[data-vff-ui]')).toBeNull();
    expect(card.querySelector('[inert]')).toBeNull();
  });
});
