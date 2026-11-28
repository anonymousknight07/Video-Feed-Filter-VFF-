import type { PlatformAdapter } from '../platforms/types';

export interface FeedObserver {
  start(): void;
  /** Re-resolve the feed root (after navigation). Returns true if it changed. */
  reattach(): boolean;
  stop(): void;
}

/**
 * Watches childList only, so our own data-attribute writes can never retrigger it.
 * The callback just collects nodes; one flush per animation frame does the work.
 */
export function createFeedObserver(
  adapter: PlatformAdapter,
  onCards: (cards: Set<Element>) => void,
  onRootChanged: () => void,
): FeedObserver {
  const pending = new Set<Element>();
  let scheduled = false;
  let current: Element | null = null;
  const observer = new MutationObserver(onMutations);

  function attach(): boolean {
    const root = adapter.getFeedRoot() ?? document.documentElement;
    if (root === current) return false;
    observer.disconnect();
    current = root;
    observer.observe(root, { childList: true, subtree: true });
    return true;
  }

  function onMutations(records: MutationRecord[]): void {
    for (const record of records) {
      if (record.addedNodes.length === 0) continue;
      for (const node of Array.from(record.addedNodes)) {
        if (node.nodeType === 1) {
          const el = node as Element;
          if (!el.hasAttribute('data-vff-ui')) pending.add(el);
        } else if (record.target.nodeType === 1) {
          // text changed in place (YouTube recycling a card): re-check the owning element
          pending.add(record.target as Element);
        }
      }
    }
    // Still on the document fallback and the real feed root has appeared: switch to it.
    if (current === document.documentElement && adapter.getFeedRoot()) {
      if (attach()) onRootChanged();
    }
    if (pending.size > 0 && !scheduled) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  }

  function flush(): void {
    scheduled = false;
    const nodes = Array.from(pending);
    pending.clear();
    const cards = new Set<Element>();
    for (const node of nodes) {
      if (!node.isConnected) continue;
      for (const card of adapter.findCards(node)) cards.add(card);
    }
    if (cards.size > 0) onCards(cards);
  }

  return {
    start() {
      attach();
    },
    reattach() {
      return attach();
    },
    stop() {
      observer.disconnect();
      current = null;
      pending.clear();
    },
  };
}
