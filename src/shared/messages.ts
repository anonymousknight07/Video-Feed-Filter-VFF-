/** Popup -> content script. Everything else travels through chrome.storage. */
export interface GetStatusMessage {
  type: 'VFF_GET_STATUS';
}

/** Asks which channel owns the video open in the tab (for the "Block this channel" button). */
export interface GetChannelMessage {
  type: 'VFF_GET_CHANNEL';
}

export type Message = GetStatusMessage | GetChannelMessage;

export interface StatusResponse {
  type: 'VFF_STATUS';
  hidden: number;
}

export interface ChannelResponse {
  type: 'VFF_CHANNEL';
  channel: string | null;
}

export function isMessage(x: unknown): x is Message {
  if (typeof x !== 'object' || x === null) return false;
  const type = (x as { type?: unknown }).type;
  return type === 'VFF_GET_STATUS' || type === 'VFF_GET_CHANNEL';
}

export function isStatusResponse(x: unknown): x is StatusResponse {
  if (typeof x !== 'object' || x === null) return false;
  const r = x as { type?: unknown; hidden?: unknown };
  return r.type === 'VFF_STATUS' && typeof r.hidden === 'number' && Number.isFinite(r.hidden);
}

export function isChannelResponse(x: unknown): x is ChannelResponse {
  if (typeof x !== 'object' || x === null) return false;
  const r = x as { type?: unknown; channel?: unknown };
  return r.type === 'VFF_CHANNEL' && (r.channel === null || (typeof r.channel === 'string' && r.channel.length <= 200));
}
