/**
 * ALL YouTube-specific strings live in this file.
 *
 * YouTube publishes no DOM contract. Everything below is a hypothesis taken from markup seen
 * at various times; each entry MUST be re-verified in DevTools (guide Phase 6) and the date
 * updated. When the health check warns "no cards found", fix this file and the fixtures.
 *
 * Last verified in DevTools: NOT YET (initial values from the development guide, Nov 2026).
 */
export const SELECTORS = {
  /** Video cards. Several markup generations coexist, so this is a list. */
  card: [
    'ytd-rich-item-renderer', // home grid
    'ytd-video-renderer', // search results
    'ytd-compact-video-renderer', // watch-page sidebar
    'ytd-grid-video-renderer', // subscriptions / channel grids
    'yt-lockup-view-model', // newer lockup layout
    'ytd-post-renderer', // community posts ("Latest YouTube posts" shelf) - UNVERIFIED
    'ytd-backstage-post-thread-renderer', // posts on a channel's Posts tab - UNVERIFIED
    // m.youtube.com (mobile web) - UNVERIFIED guesses
    'ytm-rich-item-renderer',
    'ytm-video-with-context-renderer',
    'ytm-compact-video-renderer',
  ],
  /** Tried in order; the first element with readable text wins. */
  title: [
    '[id="video-title"]', // attribute form: ids repeat on every card, and #id scoping is unreliable
    '.yt-lockup-metadata-view-model-wiz__title',
    'yt-lockup-metadata-view-model h3',
    "a[href*='/watch'][title]",
    "a[href*='/watch'][aria-label]",
    '[id="home-content-text"]', // community post body (unverified)
    '[id="content-text"]',
    '.media-item-headline', // mobile (unverified)
    '.compact-media-item-headline',
    'ytm-media-item h3',
  ],
  /** Specific sub-elements first: ytd-channel-name also holds a duplicate tooltip text. */
  channel: [
    '[id="author-text"]', // community post author (unverified)
    'ytd-channel-name yt-formatted-string a',
    'ytd-channel-name [id="text"]',
    'ytd-channel-name a',
    'ytd-channel-name',
    '.yt-content-metadata-view-model-wiz__metadata-text',
    "a[href^='/@']",
    'ytm-badge-and-byline-renderer .yt-core-attributed-string', // mobile (unverified)
    'ytm-badge-and-byline-renderer',
  ],
  /** The video page's main player, title and channel (UNVERIFIED). */
  watchPlayer: ['ytd-player', '#player'],
  watchTitle: ['ytd-watch-metadata h1', 'h1.ytd-watch-metadata', '#above-the-fold #title h1'],
  watchChannel: [
    'ytd-watch-metadata ytd-channel-name a',
    'ytd-watch-metadata ytd-channel-name',
    '#owner ytd-channel-name a',
  ],
  /** Long-lived page container; the observer attaches here. */
  feedRoot: ['ytd-page-manager', 'ytm-app'],
} as const;

export const CARD_SELECTOR = SELECTORS.card.join(',');
