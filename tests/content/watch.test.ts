// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { buildContext } from '../../src/content/context';
import { createWatchGuard } from '../../src/content/watch';
import { youtubeAdapter } from '../../src/platforms/youtube/adapter';
import { DEFAULTS } from '../../src/storage/defaults';
import { sanitizeSettings, type Settings } from '../../src/storage/schema';

const rule = (t: string) => ({ id: t, text: t, normalized: t, match: 'phrase' as const, enabled: true });
const ctxFor = (p: Partial<Settings>) => buildContext(sanitizeSettings({ ...DEFAULTS, ...p }));

function watchPage(title: string, channel = 'Some Channel'): void {
  history.pushState({}, '', '/watch?v=abc');
  document.body.innerHTML = `<ytd-watch-metadata><h1>${title}</h1>
    <ytd-channel-name><a>${channel}</a></ytd-channel-name></ytd-watch-metadata>
    <ytd-player><div id="movie_player"><video></video></div></ytd-player>`;
}
const player = () => document.querySelector('ytd-player')!;

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('watch guard', () => {
  it('covers and pauses a blocked video, and offers Show video', () => {
    watchPage('KALYANI (with Shreya Ghoshal) Lyrical');
    const video = document.querySelector('video')!;
    let paused = 0;
    Object.defineProperty(video, 'paused', { value: false });
    video.pause = () => void paused++;
    const g = createWatchGuard(youtubeAdapter, ctxFor({ mode: 'block', blockRules: [rule('kalyani')] }));
    g.check();
    expect(player().getAttribute('data-vff-player')).toBe('hide');
    expect(player().querySelectorAll('[data-vff-ui]')).toHaveLength(1);
    expect(paused).toBeGreaterThan(0);

    g.check(); // idempotent: still one cover
    expect(player().querySelectorAll('[data-vff-ui]')).toHaveLength(1);

    player().querySelector<HTMLButtonElement>('button')!.click();
    expect(player().hasAttribute('data-vff-player')).toBe(false);
    g.check(); // same video stays revealed
    expect(player().hasAttribute('data-vff-player')).toBe(false);
  });

  it('uses blur when the action is blur', () => {
    watchPage('KALYANI');
    createWatchGuard(youtubeAdapter, ctxFor({ mode: 'block', action: 'blur', blockRules: [rule('kalyani')] })).check();
    expect(player().getAttribute('data-vff-player')).toBe('blur');
  });

  it('leaves unrelated videos alone', () => {
    watchPage('Cooking Pasta');
    createWatchGuard(youtubeAdapter, ctxFor({ mode: 'block', blockRules: [rule('kalyani')] })).check();
    expect(player().hasAttribute('data-vff-player')).toBe(false);
  });

  it('never blocks the open video in Focus Mode or when off', () => {
    watchPage('Cooking Pasta');
    createWatchGuard(youtubeAdapter, ctxFor({ mode: 'focus', focusRules: [rule('tesla')] })).check();
    expect(player().hasAttribute('data-vff-player')).toBe(false);
    watchPage('KALYANI');
    createWatchGuard(youtubeAdapter, ctxFor({ enabled: false, mode: 'block', blockRules: [rule('kalyani')] })).check();
    expect(player().hasAttribute('data-vff-player')).toBe(false);
  });

  it('matches on the channel and clears when rules change', () => {
    watchPage('Some Song', 'Kalyani Music');
    const g = createWatchGuard(youtubeAdapter, ctxFor({ mode: 'block', blockRules: [rule('kalyani')] }));
    g.check();
    expect(player().hasAttribute('data-vff-player')).toBe(true);
    g.setContext(ctxFor({ mode: 'block', blockRules: [] }));
    g.check();
    expect(player().hasAttribute('data-vff-player')).toBe(false);
    expect(player().querySelector('[data-vff-ui]')).toBeNull();
  });

  it('does nothing off the watch page', () => {
    history.pushState({}, '', '/');
    document.body.innerHTML = '<ytd-player></ytd-player>';
    createWatchGuard(youtubeAdapter, ctxFor({ mode: 'block', blockRules: [rule('kalyani')] })).check();
    expect(player().hasAttribute('data-vff-player')).toBe(false);
  });
});
