import type { CardText, Verdict } from '../../core/types';
import type { PlatformAdapter } from '../types';
import { applyCardVerdict, textOf } from '../shared/card-state';
import { onUrlChange } from '../shared/navigation';
import { X_SELECTORS as S } from './selectors';

const HOSTS = new Set(['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com']);

function isElement(node: unknown): node is Element {
  return typeof node === 'object' && node !== null && (node as Node).nodeType === 1;
}

/**
 * The card is the timeline row wrapper when there is one (so hiding leaves no empty row),
 * otherwise the post itself (modals, hover cards, embedded posts).
 */
function cardFor(tweet: Element): Element {
  return tweet.closest(S.cell) ?? tweet;
}

export const xAdapter: PlatformAdapter = {
  name: 'x',
  siteKey: 'x',

  matches(url) {
    return HOSTS.has(url.hostname);
  },

  getFeedRoot() {
    for (const selector of S.feedRoot) {
      const el = document.querySelector(selector);
      if (el) return el;
    }
    return null;
  },

  isCard(el) {
    return el.matches(S.tweet) || (el.matches(S.cell) && el.querySelector(S.tweet) !== null);
  },

  findCards(root) {
    const found = new Set<Element>();
    if (isElement(root)) {
      const tweet = root.closest(S.tweet);
      if (tweet) found.add(cardFor(tweet));
      const cell = root.closest(S.cell);
      if (cell?.querySelector(S.tweet)) found.add(cell);
    }
    for (const tweet of Array.from(root.querySelectorAll(S.tweet))) found.add(cardFor(tweet));
    return Array.from(found);
  },

  extract(card): CardText | null {
    const tweet = card.matches(S.tweet) ? card : card.querySelector(S.tweet);
    if (!tweet) return null;
    const title = textOf(tweet.querySelector(S.text));
    const user = textOf(tweet.querySelector(S.user));
    if (title === '' && user === '') return null;
    return { title, channel: user === '' ? null : user };
  },

  apply(card, verdict: Verdict) {
    applyCardVerdict(card, verdict, 'Show hidden post');
  },

  expectsCards(pathname) {
    return pathname === '/home' || pathname === '/search' || /^\/[^/]+\/status\//.test(pathname);
  },

  onNavigate: onUrlChange,
};
