import { normalize } from './normalize';
import type { CardText, CompiledRule, MatchResult, NormalizedCard, Rule } from './types';

/** Compile once when rules load, not per card. Returns null for empty rules. */
export function compileRule(rule: Pick<Rule, 'id' | 'text' | 'match'>): CompiledRule | null {
  const needle = normalize(rule.text);
  if (needle === '') return null;
  const joined = needle.includes(' ') ? needle.replace(/ /g, '') : null;
  return {
    id: rule.id,
    needle,
    padded: ` ${needle} `,
    joined,
    paddedJoined: joined === null ? null : ` ${joined} `,
    match: rule.match,
  };
}

export function compileRules(rules: readonly Rule[]): CompiledRule[] {
  const out: CompiledRule[] = [];
  for (const r of rules) {
    if (!r.enabled) continue;
    const c = compileRule(r);
    if (c) out.push(c);
  }
  return out;
}

/**
 * Plain string comparison only: user text is never used as a RegExp.
 * "word" and "phrase" share logic: padding with spaces makes the search token-aware.
 */
export function matchesRule(rule: CompiledRule, haystack: string): boolean {
  if (rule.match === 'substring') {
    return haystack.includes(rule.needle) || (rule.joined !== null && haystack.includes(rule.joined));
  }
  const padded = ` ${haystack} `;
  return padded.includes(rule.padded) || (rule.paddedJoined !== null && padded.includes(rule.paddedJoined));
}

export function normalizeCard(card: CardText): NormalizedCard {
  return { title: normalize(card.title), channel: normalize(card.channel ?? '') };
}

/** OR logic: the first rule that matches any field wins. Fields are checked separately. */
export function matchAny(rules: readonly CompiledRule[], card: NormalizedCard): MatchResult | null {
  for (const rule of rules) {
    if (card.title !== '' && matchesRule(rule, card.title)) return { rule, field: 'title' };
    if (card.channel !== '' && matchesRule(rule, card.channel)) return { rule, field: 'channel' };
  }
  return null;
}

/** AND logic (Version 3): every rule must match in at least one field. */
export function matchAll(rules: readonly CompiledRule[], card: NormalizedCard): boolean {
  if (rules.length === 0) return false;
  return rules.every(
    (rule) =>
      (card.title !== '' && matchesRule(rule, card.title)) ||
      (card.channel !== '' && matchesRule(rule, card.channel)),
  );
}
