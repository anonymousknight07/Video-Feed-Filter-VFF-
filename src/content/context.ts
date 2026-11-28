import { normalize } from '../core/normalize';
import { compileRules } from '../core/matcher';
import type { DecideContext } from '../core/types';
import type { Settings } from '../storage/schema';

export interface PipelineContext extends DecideContext {
  rulesVersion: number;
}

function normalizeAll(values: readonly string[]): string[] {
  return values.map(normalize).filter((v) => v !== '');
}

/** Compiles only what the current mode needs. Block and focus lists stay separate in storage. */
export function buildContext(settings: Settings): PipelineContext {
  const mode = settings.enabled ? settings.mode : 'off';
  return {
    mode,
    action: settings.action,
    pausedUntil: settings.pausedUntil,
    block: mode === 'block' ? compileRules(settings.blockRules) : [],
    focus: mode === 'focus' ? compileRules(settings.focusRules) : [],
    exceptions: [],
    blockedChannels: normalizeAll(settings.blockedChannels),
    allowedChannels: normalizeAll(settings.allowedChannels),
    rulesVersion: settings.rulesVersion,
  };
}
