import { isMessage, type ChannelResponse, type StatusResponse } from '../shared/messages';
import { pickAdapter } from '../platforms';
import { getSettings, subscribe } from '../storage/store';
import { buildContext } from './context';
import { createFeedObserver } from './observer';
import { createPipeline } from './pipeline';
import { createWatchGuard } from './watch';
import { redirectShortsPage, setShortsAttribute, shortsEnabled } from './shorts';

function domReady(): Promise<void> {
  if (document.readyState !== 'loading') return Promise.resolve();
  return new Promise((resolve) => document.addEventListener('DOMContentLoaded', () => resolve(), { once: true }));
}

async function main(): Promise<void> {
  const adapter = pickAdapter(location);
  if (adapter === null) return;

  const settings = await getSettings();
  // Shorts and the watch-page guard are YouTube-only; other sites leave them off.
  const isYoutube = adapter.siteKey === 'youtube';
  let blockShorts = isYoutube && shortsEnabled(settings) && settings.sites.youtube;
  setShortsAttribute(blockShorts);
  redirectShortsPage(blockShorts);
  const pipeline = createPipeline(adapter, buildContext(settings, adapter.siteKey));
  const watchGuard = createWatchGuard(adapter, buildContext(settings, adapter.siteKey));

  await domReady();
  pipeline.rescanAll();

  const observer = createFeedObserver(
    adapter,
    (cards) => pipeline.enqueue(cards),
    () => pipeline.rescanAll(),
  );
  observer.start();

  adapter.onNavigate(() => {
    observer.reattach();
    redirectShortsPage(blockShorts);
    pipeline.rescanAll();
    watchGuard.check();
  });

  subscribe((next) => {
    blockShorts = isYoutube && shortsEnabled(next) && next.sites.youtube;
    setShortsAttribute(blockShorts);
    redirectShortsPage(blockShorts);
    const ctx = buildContext(next, adapter.siteKey);
    pipeline.setContext(ctx);
    watchGuard.setContext(ctx);
    pipeline.rescanAll();
    watchGuard.check();
  });

  // The video title can appear after navigation events fire, so keep checking lightly.
  if (adapter.findWatchPlayer) {
    watchGuard.check();
    window.setInterval(() => watchGuard.check(), 800);
  }

  // The popup asks for the hidden count. Only our own extension may talk to us.
  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id) return;
    if (!isMessage(message)) return;
    if (message.type === 'VFF_GET_CHANNEL') {
      const channel = adapter.extractWatch?.()?.channel ?? null;
      const reply: ChannelResponse = { type: 'VFF_CHANNEL', channel: channel && channel.length <= 200 ? channel : null };
      sendResponse(reply);
      return;
    }
    const response: StatusResponse = { type: 'VFF_STATUS', hidden: pipeline.hiddenCount() };
    sendResponse(response);
  });

  // Health check (guide Phase 6, step 9): silent selector breakage becomes one visible warning.
  window.setTimeout(() => {
    if (adapter.expectsCards?.(location.pathname) && adapter.findCards(document).length === 0) {
      console.warn('[VFF] no cards found; selectors may be outdated');
    }
  }, 6000);
}

main().catch((error) => console.warn('[VFF] failed to start', error));
