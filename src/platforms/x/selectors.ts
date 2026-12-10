/**
 * ALL X (twitter.com / x.com) specific strings live in this file.
 *
 * X publishes no DOM contract. The data-testid hooks below are steadier than class names but
 * are NOT guaranteed. Re-verify each in DevTools and update the date when they change.
 *
 * Last verified in DevTools: NOT YET (initial values from the development guide, Dec 2026).
 */
export const X_SELECTORS = {
  /** A post. */
  tweet: 'article[data-testid="tweet"]',
  /** Timeline row wrapper that holds one post; hidden as a whole so no empty padded row remains. */
  cell: '[data-testid="cellInnerDiv"]',
  /** Post text. The first match inside a post is the post's own text (quoted text comes later). */
  text: '[data-testid="tweetText"]',
  /** Display name and @handle. */
  user: '[data-testid="User-Name"]',
  /** Long-lived column that holds the timeline; the sidebar is outside it and is never touched. */
  feedRoot: ['[data-testid="primaryColumn"]', 'main'],
} as const;
