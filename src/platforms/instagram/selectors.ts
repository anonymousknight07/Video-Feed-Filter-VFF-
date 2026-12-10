/**
 * ALL Instagram specific strings live in this file.
 *
 * Instagram uses generated class names that change often, so nothing here depends on them:
 * only element names, a few attributes, and URL shapes. Everything is UNVERIFIED until you
 * check it in DevTools on a signed-in feed (guide Part 19A, Phase 14).
 *
 * Last verified in DevTools: NOT YET (initial values from the development guide, Dec 2026).
 */
export const IG_SELECTORS = {
  /** One feed post or post page. */
  card: 'article',
  /** The post header, which holds the account link. */
  header: 'header',
  /** Elements that may hold the caption text. */
  captionCandidates: 'h1, span[dir="auto"]',
  /** A caption candidate inside any of these is not the caption (buttons, comments, links, times). */
  captionExclude: 'header, button, [role="button"], ul, time, a',
  /** Long-lived container for the feed. */
  feedRoot: ['main'],
} as const;

/** Profile links look like /username/ ; these first path parts are site sections, not accounts. */
export const IG_RESERVED_PATHS = new Set([
  'explore',
  'reels',
  'reel',
  'p',
  'tv',
  'stories',
  'direct',
  'accounts',
  'about',
  'legal',
  'web',
]);
