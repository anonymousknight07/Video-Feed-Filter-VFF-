import { SCHEMA_VERSION } from '../shared/constants';

/**
 * Upgrades stored data one version at a time (guide 21.5).
 * Add a block per schema change, e.g. `if (v < 2) { ... }`, and a test for it.
 * Field-level repair of bad data is done afterwards by sanitizeSettings.
 */
export function migrate(stored: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...stored };
  const v = typeof out.schemaVersion === 'number' ? out.schemaVersion : 0;
  if (v < 1) {
    // Pre-release shape: no master switch. Default it on.
    if (typeof out.enabled !== 'boolean') out.enabled = true;
  }
  if (v < 2) {
    // Instagram and X support: existing users keep every site switched on.
    out.sites = { youtube: true, instagram: true, x: true };
  }
  out.schemaVersion = SCHEMA_VERSION;
  return out;
}
