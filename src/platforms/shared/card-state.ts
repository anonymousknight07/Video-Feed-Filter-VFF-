import type { Verdict } from '../../core/types';

const UI_ATTR = 'data-vff-ui';
const INERT_MARK = 'data-vff-inert';

/** Blurred content must not be focusable or read aloud, or the spoiler leaks. */
function setInert(card: HTMLElement, on: boolean): void {
  for (const child of Array.from(card.children)) {
    if (child.hasAttribute(UI_ATTR)) continue;
    if (on) {
      child.setAttribute('inert', '');
      child.setAttribute(INERT_MARK, '');
    } else if (child.hasAttribute(INERT_MARK)) {
      child.removeAttribute('inert');
      child.removeAttribute(INERT_MARK);
    }
  }
}

function removeRevealButton(card: HTMLElement): void {
  for (const child of Array.from(card.children)) {
    if (child.hasAttribute(UI_ATTR)) child.remove();
  }
}

function addRevealButton(card: HTMLElement, label: string): void {
  if (Array.from(card.children).some((c) => c.hasAttribute(UI_ATTR))) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'vff-reveal-btn';
  button.setAttribute(UI_ATTR, '');
  button.setAttribute('aria-label', label);
  button.textContent = 'Show';
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    card.dataset.vffRevealed = '1';
    setInert(card, false);
    button.remove();
  });
  card.appendChild(button);
}

/**
 * Hide, blur or restore one card. Shared by every adapter: the state lives in data attributes
 * and styles.css does the visual work. `revealLabel` is the screen-reader name of the Show button.
 */
export function applyCardVerdict(card: Element, verdict: Verdict, revealLabel: string): void {
  if (!(card instanceof HTMLElement)) return;
  if (verdict === 'show') {
    delete card.dataset.vffState;
    delete card.dataset.vffRevealed;
    setInert(card, false);
    removeRevealButton(card);
    return;
  }
  card.dataset.vffState = verdict;
  if (verdict === 'hide') {
    setInert(card, false);
    removeRevealButton(card);
    return;
  }
  if (card.dataset.vffRevealed === undefined) {
    setInert(card, true);
    addRevealButton(card, revealLabel);
  }
}

/** Collapsed text of an element, or '' when it is missing. Reads only that element. */
export function textOf(el: Element | null | undefined): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}
