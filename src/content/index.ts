import { isMessage, type StatusResponse } from '../shared/messages';
import { pickAdapter } from '../platforms';
import { getSettings, subscribe } from '../storage/store';
import { buildContext } from './context';
import { createFeedObserver } from './observer';
import { createPipeline } from './pipeline';
import { redirectShortsPage, setShortsAttribute, shortsEnabled } from './shorts';

function domReady(): Promise<void> {
  if (document.readyState !== 'loading') return Promise.resolve();
  return new Promise((resolve) => document.addEventListener('DOMContentLoaded', () => resolve(), { once: true }));
}

/** Pages that should contain video cards; used only for the "selectors outdated" warning. */
function expectsCards(): boolean {
  const p = location.pathname;
  return p === '/' || p === '/results' || p === '/watch' || p.startsWith('/feed/');
}

async function main(): Promise<void> {
  const adapter = pickAdapter(location);
  if (adapter === null) return;

  const settings = await getSettings();
  let blockShorts = shortsEnabled(settings);
  setShortsAttribute(blockShorts);
  redirectShortsPage(blockShorts);
  const pipeline = createPipeline(adapter, buildContext(settings));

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
  });

  subscribe((next) => {
    blockShorts = shortsEnabled(next);
    setShortsAttribute(blockShorts);
    redirectShortsPage(blockShorts);
    pipeline.setContext(buildContext(next));
    pipeline.rescanAll();
  });

  // The popup asks for the hidden count. Only our own extension may talk to us.
  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id) return;
    if (!isMessage(message)) return;
    const response: StatusResponse = { type: 'VFF_STATUS', hidden: pipeline.hiddenCount() };
    sendResponse(response);
  });

  // Health check (guide Phase 6, step 9): silent selector breakage becomes one visible warning.
  window.setTimeout(() => {
    if (expectsCards() && adapter.findCards(document).length === 0) {
      console.warn('[VFF] no cards found; selectors may be outdated');
    }
  }, 6000);
}

main().catch((error) => console.warn('[VFF] failed to start', error));
