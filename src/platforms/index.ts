import type { PlatformAdapter } from './types';
import { instagramAdapter } from './instagram/adapter';
import { xAdapter } from './x/adapter';
import { youtubeAdapter } from './youtube/adapter';

const ADAPTERS: readonly PlatformAdapter[] = [youtubeAdapter, xAdapter, instagramAdapter];

/** null when the site is unsupported. */
export function pickAdapter(url: { hostname: string }): PlatformAdapter | null {
  return ADAPTERS.find((a) => a.matches(url)) ?? null;
}
