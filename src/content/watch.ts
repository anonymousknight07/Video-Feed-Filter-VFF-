import { decide } from '../core/decide';
import type { PlatformAdapter } from '../platforms/types';
import type { PipelineContext } from './context';

const UI_ATTR = 'data-vff-ui';

export interface WatchGuard {
  setContext(ctx: PipelineContext): void;
  /** Re-evaluate the video that is currently open. Cheap; safe to call often. */
  check(): void;
}

/**
 * Feed filtering never touches the player, so a blocked video opened directly (a link, a
 * bookmark, autoplay) would still play. In Block Mode this guard pauses it and covers the
 * player. The user can always press "Show video". Focus Mode never blocks the open video.
 */
export function createWatchGuard(adapter: PlatformAdapter, initial: PipelineContext): WatchGuard {
  let ctx = initial;
  let blocking = false;
  let revealedKey: string | null = null;
  let current: { player: Element; cover: HTMLElement } | null = null;

  const pauseAll = (): void => {
    document.querySelectorAll('video').forEach((v) => {
      if (!v.paused) v.pause();
    });
  };

  // Media events do not bubble, but a capturing listener sees them: stops autoplay at once.
  document.addEventListener(
    'play',
    () => {
      if (blocking) pauseAll();
    },
    true,
  );

  function clear(): void {
    blocking = false;
    if (!current) return;
    current.player.removeAttribute('data-vff-player');
    current.cover.remove();
    current = null;
  }

  function block(player: Element, verdict: 'hide' | 'blur', key: string): void {
    if (current && current.player !== player) clear();
    blocking = true;
    pauseAll();
    player.setAttribute('data-vff-player', verdict);
    if (current) return;

    const cover = document.createElement('div');
    cover.className = 'vff-player-cover';
    cover.setAttribute(UI_ATTR, '');
    const message = document.createElement('p');
    message.textContent = 'Blocked by Video Feed Filter';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'vff-reveal-btn';
    button.textContent = 'Show video';
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      revealedKey = key;
      clear();
    });
    cover.append(message, button);
    player.appendChild(cover);
    current = { player, cover };
  }

  function check(): void {
    const player = adapter.findWatchPlayer?.() ?? null;
    const text = adapter.extractWatch?.() ?? null;
    if (!player || !text || ctx.mode !== 'block') {
      clear();
      return;
    }
    const key = `${text.title}|${text.channel ?? ''}`;
    const verdict = decide(ctx, text);
    if (verdict === 'show' || key === revealedKey) {
      clear();
      return;
    }
    block(player, verdict, key);
  }

  return {
    setContext(next) {
      ctx = next;
    },
    check,
  };
}
