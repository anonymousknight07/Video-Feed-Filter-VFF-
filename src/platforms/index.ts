import type { PlatformAdapter } from './types';
import { youtubeAdapter } from './youtube/adapter';

const ADAPTERS: readonly PlatformAdapter[] = [youtubeAdapter];

/** null when the site is unsupported. */
export function pickAdapter(url: { hostname: string }): PlatformAdapter | null {
  return ADAPTERS.find((a) => a.matches(url)) ?? null;
}
