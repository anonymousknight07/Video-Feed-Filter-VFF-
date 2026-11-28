import type { RuleKind, Settings } from '../storage/schema';

export type DotState = 'on' | 'warn' | 'off';

export interface StatusView {
  text: string;
  dot: DotState;
}

/** Which list the popup edits: the one for the current mode (block list while off). */
export function activeKind(settings: Settings): RuleKind {
  return settings.mode === 'focus' ? 'focus' : 'block';
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Status line text (guide Phase 3 step 6 and Part 22.2). `hidden` is null when unknown. */
export function statusFor(settings: Settings, hidden: number | null): StatusView {
  const suffix = hidden === null ? '' : ` · ${hidden} hidden`;
  if (!settings.enabled || settings.mode === 'off') {
    return { text: 'Filtering off.', dot: 'off' };
  }
  if (settings.mode === 'block') {
    const n = settings.blockRules.filter((r) => r.enabled).length;
    const channels = settings.blockedChannels.length;
    const channelText = channels > 0 ? ` · ${plural(channels, 'channel', 'channels')}` : '';
    return { text: `Block Mode on · ${plural(n, 'keyword', 'keywords')}${channelText}${suffix}`, dot: 'on' };
  }
  const n = settings.focusRules.filter((r) => r.enabled).length;
  if (n === 0) {
    return { text: 'Focus Mode is on, but no topics are set. Nothing is hidden.', dot: 'warn' };
  }
  return { text: `Focus Mode on · showing ${plural(n, 'topic', 'topics')}${suffix}`, dot: 'on' };
}

export function labelFor(kind: RuleKind): string {
  return kind === 'focus' ? 'Topics to keep' : 'Words to block';
}

export function emptyTextFor(kind: RuleKind): string {
  return kind === 'focus'
    ? 'No topics yet. Add one to start. Until then nothing is hidden.'
    : 'No blocked words yet. Type one above, for example: Avengers Doomsday.';
}

export function errorText(reason: 'empty' | 'duplicate' | 'too_long' | 'too_many'): string {
  switch (reason) {
    case 'empty':
      return 'Type something first';
    case 'duplicate':
      return 'Already in your list';
    case 'too_long':
      return 'That is too long (200 characters max)';
    case 'too_many':
      return 'Your list is full';
  }
}
