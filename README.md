# Video Feed Filter

Chrome (Manifest V3) extension that hides or blurs YouTube videos by keyword (**Block Mode**), or shows only the topics you care about (**Focus Mode**). Everything runs locally; there are no network calls. Built from `docs/VIDEO_FEED_FILTER_EXTENSION_GUIDE.docx` (MVP / Version 1).

## Run it

```powershell
npm install
npm run build        # outputs dist/
```

1. Open `chrome://extensions`, switch on **Developer mode**.
2. **Load unpacked** and choose the `dist` folder (not `src`).
3. Open YouTube. After each rebuild: press Reload on the extension card, then refresh the YouTube tab.

`npm run watch` rebuilds on change. `npm test` and `npm run typecheck` run the checks.

## Layout

| Path | Purpose |
| --- | --- |
| `src/core` | Pure engine: normalise, match (phrase / word / substring), decide. No DOM or Chrome APIs. |
| `src/storage` | Typed settings in `chrome.storage.local`, defaults, validation, migration. |
| `src/platforms/youtube` | The only place with YouTube knowledge. **All selectors are in `selectors.ts`.** |
| `src/content` | Observer, per-card pipeline, CSS for hide/blur. |
| `src/popup`, `src/background` | Toolbar popup and install/migrate worker. |
| `tests` | Vitest: engine, storage, adapter fixtures, pipeline, observer. |

## Important: verify the YouTube selectors

YouTube publishes no DOM contract, so the selectors in `src/platforms/youtube/selectors.ts` come from the guide's examples and have **not** been checked against live YouTube. The fixtures in `tests/platforms/youtube/fixtures` are hand-written to match. If nothing is filtered, open DevTools on YouTube (guide Phase 6), fix `selectors.ts`, replace the fixtures with real `outerHTML` copies, and run `npm test`. The page console prints `[VFF] no cards found; selectors may be outdated` when this is the problem.

## Shorts and mobile

- **Block YouTube Shorts** (popup checkbox) hides Shorts shelves, Shorts cards in feeds and search, and the Shorts nav entry, and opens `/shorts/ID` pages as normal videos. The CSS is in `src/content/styles.css`.
- **Mobile:** the official YouTube app cannot run extensions. Firefox for Android can: run `npm run build:firefox`, then load `dist-firefox` (temporary add-on via `about:debugging`, or sign/publish it) and browse `m.youtube.com`. The mobile selectors are unverified guesses; expect to adjust `selectors.ts` using remote debugging.
