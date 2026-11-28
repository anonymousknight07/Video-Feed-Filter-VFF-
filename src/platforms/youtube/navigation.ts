/**
 * YouTube is a single-page app: the URL changes without a page load.
 * `yt-navigate-finish` is unofficial, so a popstate listener and a 1 s URL poll back it up.
 */
export function onNavigate(callback: () => void): () => void {
  let last = location.href;

  const fire = (): void => {
    last = location.href;
    callback();
  };
  const poll = (): void => {
    if (location.href !== last) fire();
  };

  document.addEventListener('yt-navigate-finish', fire);
  window.addEventListener('popstate', fire);
  const timer = window.setInterval(poll, 1000);

  return () => {
    document.removeEventListener('yt-navigate-finish', fire);
    window.removeEventListener('popstate', fire);
    window.clearInterval(timer);
  };
}
