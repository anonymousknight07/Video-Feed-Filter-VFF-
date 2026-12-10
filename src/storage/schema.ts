import { normalize } from '../core/normalize';
import { SITE_KEYS, type Action, type MatchStrategy, type Mode, type Rule, type SiteKey } from '../core/types';
import { MAX_RULE_LENGTH, MAX_RULES, SCHEMA_VERSION } from '../shared/constants';
import { DEFAULTS } from './defaults';

export interface Settings {
  schemaVersion: number;
  enabled: boolean; // master switch
  blockShorts: boolean; // hide Shorts shelves, cards and nav entries; redirect /shorts/ pages
  sites: Record<SiteKey, boolean>; // per-site on/off; rules are shared by all sites
  mode: Mode;
  action: Action;
  defaultMatch: MatchStrategy;
  blockRules: Rule[];
  focusRules: Rule[];
  blockedChannels: string[]; // V2, empty in MVP
  allowedChannels: string[]; // V2
  pausedUntil: number | null; // V2: epoch milliseconds
  rulesVersion: number; // bumped on any rule or setting change
}

export type RuleKind = 'block' | 'focus';

const MODES: readonly Mode[] = ['off', 'block', 'focus'];
const ACTIONS: readonly Action[] = ['hide', 'blur'];
const MATCHES: readonly MatchStrategy[] = ['phrase', 'word', 'substring'];

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function sanitizeRules(raw: unknown, fallbackMatch: MatchStrategy): Rule[] {
  if (!Array.isArray(raw)) return [];
  const out: Rule[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (out.length >= MAX_RULES) break;
    if (!isRecord(item)) continue;
    const { id, text, match, enabled } = item;
    if (typeof id !== 'string' || id === '' || typeof text !== 'string') continue;
    if (text.length > MAX_RULE_LENGTH) continue;
    const normalized = normalize(text); // never trust a stored normalised value
    if (normalized === '' || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push({
      id,
      text,
      normalized,
      match: oneOf(match, MATCHES, fallbackMatch),
      enabled: typeof enabled === 'boolean' ? enabled : true,
    });
  }
  return out;
}

/** Channel names: keep the typed text, drop empties and duplicates (compared normalised). */
function sanitizeStrings(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const s of raw) {
    if (out.length >= MAX_RULES) break;
    if (typeof s !== 'string' || s.length > MAX_RULE_LENGTH) continue;
    const n = normalize(s);
    if (n === '' || seen.has(n)) continue;
    seen.add(n);
    out.push(s);
  }
  return out;
}

/** Per-site switches: a missing or non-boolean value means on, so upgrades behave as before. */
function sanitizeSites(raw: unknown): Record<SiteKey, boolean> {
  const o = isRecord(raw) ? raw : {};
  const out = { ...DEFAULTS.sites };
  for (const key of SITE_KEYS) out[key] = typeof o[key] === 'boolean' ? o[key] : true;
  return out;
}

/** Merge with defaults and drop any field of the wrong type. Never throws. */
export function sanitizeSettings(raw: unknown): Settings {
  const o = isRecord(raw) ? raw : {};
  const defaultMatch = oneOf(o.defaultMatch, MATCHES, DEFAULTS.defaultMatch);
  return {
    schemaVersion: SCHEMA_VERSION,
    enabled: typeof o.enabled === 'boolean' ? o.enabled : DEFAULTS.enabled,
    blockShorts: typeof o.blockShorts === 'boolean' ? o.blockShorts : DEFAULTS.blockShorts,
    sites: sanitizeSites(o.sites),
    mode: oneOf(o.mode, MODES, DEFAULTS.mode),
    action: oneOf(o.action, ACTIONS, DEFAULTS.action),
    defaultMatch,
    blockRules: sanitizeRules(o.blockRules, defaultMatch),
    focusRules: sanitizeRules(o.focusRules, defaultMatch),
    blockedChannels: sanitizeStrings(o.blockedChannels),
    allowedChannels: sanitizeStrings(o.allowedChannels),
    pausedUntil: typeof o.pausedUntil === 'number' && Number.isFinite(o.pausedUntil) ? o.pausedUntil : null,
    rulesVersion:
      typeof o.rulesVersion === 'number' && Number.isInteger(o.rulesVersion) && o.rulesVersion >= 0
        ? o.rulesVersion
        : DEFAULTS.rulesVersion,
  };
}
