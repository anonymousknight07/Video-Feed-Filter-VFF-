import type { Rule } from '../core/types';
import { normalize } from '../core/normalize';
import { isChannelResponse, isStatusResponse } from '../shared/messages';
import { DEFAULTS } from '../storage/defaults';
import type { RuleKind, Settings } from '../storage/schema';
import {
  addChannel,
  removeChannel,
  addRule,
  getSettings,
  removeRule,
  restoreRule,
  setMatchStrategy,
  subscribe,
  updateSettings,
} from '../storage/store';
import { activeKind, emptyTextFor, errorText, labelFor, statusFor } from './view';

const UNDO_MS = 5000;

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`popup.html is missing #${id}`);
  return el as T;
}

const els = {
  master: byId<HTMLInputElement>('masterToggle'),
  block: byId<HTMLInputElement>('blockToggle'),
  focus: byId<HTMLInputElement>('focusToggle'),
  shorts: byId<HTMLInputElement>('shortsToggle'),
  siteYoutube: byId<HTMLInputElement>('siteYoutube'),
  siteInstagram: byId<HTMLInputElement>('siteInstagram'),
  siteX: byId<HTMLInputElement>('siteX'),
  channelSection: byId<HTMLElement>('channelSection'),
  channelForm: byId<HTMLFormElement>('channelForm'),
  channelInput: byId<HTMLInputElement>('channelInput'),
  channelError: byId<HTMLElement>('channelError'),
  channelList: byId<HTMLUListElement>('channelList'),
  channelEmpty: byId<HTMLElement>('channelEmpty'),
  blockThis: byId<HTMLButtonElement>('blockThisChannel'),
  form: byId<HTMLFormElement>('addForm'),
  input: byId<HTMLInputElement>('keywordInput'),
  label: byId<HTMLElement>('inputLabel'),
  error: byId<HTMLElement>('error'),
  list: byId<HTMLUListElement>('keywordList'),
  empty: byId<HTMLElement>('emptyState'),
  banner: byId<HTMLElement>('banner'),
  action: byId<HTMLSelectElement>('actionSelect'),
  match: byId<HTMLSelectElement>('matchSelect'),
  dot: byId<HTMLElement>('statusDot'),
  statusText: byId<HTMLElement>('statusText'),
  pageNote: byId<HTMLElement>('pageNote'),
  undoBar: byId<HTMLElement>('undoBar'),
  undoText: byId<HTMLElement>('undoText'),
  undoButton: byId<HTMLButtonElement>('undoButton'),
};

interface UndoState {
  kind: RuleKind;
  rule: Rule;
  index: number;
  timer: number;
}

/** State -> render: every handler updates state and calls render(). */
const state: {
  settings: Settings;
  error: string;
  banner: string;
  hidden: number | null;
  supported: boolean;
  undo: UndoState | null;
  channelError: string;
  currentChannel: string | null;
} = {
  settings: DEFAULTS,
  error: '',
  banner: '',
  hidden: null,
  supported: true,
  undo: null,
  channelError: '',
  currentChannel: null,
};

function render(): void {
  const { settings } = state;
  const kind = activeKind(settings);

  document.body.classList.toggle('mode-block', settings.enabled && settings.mode === 'block');
  document.body.classList.toggle('mode-focus', settings.enabled && settings.mode === 'focus');

  els.master.checked = settings.enabled;
  els.block.checked = settings.mode === 'block';
  els.focus.checked = settings.mode === 'focus';
  els.shorts.checked = settings.blockShorts;
  els.siteYoutube.checked = settings.sites.youtube;
  els.siteInstagram.checked = settings.sites.instagram;
  els.siteX.checked = settings.sites.x;
  els.action.value = settings.action;
  els.match.value = settings.defaultMatch;

  els.label.textContent = labelFor(kind);
  els.error.textContent = state.error;
  els.banner.hidden = state.banner === '';
  els.banner.textContent = state.banner;

  const rules = kind === 'focus' ? settings.focusRules : settings.blockRules;
  els.list.replaceChildren(
    ...rules.map((rule) => {
      const li = document.createElement('li');
      const text = document.createElement('span');
      text.className = 'text';
      text.textContent = rule.text; // textContent only: rule text is user input
      text.title = rule.text;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remove ${rule.text}`);
      remove.addEventListener('click', () => void onRemove(kind, rule));
      li.append(text, remove);
      return li;
    }),
  );
  els.empty.hidden = rules.length > 0;
  els.empty.textContent = emptyTextFor(kind);

  // Channel blocking belongs to Block Mode (it shares the hide/blur choice).
  els.channelSection.hidden = kind !== 'block';
  els.channelError.textContent = state.channelError;
  els.channelList.replaceChildren(
    ...settings.blockedChannels.map((name) => {
      const li = document.createElement('li');
      const text = document.createElement('span');
      text.className = 'text';
      text.textContent = name;
      text.title = name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Unblock channel ${name}`);
      remove.addEventListener('click', () => void onRemoveChannel(name));
      li.append(text, remove);
      return li;
    }),
  );
  els.channelEmpty.hidden = settings.blockedChannels.length > 0;
  const current = state.currentChannel;
  const alreadyBlocked =
    current !== null && settings.blockedChannels.some((c) => normalize(c) === normalize(current));
  els.blockThis.hidden = current === null || alreadyBlocked;
  els.blockThis.textContent = current === null ? '' : `Block this channel: ${current}`;

  els.undoBar.hidden = state.undo === null;
  if (state.undo) els.undoText.textContent = `Removed “${state.undo.rule.text}”`;

  const status = statusFor(settings, state.supported ? state.hidden : null);
  els.statusText.textContent = status.text;
  els.dot.className = `dot ${status.dot === 'off' ? '' : status.dot}`.trim();
  els.pageNote.hidden = state.supported;
  els.pageNote.textContent = state.supported ? '' : 'This page is not supported. You can still edit your rules.';
}

/** Runs a storage write; on failure shows the banner instead of throwing. */
async function save<T>(task: () => Promise<T>): Promise<T | null> {
  try {
    const result = await task();
    state.banner = '';
    return result;
  } catch (error) {
    console.error('[VFF] save failed', error);
    state.banner = 'Could not save. Try again.';
    render();
    return null;
  }
}

async function onAdd(): Promise<void> {
  const result = await save(() => addRule(activeKind(state.settings), els.input.value));
  if (!result) return;
  if (!result.ok) {
    state.error = errorText(result.reason);
    render();
    els.input.focus();
    return;
  }
  state.error = '';
  state.settings = result.settings;
  els.input.value = '';
  render();
  els.input.focus();
  scheduleStatusRefresh();
}

async function onAddChannel(name: string): Promise<void> {
  const result = await save(() => addChannel(name));
  if (!result) return;
  if (!result.ok) {
    state.channelError = errorText(result.reason);
    render();
    els.channelInput.focus();
    return;
  }
  state.channelError = '';
  state.settings = result.settings;
  els.channelInput.value = '';
  render();
  scheduleStatusRefresh();
}

async function onRemoveChannel(name: string): Promise<void> {
  const next = await save(() => removeChannel(name));
  if (next) state.settings = next;
  render();
  scheduleStatusRefresh();
}

async function onRemove(kind: RuleKind, rule: Rule): Promise<void> {
  const list = kind === 'focus' ? state.settings.focusRules : state.settings.blockRules;
  const index = list.findIndex((r) => r.id === rule.id);
  const next = await save(() => removeRule(kind, rule.id));
  if (!next) return;
  if (state.undo) window.clearTimeout(state.undo.timer);
  const timer = window.setTimeout(() => {
    state.undo = null;
    render();
  }, UNDO_MS);
  state.undo = { kind, rule, index, timer };
  state.settings = next;
  render();
  scheduleStatusRefresh();
}

async function onUndo(): Promise<void> {
  const undo = state.undo;
  if (!undo) return;
  window.clearTimeout(undo.timer);
  state.undo = null;
  const next = await save(() => restoreRule(undo.kind, undo.rule, undo.index));
  if (next) state.settings = next;
  render();
  scheduleStatusRefresh();
}

async function change(patch: Partial<Settings>): Promise<void> {
  const next = await save(() => updateSettings(patch));
  if (next) {
    state.settings = next;
    state.error = '';
  }
  render();
  scheduleStatusRefresh();
}

/** Ask the active tab how many cards are hidden. Fails quietly on unsupported pages. */
async function refreshPageStatus(): Promise<void> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined) throw new Error('no active tab');
    const timeout = new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('timeout')), 600));
    const response: unknown = await Promise.race([
      chrome.tabs.sendMessage(tab.id, { type: 'VFF_GET_STATUS' }),
      timeout,
    ]);
    if (!isStatusResponse(response)) throw new Error('bad response');
    state.hidden = response.hidden;
    state.supported = true;
    try {
      const reply: unknown = await chrome.tabs.sendMessage(tab.id, { type: 'VFF_GET_CHANNEL' });
      state.currentChannel = isChannelResponse(reply) ? reply.channel : null;
    } catch {
      state.currentChannel = null;
    }
  } catch {
    state.hidden = null;
    state.supported = false;
    state.currentChannel = null;
  }
  render();
}

let refreshTimer = 0;
/** The content script rescans on its next animation frame, so wait briefly before asking. */
function scheduleStatusRefresh(): void {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => void refreshPageStatus(), 250);
}

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  void onAdd();
});
els.input.addEventListener('input', () => {
  if (state.error) {
    state.error = '';
    els.error.textContent = '';
  }
});
els.master.addEventListener('change', () => void change({ enabled: els.master.checked }));
// Modes are mutually exclusive: switching one on switches the other off.
els.block.addEventListener('change', () => void change({ mode: els.block.checked ? 'block' : 'off' }));
els.focus.addEventListener('change', () => void change({ mode: els.focus.checked ? 'focus' : 'off' }));
els.shorts.addEventListener('change', () => void change({ blockShorts: els.shorts.checked }));
const siteToggles = [
  [els.siteYoutube, 'youtube'],
  [els.siteInstagram, 'instagram'],
  [els.siteX, 'x'],
] as const;
for (const [input, site] of siteToggles) {
  input.addEventListener('change', () => void change({ sites: { ...state.settings.sites, [site]: input.checked } }));
}
els.action.addEventListener('change', () => void change({ action: els.action.value === 'blur' ? 'blur' : 'hide' }));
els.match.addEventListener('change', () => {
  const v = els.match.value;
  const match = v === 'word' || v === 'substring' ? v : 'phrase';
  void save(() => setMatchStrategy(match)).then((next) => {
    if (next) state.settings = next;
    render();
    scheduleStatusRefresh();
  });
});
els.channelForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void onAddChannel(els.channelInput.value);
});
els.channelInput.addEventListener('input', () => {
  if (state.channelError) {
    state.channelError = '';
    els.channelError.textContent = '';
  }
});
els.blockThis.addEventListener('click', () => {
  if (state.currentChannel !== null) void onAddChannel(state.currentChannel);
});
els.undoButton.addEventListener('click', () => void onUndo());

subscribe((next) => {
  state.settings = next;
  render();
});

async function init(): Promise<void> {
  try {
    state.settings = await getSettings();
  } catch (error) {
    console.error('[VFF] could not load settings', error);
    state.banner = 'Could not load your settings.';
  }
  render();
  els.input.focus();
  void refreshPageStatus();
}

void init();
