import type { CardText, Verdict } from '../../core/types';
import type { PlatformAdapter } from '../types';
import { applyCardVerdict, textOf } from '../shared/card-state';
import { onUrlChange } from '../shared/navigation';
import { IG_RESERVED_PATHS, IG_SELECTORS as S } from './selectors';

const HOSTS = new Set(['www.instagram.com', 'instagram.com']);
const PROFILE_HREF = /^\/([A-Za-z0-9._]+)\/?$/;

function isElement(node: unknown): node is Element {
  return typeof node === 'object' && node !== null && (node as Node).nodeType === 1;
}

function outermostCard(card: Element): Element {
  let current = card;
  let parent = current.parentElement?.closest(S.card) ?? null;
  while (parent) {
    current = parent;
    parent = current.parentElement?.closest(S.card) ?? null;
  }
  return current;
}

/** The account name: text of the first profile link in the header (or the card). */
function accountOf(card: Element): string {
  const scope = card.querySelector(S.header) ?? card;
  for (const link of Array.from(scope.querySelectorAll('a[href^="/"]'))) {
    const match = PROFILE_HREF.exec(link.getAttribute('href') ?? '');
    const first = match?.[1];
    if (!first || IG_RESERVED_PATHS.has(first.toLowerCase())) continue;
    const text = textOf(link);
    if (text !== '') return text;
  }
  return '';
}

/**
 * The caption: the longest text block that is not the header, a button, a comment list or a
 * link. Heuristic by design (no stable attribute exists); the account name is stripped if the
 * block starts with it.
 */
function captionOf(card: Element, account: string): string {
  let best = '';
  for (const el of Array.from(card.querySelectorAll(S.captionCandidates))) {
    if (el.closest(S.captionExclude)) continue;
    const text = textOf(el);
    if (text.length > best.length) best = text;
  }
  if (account !== '' && best.toLowerCase().startsWith(account.toLowerCase())) {
    best = best.slice(account.length).trim();
  }
  return best;
}

export const instagramAdapter: PlatformAdapter = {
  name: 'instagram',
  siteKey: 'instagram',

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
    return el.matches(S.card);
  },

  findCards(root) {
    const found = new Set<Element>();
    if (isElement(root)) {
      const containing = root.closest(S.card);
      if (containing) found.add(outermostCard(containing));
    }
    for (const card of Array.from(root.querySelectorAll(S.card))) found.add(outermostCard(card));
    return Array.from(found);
  },

  extract(card): CardText | null {
    const account = accountOf(card);
    const caption = captionOf(card, account);
    if (caption === '' && account === '') return null;
    return { title: caption, channel: account === '' ? null : account };
  },

  apply(card, verdict: Verdict) {
    applyCardVerdict(card, verdict, 'Show hidden post');
  },

  expectsCards(pathname) {
    return pathname === '/';
  },

  onNavigate: onUrlChange,
};
