/**
 * Single-page apps change the URL without a page load. There is no official event, so combine
 * the Navigation API (where present), popstate, and a 1 s URL poll as the safety net.
 */
export function onUrlChange(callback: () => void): () => void {
  let last = location.href;
  const fire = (): void => {
    last = location.href;
    callback();
  };
  const poll = (): void => {
    if (location.href !== last) fire();
  };

  const nav = (window as unknown as { navigation?: EventTarget }).navigation;
  nav?.addEventListener('navigatesuccess', fire);
  window.addEventListener('popstate', fire);
  const timer = window.setInterval(poll, 1000);

  return () => {
    nav?.removeEventListener('navigatesuccess', fire);
    window.removeEventListener('popstate', fire);
    window.clearInterval(timer);
  };
}
