import { decide } from '../core/decide';
import type { CardText } from '../core/types';
import type { PlatformAdapter } from '../platforms/types';
import type { PipelineContext } from './context';

const BATCH_SIZE = 50; // cards per frame (NFR-1)
const RETRY_DELAY_MS = 250;
const MAX_RETRIES = 5;

export interface Pipeline {
  setContext(ctx: PipelineContext): void;
  enqueue(cards: Iterable<Element>): void;
  rescanAll(): void;
  /** Cards currently hidden or blurred on the page. */
  hiddenCount(): number;
}

function keyOf(text: CardText | null): string {
  return text ? `${text.title}|${text.channel ?? ''}` : '';
}

export function createPipeline(adapter: PlatformAdapter, initial: PipelineContext): Pipeline {
  let ctx = initial;
  const queue = new Set<Element>();
  const retries = new WeakMap<Element, number>();
  let scheduled = false;
  let warned = false;

  function scheduleRetry(card: Element): void {
    const tries = retries.get(card) ?? 0;
    if (tries >= MAX_RETRIES) return;
    retries.set(card, tries + 1);
    setTimeout(() => {
      if (card.isConnected) enqueue([card]);
    }, RETRY_DELAY_MS);
  }

  function processCard(card: Element): void {
    try {
      const text = adapter.extract(card);
      const key = keyOf(text);
      const version = String(ctx.rulesVersion);
      const el = card as HTMLElement;

      // Idempotent: skip when neither the rules nor the card's own text changed.
      if (el.dataset.vffV === version && el.dataset.vffKey === key) return;

      // YouTube recycles card elements: a different video means a fresh reveal state.
      if (el.dataset.vffKey !== undefined && el.dataset.vffKey !== key) {
        delete el.dataset.vffRevealed;
      }

      adapter.apply(card, decide(ctx, text));

      if (text !== null && text.title !== '') {
        el.dataset.vffV = version;
        el.dataset.vffKey = key;
      } else {
        // Title not rendered yet: do not mark as processed, look again shortly.
        delete el.dataset.vffV;
        delete el.dataset.vffKey;
        scheduleRetry(card);
      }
    } catch (error) {
      // One bad card must never stop the batch, and an unreadable card is shown (fail open).
      try {
        adapter.apply(card, 'show');
      } catch {
        /* nothing more to do */
      }
      if (!warned) {
        warned = true;
        console.warn('[VFF] error while processing a card; it was left visible', error);
      }
    }
  }

  function drain(): void {
    scheduled = false;
    let n = 0;
    for (const card of queue) {
      queue.delete(card);
      if (card.isConnected) processCard(card);
      if (++n >= BATCH_SIZE) break;
    }
    if (queue.size > 0) schedule();
  }

  function schedule(): void {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(drain);
  }

  function enqueue(cards: Iterable<Element>): void {
    for (const card of cards) queue.add(card);
    if (queue.size > 0) schedule();
  }

  return {
    setContext(next) {
      ctx = next;
    },
    enqueue,
    rescanAll() {
      enqueue(adapter.findCards(document));
    },
    hiddenCount() {
      return document.querySelectorAll('[data-vff-state]').length;
    },
  };
}
