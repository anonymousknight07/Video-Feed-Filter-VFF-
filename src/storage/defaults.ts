import { SCHEMA_VERSION } from '../shared/constants';
import type { Settings } from './schema';

export const DEFAULTS: Settings = {
  schemaVersion: SCHEMA_VERSION,
  enabled: true,
  blockShorts: false,
  sites: { youtube: true, instagram: true, x: true },
  mode: 'off',
  action: 'hide',
  defaultMatch: 'phrase',
  blockRules: [],
  focusRules: [],
  blockedChannels: [],
  allowedChannels: [],
  pausedUntil: null,
  rulesVersion: 0,
};
