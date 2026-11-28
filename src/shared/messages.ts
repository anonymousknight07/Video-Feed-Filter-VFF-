/** Popup -> content script. Everything else travels through chrome.storage. */
export interface GetStatusMessage {
  type: 'VFF_GET_STATUS';
}

export type Message = GetStatusMessage;

export interface StatusResponse {
  type: 'VFF_STATUS';
  hidden: number;
}

export function isMessage(x: unknown): x is Message {
  return typeof x === 'object' && x !== null && (x as { type?: unknown }).type === 'VFF_GET_STATUS';
}

export function isStatusResponse(x: unknown): x is StatusResponse {
  if (typeof x !== 'object' || x === null) return false;
  const r = x as { type?: unknown; hidden?: unknown };
  return r.type === 'VFF_STATUS' && typeof r.hidden === 'number' && Number.isFinite(r.hidden);
}
