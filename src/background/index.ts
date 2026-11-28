import { initializeOnInstall, runMigration } from '../storage/store';

// Listeners are registered synchronously at top level so events are never missed after the
// worker restarts. No state is held in memory here: storage is the source of truth.
chrome.runtime.onInstalled.addListener((details) => {
  const task = details.reason === 'install' ? initializeOnInstall() : details.reason === 'update' ? runMigration() : null;
  task?.catch((error) => console.error('[VFF] setup failed', error));
});
