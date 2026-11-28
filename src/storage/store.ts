import { normalize } from '../core/normalize';
import type { Rule } from '../core/types';
import { MAX_RULE_LENGTH, MAX_RULES, STORAGE_KEY } from '../shared/constants';
import { DEFAULTS } from './defaults';
import { migrate } from './migrate';
import { sanitizeSettings, type RuleKind, type Settings } from './schema';

export type AddRuleResult =
  | { ok: true; settings: Settings; rule: Rule }
  | { ok: false; reason: 'empty' | 'duplicate' | 'too_long' | 'too_many' };

type Updater = Partial<Settings> | ((current: Settings) => Partial<Settings>);

/** Reads, merges with defaults and validates. Missing or corrupt data falls back to defaults. */
export async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return sanitizeSettings(result[STORAGE_KEY]);
}

async function write(next: Settings): Promise<Settings> {
  await chrome.storage.local.set({ [STORAGE_KEY]: next });
  return next;
}

/**
 * Read-modify-write. Bumps rulesVersion so content scripts treat every processed card as stale.
 * Concurrent writers are last-write-wins (acceptable in v1; updates are tiny).
 */
export async function updateSettings(update: Updater): Promise<Settings> {
  const current = await getSettings();
  const patch = typeof update === 'function' ? update(current) : update;
  return write(sanitizeSettings({ ...current, ...patch, rulesVersion: current.rulesVersion + 1 }));
}

/** Calls back with the new Settings whenever any extension context changes them. */
export function subscribe(callback: (settings: Settings) => void): () => void {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string): void => {
    if (area !== 'local') return;
    const change = changes[STORAGE_KEY];
    if (!change) return;
    callback(sanitizeSettings(change.newValue));
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

function listKey(kind: RuleKind): 'blockRules' | 'focusRules' {
  return kind === 'block' ? 'blockRules' : 'focusRules';
}

export async function addRule(kind: RuleKind, text: string): Promise<AddRuleResult> {
  const trimmed = text.trim();
  const normalized = normalize(trimmed);
  if (normalized === '') return { ok: false, reason: 'empty' };
  if (trimmed.length > MAX_RULE_LENGTH) return { ok: false, reason: 'too_long' };

  const current = await getSettings();
  const key = listKey(kind);
  const list = current[key];
  if (list.some((r) => r.normalized === normalized)) return { ok: false, reason: 'duplicate' };
  if (list.length >= MAX_RULES) return { ok: false, reason: 'too_many' };

  const rule: Rule = {
    id: crypto.randomUUID(),
    text: trimmed,
    normalized,
    match: current.defaultMatch,
    enabled: true,
  };
  const settings = await write(
    sanitizeSettings({ ...current, [key]: [rule, ...list], rulesVersion: current.rulesVersion + 1 }),
  );
  return { ok: true, settings, rule };
}

export async function removeRule(kind: RuleKind, id: string): Promise<Settings> {
  const key = listKey(kind);
  return updateSettings((s) => ({ [key]: s[key].filter((r) => r.id !== id) }));
}

/** Undo support: puts a removed rule back at its old position (unless it became a duplicate). */
export async function restoreRule(kind: RuleKind, rule: Rule, index: number): Promise<Settings> {
  const key = listKey(kind);
  return updateSettings((s) => {
    const list = s[key];
    if (list.some((r) => r.normalized === rule.normalized)) return {};
    const next = [...list];
    next.splice(Math.min(Math.max(index, 0), next.length), 0, rule);
    return { [key]: next };
  });
}

export type AddChannelResult =
  | { ok: true; settings: Settings }
  | { ok: false; reason: 'empty' | 'duplicate' | 'too_long' | 'too_many' };

/** Channels match by exact (normalised) name, so "Tesla" never blocks "Tesla Owners Club". */
export async function addChannel(name: string): Promise<AddChannelResult> {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  const normalized = normalize(trimmed);
  if (normalized === '') return { ok: false, reason: 'empty' };
  if (trimmed.length > MAX_RULE_LENGTH) return { ok: false, reason: 'too_long' };
  const current = await getSettings();
  if (current.blockedChannels.some((c) => normalize(c) === normalized)) return { ok: false, reason: 'duplicate' };
  if (current.blockedChannels.length >= MAX_RULES) return { ok: false, reason: 'too_many' };
  const settings = await write(
    sanitizeSettings({
      ...current,
      blockedChannels: [trimmed, ...current.blockedChannels],
      rulesVersion: current.rulesVersion + 1,
    }),
  );
  return { ok: true, settings };
}

export async function removeChannel(name: string): Promise<Settings> {
  return updateSettings((s) => ({ blockedChannels: s.blockedChannels.filter((c) => c !== name) }));
}

/** The matching strategy is a single global setting in the MVP, so it applies to every rule. */
export async function setMatchStrategy(match: Settings['defaultMatch']): Promise<Settings> {
  return updateSettings((s) => ({
    defaultMatch: match,
    blockRules: s.blockRules.map((r) => ({ ...r, match })),
    focusRules: s.focusRules.map((r) => ({ ...r, match })),
  }));
}

/** Called by the background worker on install/update. */
export async function initializeOnInstall(): Promise<void> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  if (result[STORAGE_KEY] === undefined) await write({ ...DEFAULTS });
}

export async function runMigration(): Promise<void> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const stored = result[STORAGE_KEY];
  if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) {
    await write({ ...DEFAULTS });
    return;
  }
  await write(sanitizeSettings(migrate(stored as Record<string, unknown>)));
}
