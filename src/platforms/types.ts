import type { CardText, SiteKey, Verdict } from '../core/types';

/** The six questions an adapter answers for one website (guide Part 4.1). */
export interface PlatformAdapter {
  readonly name: string;
  /** Key of this site in the per-site switches (Settings.sites). */
  readonly siteKey: SiteKey;
  /** Which URLs do I support? */
  matches(url: { hostname: string }): boolean;
  /** Long-lived element containing all cards, or null if not on the page yet. */
  getFeedRoot(): Element | null;
  /** Is this element a video card? */
  isCard(el: Element): boolean;
  /** Outermost cards at or inside `root`, plus the card containing `root` itself. */
  findCards(root: ParentNode | Element): Element[];
  /** { title, channel } for a card, or null when neither can be read. */
  extract(card: Element): CardText | null;
  /** Hide, blur or restore a card. */
  apply(card: Element, verdict: Verdict): void;
  /** The main player element on a video page, or null when not on one. Optional per platform. */
  findWatchPlayer?(): Element | null;
  /** Title and channel of the video currently open in the player. */
  extractWatch?(): CardText | null;
  /** True on pages that should contain cards; used only for the "selectors outdated" warning. */
  expectsCards?(pathname: string): boolean;
  /** Subscribe to in-site navigation. Returns an unsubscribe function. */
  onNavigate(callback: () => void): () => void;
}
