import { normalize } from '../core/normalize';
import { compileRules } from '../core/matcher';
import type { DecideContext, SiteKey } from '../core/types';
import type { Settings } from '../storage/schema';

export interface PipelineContext extends DecideContext {
  rulesVersion: number;
}

function normalizeAll(values: readonly string[]): string[] {
  return values.map(normalize).filter((v) => v !== '');
}

/** Compiles only what the current mode needs. Block and focus lists stay separate in storage. */
export function buildContext(settings: Settings, site?: SiteKey): PipelineContext {
  // A switched-off site is treated like Mode off: every card is shown and nothing is compiled.
  const siteOn = site === undefined || settings.sites[site];
  const mode = settings.enabled && siteOn ? settings.mode : 'off';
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
