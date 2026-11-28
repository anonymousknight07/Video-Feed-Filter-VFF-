// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildContext, type PipelineContext } from '../../src/content/context';
import { createFeedObserver } from '../../src/content/observer';
import { createPipeline } from '../../src/content/pipeline';
import { youtubeAdapter } from '../../src/platforms/youtube/adapter';
import type { PlatformAdapter } from '../../src/platforms/types';
import { DEFAULTS } from '../../src/storage/defaults';
import { sanitizeSettings, type Settings } from '../../src/storage/schema';

function settings(patch: Partial<Settings>): Settings {
  return sanitizeSettings({ ...DEFAULTS, ...patch });
}
function rule(text: string) {
  return { id: text, text, normalized: text.toLowerCase(), match: 'phrase' as const, enabled: true };
}
function card(title: string, channel = 'Some Channel'): string {
  return `<ytd-video-renderer><a id="video-title" title="${title}">${title}</a>
    <ytd-channel-name><yt-formatted-string id="text"><a>${channel}</a></yt-formatted-string></ytd-channel-name></ytd-video-renderer>`;
}
const states = (): (string | undefined)[] =>
  Array.from(document.querySelectorAll<HTMLElement>('ytd-video-renderer')).map((c) => c.dataset.vffState);

/** Runs queued animation frames and timers. */
const flush = (): void => void vi.advanceTimersByTime(100);

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '';
});
afterEach(() => {
  vi.useRealTimers();
});

describe('pipeline: block and focus modes (10 fake cards)', () => {
  const titles = [
    'Avengers Doomsday Trailer',
    'Avengers Endgame Rewatch',
    'Tesla Review',
    'Easy Pasta',
    'GTA-VI News',
    'Elon Musk Talk',
    'Cat Videos',
    'Doomsday Preppers',
    'Weekend Vlog',
    'Electric Vehicles 101',
  ];
  beforeEach(() => {
    document.body.innerHTML = titles.map((t) => card(t)).join('');
  });

  it('block mode hides only matching cards', () => {
    const ctx = buildContext(settings({ mode: 'block', blockRules: [rule('avengers doomsday'), rule('gta vi')] }));
    const p = createPipeline(youtubeAdapter, ctx);
    p.rescanAll();
    flush();
    expect(states().filter((s) => s === 'hide')).toHaveLength(2);
    expect(p.hiddenCount()).toBe(2);
  });

  it('focus mode keeps only matching cards', () => {
    const ctx = buildContext(
      settings({ mode: 'focus', focusRules: [rule('tesla'), rule('elon musk'), rule('electric vehicles')] }),
    );
    const p = createPipeline(youtubeAdapter, ctx);
    p.rescanAll();
    flush();
    expect(states().filter((s) => s === undefined)).toHaveLength(3);
    expect(p.hiddenCount()).toBe(7);
  });

  it('focus mode with an empty list hides nothing', () => {
    const p = createPipeline(youtubeAdapter, buildContext(settings({ mode: 'focus' })));
    p.rescanAll();
    flush();
    expect(p.hiddenCount()).toBe(0);
  });

  it('blocked channels are hidden by exact name, regardless of title', () => {
    document.body.innerHTML = card('Cooking', 'ONE Media') + card('Cooking', 'ONE Media Fans') + card('Cooking', 'Other');
    const p = createPipeline(youtubeAdapter, buildContext(settings({ mode: 'block', blockedChannels: ['one media'] })));
    p.rescanAll();
    flush();
    expect(states()).toEqual(['hide', undefined, undefined]);
  });

  it('blocked channels can be blurred and unblocked live', () => {
    document.body.innerHTML = card('Cooking', 'ONE Media');
    const base = { mode: 'block' as const, action: 'blur' as const, blockedChannels: ['ONE Media'] };
    const p = createPipeline(youtubeAdapter, buildContext(settings(base)));
    p.rescanAll();
    flush();
    expect(states()).toEqual(['blur']);
    p.setContext(buildContext(settings({ ...base, blockedChannels: [], rulesVersion: 1 })));
    p.rescanAll();
    flush();
    expect(states()).toEqual([undefined]);
    expect(document.querySelectorAll('[data-vff-ui]')).toHaveLength(0);
  });

  it('master switch off hides nothing even with rules', () => {
    const p = createPipeline(
      youtubeAdapter,
      buildContext(settings({ enabled: false, mode: 'block', blockRules: [rule('tesla')] })),
    );
    p.rescanAll();
    flush();
    expect(p.hiddenCount()).toBe(0);
  });

  it('live rule change updates and fully restores cards', () => {
    const p = createPipeline(youtubeAdapter, buildContext(settings({ mode: 'block', blockRules: [rule('tesla')] })));
    p.rescanAll();
    flush();
    expect(p.hiddenCount()).toBe(1);

    p.setContext(buildContext(settings({ mode: 'block', blockRules: [], rulesVersion: 1 })));
    p.rescanAll();
    flush();
    expect(p.hiddenCount()).toBe(0);
    expect(document.querySelectorAll('[data-vff-state]')).toHaveLength(0);
  });

  it('hide <-> blur flips live', () => {
    const base = { mode: 'block' as const, blockRules: [rule('tesla')] };
    const p = createPipeline(youtubeAdapter, buildContext(settings(base)));
    p.rescanAll();
    flush();
    p.setContext(buildContext(settings({ ...base, action: 'blur', rulesVersion: 1 })));
    p.rescanAll();
    flush();
    expect(states().filter((s) => s === 'blur')).toHaveLength(1);
    expect(document.querySelectorAll('[data-vff-ui]')).toHaveLength(1);
  });

  it('processes each card once per rules version', () => {
    const adapter: PlatformAdapter = { ...youtubeAdapter, extract: vi.fn(youtubeAdapter.extract) };
    const apply = vi.spyOn(adapter, 'apply');
    const p = createPipeline(adapter, buildContext(settings({ mode: 'block', blockRules: [rule('tesla')] })));
    p.rescanAll();
    flush();
    p.rescanAll();
    flush();
    expect(apply).toHaveBeenCalledTimes(titles.length);
    p.setContext(buildContext(settings({ mode: 'block', blockRules: [rule('tesla')], rulesVersion: 1 })));
    p.rescanAll();
    flush();
    expect(apply).toHaveBeenCalledTimes(titles.length * 2);
  });

  it('caps work per frame (50 cards)', () => {
    document.body.innerHTML = Array.from({ length: 120 }, (_, i) => card(`Video ${i}`)).join('');
    const apply = vi.spyOn(youtubeAdapter, 'apply');
    const p = createPipeline(youtubeAdapter, buildContext(settings({ mode: 'block', blockRules: [rule('zzz')] })));
    p.rescanAll();
    vi.advanceTimersToNextFrame();
    expect(apply).toHaveBeenCalledTimes(50);
    flush();
    expect(apply).toHaveBeenCalledTimes(120);
    apply.mockRestore();
  });

  it('a recycled card gets a fresh decision and reveal state', () => {
    document.body.innerHTML = card('Tesla Review');
    const ctx = buildContext(settings({ mode: 'block', action: 'blur', blockRules: [rule('tesla')] }));
    const p = createPipeline(youtubeAdapter, ctx);
    p.rescanAll();
    flush();
    const el = document.querySelector<HTMLElement>('ytd-video-renderer')!;
    el.querySelector<HTMLButtonElement>('[data-vff-ui]')!.click();
    expect(el.dataset.vffRevealed).toBe('1');

    el.querySelector('#video-title')!.textContent = 'Cooking Pasta'; // YouTube reuses the element
    p.enqueue([el]);
    flush();
    expect(el.dataset.vffState).toBeUndefined();
    expect(el.dataset.vffRevealed).toBeUndefined();
  });

  it('a throwing card fails open and does not stop the batch', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const adapter: PlatformAdapter = {
      ...youtubeAdapter,
      extract: (c) => {
        if (c.textContent?.includes('Boom')) throw new Error('boom');
        return youtubeAdapter.extract(c);
      },
    };
    document.body.innerHTML = card('Boom') + card('Tesla Review');
    const p = createPipeline(adapter, buildContext(settings({ mode: 'block', blockRules: [rule('tesla')] })));
    p.rescanAll();
    flush();
    expect(states()).toEqual([undefined, 'hide']);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('pipeline: late titles', () => {
  it('retries a card whose title is empty at first, then filters it', () => {
    document.body.innerHTML = `<ytd-video-renderer><a id="video-title"></a></ytd-video-renderer>`;
    const ctx: PipelineContext = buildContext(settings({ mode: 'block', blockRules: [rule('tesla')] }));
    const p = createPipeline(youtubeAdapter, ctx);
    p.rescanAll();
    flush();
    const el = document.querySelector<HTMLElement>('ytd-video-renderer')!;
    expect(el.dataset.vffState).toBeUndefined();
    expect(el.dataset.vffV).toBeUndefined(); // not marked processed

    el.querySelector('#video-title')!.textContent = 'Tesla Review';
    vi.advanceTimersByTime(300);
    expect(el.dataset.vffState).toBe('hide');
  });

  it('gives up after a few retries', () => {
    document.body.innerHTML = `<ytd-video-renderer><a id="video-title"></a></ytd-video-renderer>`;
    const spy = vi.spyOn(youtubeAdapter, 'extract');
    const p = createPipeline(youtubeAdapter, buildContext(settings({ mode: 'block', blockRules: [rule('x')] })));
    p.rescanAll();
    vi.advanceTimersByTime(5000);
    expect(spy.mock.calls.length).toBe(6); // first look + 5 retries
    spy.mockRestore();
  });
});

describe('observer: dynamic feed detection', () => {
  it('picks up cards added later, in one batch per frame, without loops', async () => {
    document.body.innerHTML = '<div id="feed"></div>';
    const feed = document.querySelector('#feed')!;
    const adapter: PlatformAdapter = { ...youtubeAdapter, getFeedRoot: () => feed };
    const seen: Element[][] = [];
    const obs = createFeedObserver(adapter, (cards) => seen.push(Array.from(cards)), () => {});
    obs.start();

    feed.insertAdjacentHTML('beforeend', card('One') + card('Two'));
    feed.insertAdjacentHTML('beforeend', card('Three'));
    await Promise.resolve(); // MutationObserver callbacks are microtasks
    vi.advanceTimersByTime(50);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toHaveLength(3);

    // Our own attribute writes must not retrigger the observer.
    document.querySelectorAll('ytd-video-renderer').forEach((c) => c.setAttribute('data-vff-state', 'hide'));
    await Promise.resolve();
    vi.advanceTimersByTime(50);
    expect(seen).toHaveLength(1);
    obs.stop();
  });

  it('re-checks a card whose title text changed in place', async () => {
    document.body.innerHTML = `<div id="feed">${card('Old')}</div>`;
    const feed = document.querySelector('#feed')!;
    const adapter: PlatformAdapter = { ...youtubeAdapter, getFeedRoot: () => feed };
    const seen: Element[][] = [];
    const obs = createFeedObserver(adapter, (cards) => seen.push(Array.from(cards)), () => {});
    obs.start();
    feed.querySelector('#video-title')!.textContent = 'New';
    await Promise.resolve();
    vi.advanceTimersByTime(50);
    expect(seen[0]).toHaveLength(1);
    obs.stop();
  });

  it('starts on the document and switches to the feed root once it appears', async () => {
    let root: Element | null = null;
    const adapter: PlatformAdapter = { ...youtubeAdapter, getFeedRoot: () => root };
    const onRoot = vi.fn();
    const obs = createFeedObserver(adapter, () => {}, onRoot);
    obs.start();
    root = document.createElement('div');
    document.body.appendChild(root);
    await Promise.resolve();
    expect(onRoot).toHaveBeenCalledTimes(1);
    obs.stop();
  });
});
