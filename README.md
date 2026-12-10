# Video Feed Filter

<img src="assets/icons/icon128.png" alt="Video Feed Filter icon" width="96" align="right" />

**Block unwanted videos. Keep the topics you care about.**

Video Feed Filter is a Chrome extension that cleans up your YouTube, Instagram and X feeds using words that *you* choose. Use it to dodge spoilers ("Avengers Doomsday", "GTA VI"), cut out topics you are sick of, or flip it around and see **only** the topics you want. Everything runs on your computer: no accounts, no tracking, no network requests.

> Independent project. Not affiliated with, endorsed by, or sponsored by YouTube or Google.

## What it does

| | |
| --- | --- |
| **Block Mode** | Hides (or blurs) any video, post or Short whose title or channel matches one of your words. |
| **Focus Mode** | The reverse: only items that match your topics stay visible. An empty topic list hides nothing, so you can never blank your feed by accident. |
| **Hide or blur** | Blurred items get a **Show** button so you can peek on purpose. Clicking it does not start the video. |
| **Block channels** | Hide or blur everything from a channel, whatever the title. Add its exact name in the popup, or open one of its videos and press **Block this channel**. |
| **Block Shorts** | Removes Shorts shelves, Shorts videos in feeds and search, and the Shorts menu entry. Shorts links open as normal videos. |
| **Community posts** | The "Latest YouTube posts" cards are filtered by the same words. |
| **Smart matching** | Ignores capitals, punctuation and accents. `GTA VI`, `gta-vi` and `#GTAVI` are one rule. |
| **Instagram and X** | Posts on instagram.com and x.com / twitter.com are matched on their text or caption and account name, using the same word lists. Each site has its own on/off switch in the popup. Selectors for both sites are unverified; see `src/platforms/x/selectors.ts` and `src/platforms/instagram/selectors.ts`. |
| **Live** | Videos that load as you scroll are filtered automatically. Changes in the popup apply to open tabs instantly. |

## Install (from source)

You need [Node.js](https://nodejs.org) 20 or newer and Google Chrome.

```powershell
npm install
npm run build
```

1. Open `chrome://extensions` and switch on **Developer mode** (top right).
2. Click **Load unpacked** and choose the **`dist`** folder (not `src`).
3. Open [youtube.com](https://www.youtube.com). Pin the extension from the puzzle-piece menu for quick access.

After changing the code, run `npm run build`, press the circular reload arrow on the extension's card, then refresh YouTube.

## How to use it

1. **Click the extension icon.**
2. **Pick a mode.** Turn on **Block Mode** (hide what matches) or **Focus Mode** (show only what matches). Only one can be on at a time. The master switch at the top turns everything off without losing your lists.
3. **Add words.** Type a word or phrase and press **Enter**. Duplicates are rejected ("GTA VI" and "gta-vi" count as the same).
4. **Look at YouTube.** Matching items change straight away, no refresh needed.
5. **Remove a word** with the **×** next to it. An **Undo** bar appears for five seconds.

**Blocking a channel** (Block Mode): type the channel's name under **Channels to block**, or, while watching one of its videos, press the **Block this channel: …** button that appears in the popup. Channels match by exact name (case and punctuation ignored), so blocking "ONE Media" does not touch "ONE Media Fans". They follow your **When matched** choice (hide or blur), and an open video from a blocked channel is paused and covered.

The popup keeps a separate list for each mode, so switching modes never loses either list.

### Examples

**Avoiding spoilers (Block Mode).** Add `Avengers Doomsday`. These are hidden:

- *Avengers Doomsday Official Trailer*
- *What Happens in AVENGERS: DOOMSDAY?*
- *Magneto removes Dr. Doom's mask #avengersdoomsday*

These are not: *Avengers Endgame Rewatch*, *Doomsday Preppers* (only part of the phrase matches).

**Seeing only what you like (Focus Mode).** Add `Tesla`, `Elon Musk`, `Electric Vehicles`. Only items whose title **or channel name** contain one of those stay visible. "Weekend Vlog" from the channel "Tesla Owners Club" stays too, because the channel matches.

### Settings in the popup

| Setting | Meaning |
| --- | --- |
| **When matched** | *Hide* removes the item and the grid closes the gap. *Blur* keeps the item but obscures it, with a **Show** button. |
| **Match: Whole phrase** (default) | The words must appear together, in order. Fewest false hits. |
| **Match: Whole word** | Same as phrase for one word; it will not match "Teslas" when you typed "Tesla". |
| **Match: Contains anywhere** | Matches inside words too (`cat` matches "education"). Needed for languages written without spaces, such as Chinese or Japanese. |
| **Block YouTube Shorts** | Hides Shorts and redirects Shorts pages. Works independently of Block/Focus Mode. |

The status line at the bottom shows what is active and how many items are hidden on the current tab.

## Good to know

- **Only titles and channel names are checked** (post text and author for posts). Descriptions, tags, comments and transcripts are never read.
- **If YouTube can't be read, the item is shown.** The extension "fails open": it prefers missing a video over hiding something wrongly.
- **YouTube changes its page layout often.** If filtering suddenly stops working, the page's selectors need updating (see below). The page console prints `[VFF] no cards found; selectors may be outdated` when that happens.
- Chrome on a desktop is the supported setup. Other Chromium browsers (Edge, Brave) should load the same `dist` folder.

## Mobile

The official YouTube app cannot run extensions, and Chrome for Android does not support them either. The workable route is **Firefox for Android** with `m.youtube.com`:

```powershell
npm run build:firefox
```

Load the `dist-firefox` folder as a temporary add-on (`about:debugging`), or sign and publish it. Mobile support is experimental: the mobile selectors have not been verified against the live site.

## Privacy

Everything stays on your device. Your word lists are saved in the browser's extension storage; the extension makes no network requests and has no analytics. It asks for only two permissions: `storage` and access to `youtube.com`. Full text: [docs/PRIVACY.md](docs/PRIVACY.md).

## Publishing

The Chrome Web Store listing text, permission justifications and step-by-step publishing instructions are in [docs/STORE_LISTING.md](docs/STORE_LISTING.md). To build the upload file:

```powershell
npm run package
```

## For developers

```powershell
npm run watch       # rebuild on change
npm test            # unit and fixture tests (vitest + jsdom)
npm run typecheck   # strict TypeScript
npm run build:prod  # minified build
npm run package     # production zip in releases/
node scripts/make-icons.mjs   # regenerate the icons
```

| Path | Purpose |
| --- | --- |
| `src/core` | Pure engine: normalise, match, decide. No DOM or Chrome APIs. |
| `src/storage` | Typed settings in `chrome.storage.local`, validation, migration. |
| `src/platforms/youtube` | The only YouTube-specific code. **All selectors live in `selectors.ts`.** |
| `src/content` | Observer, per-card pipeline, hide/blur and Shorts CSS. |
| `src/popup`, `src/background` | Toolbar popup and install/migrate worker. |
| `tests` | Engine, storage, adapter fixtures, pipeline, observer. |
| `docs` | The original development guide, store listing, privacy policy. |

**When YouTube changes its layout:** open DevTools on the broken page, find the card's element name and the title/channel elements, update `src/platforms/youtube/selectors.ts`, replace the matching fixture in `tests/platforms/youtube/fixtures` with a real copy of the card's HTML, and run `npm test`. Several selectors (community posts, Shorts, mobile) are marked "unverified" in that file.

The design follows `docs/VIDEO_FEED_FILTER_EXTENSION_GUIDE.docx`. Version 2 and 3 ideas from the guide (pause, channel rules, exceptions, categories, import/export, statistics, schedules) are not built yet, but the stored settings already reserve the fields.
