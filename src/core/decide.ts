import { matchAny, normalizeCard } from './matcher';
import type { CardText, DecideContext, Verdict } from './types';

/**
 * Conflict priority from guide Part 2.1. Evaluation stops at the first rule that fires.
 * Pure: no DOM, no chrome APIs.
 */
export function decide(ctx: DecideContext, card: CardText | null, now: number = Date.now()): Verdict {
  // 1. disabled or paused: show everything
  if (ctx.mode === 'off') return 'show';
  if (ctx.pausedUntil !== null && now < ctx.pausedUntil) return 'show';

  // 2. nothing readable: fail open
  if (card === null) return 'show';
  const n = normalizeCard(card);
  if (n.title === '' && n.channel === '') return 'show';

  // 3. exceptions win
  if (matchAny(ctx.exceptions, n)) return 'show';

  if (ctx.mode === 'block') {
    // 4 + 5. channel block, then keyword block
    if (n.channel !== '' && ctx.blockedChannels.includes(n.channel)) return ctx.action;
    if (matchAny(ctx.block, n)) return ctx.action;
    return 'show';
  }

  // focus mode (6): an empty focus setup must never blank the feed
  if (ctx.focus.length === 0 && ctx.allowedChannels.length === 0) return 'show';
  if (n.channel !== '' && ctx.allowedChannels.includes(n.channel)) return 'show';
  if (matchAny(ctx.focus, n)) return 'show';
  return ctx.action;
}
