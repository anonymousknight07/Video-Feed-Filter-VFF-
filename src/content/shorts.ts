import type { Settings } from '../storage/schema';

const SHORT_PATH = /^\/shorts\/([\w-]{6,20})\/?$/;

export function shortsEnabled(settings: Settings): boolean {
  return settings.enabled && settings.blockShorts;
}

/** The CSS in styles.css does the hiding; this only flips the switch. */
export function setShortsAttribute(on: boolean): void {
  if (on) document.documentElement.setAttribute('data-vff-shorts', '');
  else document.documentElement.removeAttribute('data-vff-shorts');
}

/** A /shorts/ID page cannot be filtered, so open the same video in the normal player. */
export function redirectShortsPage(on: boolean): void {
  if (!on) return;
  const m = SHORT_PATH.exec(location.pathname);
  if (m?.[1]) location.replace(`/watch?v=${m[1]}`);
}
