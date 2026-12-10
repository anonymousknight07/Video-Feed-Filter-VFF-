export type MatchStrategy = 'phrase' | 'word' | 'substring';
export type Mode = 'off' | 'block' | 'focus';
export type Action = 'hide' | 'blur';
export type Verdict = 'show' | Action;

/** The sites the extension can filter. One adapter per site. */
export type SiteKey = 'youtube' | 'instagram' | 'x';
export const SITE_KEYS: readonly SiteKey[] = ['youtube', 'instagram', 'x'];

/** A rule as stored and edited by the user. */
export interface Rule {
  id: string;
  text: string;
  normalized: string;
  match: MatchStrategy;
  enabled: boolean;
}

/** The only page data the extension reads from a card (FR-10). */
export interface CardText {
  title: string;
  channel: string | null;
}

/** Card text after normalisation; one string per field so rules never span fields. */
export interface NormalizedCard {
  title: string;
  channel: string;
}

export interface CompiledRule {
  id: string;
  needle: string;
  padded: string;
  /** Multi-word rules also match their spaceless form, as written in hashtags (#avengersdoomsday). */
  joined: string | null;
  paddedJoined: string | null;
  match: MatchStrategy;
}

export interface MatchResult {
  rule: CompiledRule;
  field: 'title' | 'channel';
}

/** Everything decide() needs. Channel lists must already be normalised. */
export interface DecideContext {
  mode: Mode;
  action: Action;
  pausedUntil: number | null;
  block: CompiledRule[];
  focus: CompiledRule[];
  exceptions: CompiledRule[];
  blockedChannels: string[];
  allowedChannels: string[];
}
