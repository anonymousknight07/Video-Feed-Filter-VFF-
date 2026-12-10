import type { CardText, Verdict } from '../../core/types';
import type { PlatformAdapter } from '../types';
import { applyCardVerdict } from '../shared/card-state';
import { onNavigate } from './navigation';
import { CARD_SELECTOR, SELECTORS } from './selectors';

function isElement(node: Node): node is Element {
  return node.nodeType === 1;
}

/** Text of the first selector that yields something readable. Reads only inside `card`. */
function firstText(card: Element, selectors: readonly string[]): string | null {
  for (const selector of selectors) {
    const el = card.querySelector(selector);
    if (!el) continue;
    const text =
      (el.textContent ?? '').replace(/\s+/g, ' ').trim() ||
      el.getAttribute('title')?.trim() ||
      el.getAttribute('aria-label')?.trim();
    if (text) return text;
  }
  return null;
}

/** Cards can nest (e.g. a lockup inside a grid item). Always act on the outermost one. */
function outermostCard(card: Element): Element {
  let current = card;
  let parent = current.parentElement?.closest(CARD_SELECTOR) ?? null;
  while (parent) {
    current = parent;
    parent = current.parentElement?.closest(CARD_SELECTOR) ?? null;
  }
  return current;
}

export const youtubeAdapter: PlatformAdapter = {
  name: 'youtube',
  siteKey: 'youtube',

  matches(url) {
    return url.hostname === 'www.youtube.com' || url.hostname === 'm.youtube.com';
  },

  getFeedRoot() {
    for (const selector of SELECTORS.feedRoot) {
      const el = document.querySelector(selector);
      if (el) return el;
    }
    return null;
  },

  isCard(el) {
    return el.matches(CARD_SELECTOR);
  },

  findCards(root) {
    const found = new Set<Element>();
    if ('closest' in root && isElement(root as Node)) {
      const containing = (root as Element).closest(CARD_SELECTOR);
      if (containing) found.add(outermostCard(containing));
    }
    for (const card of Array.from(root.querySelectorAll(CARD_SELECTOR))) {
      found.add(outermostCard(card));
    }
    return Array.from(found);
  },

  extract(card): CardText | null {
    const title = firstText(card, SELECTORS.title);
    const channel = firstText(card, SELECTORS.channel);
    if (title === null && channel === null) return null;
    return { title: title ?? '', channel };
  },

  apply(card, verdict: Verdict) {
    applyCardVerdict(card, verdict, 'Show hidden video');
  },

  expectsCards(pathname) {
    return pathname === '/' || pathname === '/results' || pathname === '/watch' || pathname.startsWith('/feed/');
  },

  findWatchPlayer() {
    if (location.pathname !== '/watch') return null;
    for (const selector of SELECTORS.watchPlayer) {
      const el = document.querySelector(selector);
      if (el) return el;
    }
    return null;
  },

  extractWatch(): CardText | null {
    if (location.pathname !== '/watch') return null;
    const root = document.documentElement;
    const title = firstText(root, SELECTORS.watchTitle);
    const channel = firstText(root, SELECTORS.watchChannel);
    if (title === null && channel === null) return null;
    return { title: title ?? '', channel };
  },

  onNavigate,
};
