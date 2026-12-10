// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { xAdapter as adapter } from '../../../src/platforms/x/adapter';

function mount(...names: string[]): HTMLElement {
  document.body.innerHTML = names.map((n) => readFileSync(join(__dirname, 'fixtures', n), 'utf8')).join('\n'); // our own fixtures
  return document.body;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('x adapter', () => {
  it('matches x.com and twitter.com only', () => {
    expect(adapter.matches({ hostname: 'x.com' })).toBe(true);
    expect(adapter.matches({ hostname: 'twitter.com' })).toBe(true);
    expect(adapter.matches({ hostname: 'example.com' })).toBe(false);
  });

  it('the card is the timeline row wrapper and extract reads text and account', () => {
    const cards = adapter.findCards(mount('tweet-cell.html'));
    expect(cards).toHaveLength(1);
    expect(cards[0]!.getAttribute('data-testid')).toBe('cellInnerDiv');
    expect(adapter.extract(cards[0]!)).toEqual({
      title: 'Avengers: Doomsday trailer breakdown #Marvel',
      channel: 'Marvel Updates@marvelupdates·2h',
    });
  });

  it('image-only post: empty text, account kept', () => {
    const card = adapter.findCards(mount('image-only-cell.html'))[0]!;
    expect(adapter.extract(card)).toEqual({ title: '', channel: 'Sunset Pics@sunsets' });
  });

  it('quote post: the outer text wins over the quoted text', () => {
    const card = adapter.findCards(mount('quote-cell.html'))[0]!;
    expect(adapter.extract(card)?.title).toBe('Great drive this weekend');
  });

  it('rows without a post (who to follow) are not cards', () => {
    expect(adapter.findCards(mount('who-to-follow-cell.html'))).toHaveLength(0);
  });

  it('finds the card from a node added inside it', () => {
    const body = mount('tweet-cell.html');
    const inner = body.querySelector('[data-testid="tweetText"]')!;
    expect(adapter.findCards(inner)).toHaveLength(1);
  });

  it('apply hides, blurs with a Show button, and restores', () => {
    const card = adapter.findCards(mount('tweet-cell.html'))[0]! as HTMLElement;
    adapter.apply(card, 'hide');
    expect(card.dataset.vffState).toBe('hide');
    adapter.apply(card, 'blur');
    expect(card.dataset.vffState).toBe('blur');
    const button = card.querySelector<HTMLButtonElement>('[data-vff-ui]')!;
    expect(button).not.toBeNull();
    button.click();
    expect(card.dataset.vffRevealed).toBe('1');
    expect(card.querySelector('[data-vff-ui]')).toBeNull();
    adapter.apply(card, 'show');
    expect(card.dataset.vffState).toBeUndefined();
  });
});
