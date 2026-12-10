"use strict";
(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };

  // src/shared/messages.ts
  function isMessage(x) {
    if (typeof x !== "object" || x === null) return false;
    const type = x.type;
    return type === "VFF_GET_STATUS" || type === "VFF_GET_CHANNEL";
  }
  var init_messages = __esm({
    "src/shared/messages.ts"() {
      "use strict";
    }
  });

  // src/platforms/shared/card-state.ts
  function setInert(card, on) {
    for (const child of Array.from(card.children)) {
      if (child.hasAttribute(UI_ATTR)) continue;
      if (on) {
        child.setAttribute("inert", "");
        child.setAttribute(INERT_MARK, "");
      } else if (child.hasAttribute(INERT_MARK)) {
        child.removeAttribute("inert");
        child.removeAttribute(INERT_MARK);
      }
    }
  }
  function removeRevealButton(card) {
    for (const child of Array.from(card.children)) {
      if (child.hasAttribute(UI_ATTR)) child.remove();
    }
  }
  function addRevealButton(card, label) {
    if (Array.from(card.children).some((c) => c.hasAttribute(UI_ATTR))) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "vff-reveal-btn";
    button.setAttribute(UI_ATTR, "");
    button.setAttribute("aria-label", label);
    button.textContent = "Show";
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      card.dataset.vffRevealed = "1";
      setInert(card, false);
      button.remove();
    });
    card.appendChild(button);
  }
  function applyCardVerdict(card, verdict, revealLabel) {
    if (!(card instanceof HTMLElement)) return;
    if (verdict === "show") {
      delete card.dataset.vffState;
      delete card.dataset.vffRevealed;
      setInert(card, false);
      removeRevealButton(card);
      return;
    }
    card.dataset.vffState = verdict;
    if (verdict === "hide") {
      setInert(card, false);
      removeRevealButton(card);
      return;
    }
    if (card.dataset.vffRevealed === void 0) {
      setInert(card, true);
      addRevealButton(card, revealLabel);
    }
  }
  function textOf(el) {
    return (el?.textContent ?? "").replace(/\s+/g, " ").trim();
  }
  var UI_ATTR, INERT_MARK;
  var init_card_state = __esm({
    "src/platforms/shared/card-state.ts"() {
      "use strict";
      UI_ATTR = "data-vff-ui";
      INERT_MARK = "data-vff-inert";
    }
  });

  // src/platforms/shared/navigation.ts
  function onUrlChange(callback) {
    let last = location.href;
    const fire = () => {
      last = location.href;
      callback();
    };
    const poll = () => {
      if (location.href !== last) fire();
    };
    const nav = window.navigation;
    nav?.addEventListener("navigatesuccess", fire);
    window.addEventListener("popstate", fire);
    const timer = window.setInterval(poll, 1e3);
    return () => {
      nav?.removeEventListener("navigatesuccess", fire);
      window.removeEventListener("popstate", fire);
      window.clearInterval(timer);
    };
  }
  var init_navigation = __esm({
    "src/platforms/shared/navigation.ts"() {
      "use strict";
    }
  });

  // src/platforms/instagram/selectors.ts
  var IG_SELECTORS, IG_RESERVED_PATHS;
  var init_selectors = __esm({
    "src/platforms/instagram/selectors.ts"() {
      "use strict";
      IG_SELECTORS = {
        /** One feed post or post page. */
        card: "article",
        /** The post header, which holds the account link. */
        header: "header",
        /** Elements that may hold the caption text. */
        captionCandidates: 'h1, span[dir="auto"]',
        /** A caption candidate inside any of these is not the caption (buttons, comments, links, times). */
        captionExclude: 'header, button, [role="button"], ul, time, a',
        /** Long-lived container for the feed. */
        feedRoot: ["main"]
      };
      IG_RESERVED_PATHS = /* @__PURE__ */ new Set([
        "explore",
        "reels",
        "reel",
        "p",
        "tv",
        "stories",
        "direct",
        "accounts",
        "about",
        "legal",
        "web"
      ]);
    }
  });

  // src/platforms/instagram/adapter.ts
  function isElement(node) {
    return typeof node === "object" && node !== null && node.nodeType === 1;
  }
  function outermostCard(card) {
    let current = card;
    let parent = current.parentElement?.closest(IG_SELECTORS.card) ?? null;
    while (parent) {
      current = parent;
      parent = current.parentElement?.closest(IG_SELECTORS.card) ?? null;
    }
    return current;
  }
  function accountOf(card) {
    const scope = card.querySelector(IG_SELECTORS.header) ?? card;
    for (const link of Array.from(scope.querySelectorAll('a[href^="/"]'))) {
      const match = PROFILE_HREF.exec(link.getAttribute("href") ?? "");
      const first = match?.[1];
      if (!first || IG_RESERVED_PATHS.has(first.toLowerCase())) continue;
      const text = textOf(link);
      if (text !== "") return text;
    }
    return "";
  }
  function captionOf(card, account) {
    let best = "";
    for (const el of Array.from(card.querySelectorAll(IG_SELECTORS.captionCandidates))) {
      if (el.closest(IG_SELECTORS.captionExclude)) continue;
      const text = textOf(el);
      if (text.length > best.length) best = text;
    }
    if (account !== "" && best.toLowerCase().startsWith(account.toLowerCase())) {
      best = best.slice(account.length).trim();
    }
    return best;
  }
  var HOSTS, PROFILE_HREF, instagramAdapter;
  var init_adapter = __esm({
    "src/platforms/instagram/adapter.ts"() {
      "use strict";
      init_card_state();
      init_navigation();
      init_selectors();
      HOSTS = /* @__PURE__ */ new Set(["www.instagram.com", "instagram.com"]);
      PROFILE_HREF = /^\/([A-Za-z0-9._]+)\/?$/;
      instagramAdapter = {
        name: "instagram",
        siteKey: "instagram",
        matches(url) {
          return HOSTS.has(url.hostname);
        },
        getFeedRoot() {
          for (const selector of IG_SELECTORS.feedRoot) {
            const el = document.querySelector(selector);
            if (el) return el;
          }
          return null;
        },
        isCard(el) {
          return el.matches(IG_SELECTORS.card);
        },
        findCards(root) {
          const found = /* @__PURE__ */ new Set();
          if (isElement(root)) {
            const containing = root.closest(IG_SELECTORS.card);
            if (containing) found.add(outermostCard(containing));
          }
          for (const card of Array.from(root.querySelectorAll(IG_SELECTORS.card))) found.add(outermostCard(card));
          return Array.from(found);
        },
        extract(card) {
          const account = accountOf(card);
          const caption = captionOf(card, account);
          if (caption === "" && account === "") return null;
          return { title: caption, channel: account === "" ? null : account };
        },
        apply(card, verdict) {
          applyCardVerdict(card, verdict, "Show hidden post");
        },
        expectsCards(pathname) {
          return pathname === "/";
        },
        onNavigate: onUrlChange
      };
    }
  });

  // src/platforms/x/selectors.ts
  var X_SELECTORS;
  var init_selectors2 = __esm({
    "src/platforms/x/selectors.ts"() {
      "use strict";
      X_SELECTORS = {
        /** A post. */
        tweet: 'article[data-testid="tweet"]',
        /** Timeline row wrapper that holds one post; hidden as a whole so no empty padded row remains. */
        cell: '[data-testid="cellInnerDiv"]',
        /** Post text. The first match inside a post is the post's own text (quoted text comes later). */
        text: '[data-testid="tweetText"]',
        /** Display name and @handle. */
        user: '[data-testid="User-Name"]',
        /** Long-lived column that holds the timeline; the sidebar is outside it and is never touched. */
        feedRoot: ['[data-testid="primaryColumn"]', "main"]
      };
    }
  });

  // src/platforms/x/adapter.ts
  function isElement2(node) {
    return typeof node === "object" && node !== null && node.nodeType === 1;
  }
  function cardFor(tweet) {
    return tweet.closest(X_SELECTORS.cell) ?? tweet;
  }
  var HOSTS2, xAdapter;
  var init_adapter2 = __esm({
    "src/platforms/x/adapter.ts"() {
      "use strict";
      init_card_state();
      init_navigation();
      init_selectors2();
      HOSTS2 = /* @__PURE__ */ new Set(["x.com", "www.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com"]);
      xAdapter = {
        name: "x",
        siteKey: "x",
        matches(url) {
          return HOSTS2.has(url.hostname);
        },
        getFeedRoot() {
          for (const selector of X_SELECTORS.feedRoot) {
            const el = document.querySelector(selector);
            if (el) return el;
          }
          return null;
        },
        isCard(el) {
          return el.matches(X_SELECTORS.tweet) || el.matches(X_SELECTORS.cell) && el.querySelector(X_SELECTORS.tweet) !== null;
        },
        findCards(root) {
          const found = /* @__PURE__ */ new Set();
          if (isElement2(root)) {
            const tweet = root.closest(X_SELECTORS.tweet);
            if (tweet) found.add(cardFor(tweet));
            const cell = root.closest(X_SELECTORS.cell);
            if (cell?.querySelector(X_SELECTORS.tweet)) found.add(cell);
          }
          for (const tweet of Array.from(root.querySelectorAll(X_SELECTORS.tweet))) found.add(cardFor(tweet));
          return Array.from(found);
        },
        extract(card) {
          const tweet = card.matches(X_SELECTORS.tweet) ? card : card.querySelector(X_SELECTORS.tweet);
          if (!tweet) return null;
          const title = textOf(tweet.querySelector(X_SELECTORS.text));
          const user = textOf(tweet.querySelector(X_SELECTORS.user));
          if (title === "" && user === "") return null;
          return { title, channel: user === "" ? null : user };
        },
        apply(card, verdict) {
          applyCardVerdict(card, verdict, "Show hidden post");
        },
        expectsCards(pathname) {
          return pathname === "/home" || pathname === "/search" || /^\/[^/]+\/status\//.test(pathname);
        },
        onNavigate: onUrlChange
      };
    }
  });

  // src/platforms/youtube/navigation.ts
  function onNavigate(callback) {
    let last = location.href;
    const fire = () => {
      last = location.href;
      callback();
    };
    const poll = () => {
      if (location.href !== last) fire();
    };
    document.addEventListener("yt-navigate-finish", fire);
    window.addEventListener("popstate", fire);
    const timer = window.setInterval(poll, 1e3);
    return () => {
      document.removeEventListener("yt-navigate-finish", fire);
      window.removeEventListener("popstate", fire);
      window.clearInterval(timer);
    };
  }
  var init_navigation2 = __esm({
    "src/platforms/youtube/navigation.ts"() {
      "use strict";
    }
  });

  // src/platforms/youtube/selectors.ts
  var SELECTORS, CARD_SELECTOR;
  var init_selectors3 = __esm({
    "src/platforms/youtube/selectors.ts"() {
      "use strict";
      SELECTORS = {
        /** Video cards. Several markup generations coexist, so this is a list. */
        card: [
          "ytd-rich-item-renderer",
          // home grid
          "ytd-video-renderer",
          // search results
          "ytd-compact-video-renderer",
          // watch-page sidebar
          "ytd-grid-video-renderer",
          // subscriptions / channel grids
          "yt-lockup-view-model",
          // newer lockup layout
          "ytd-post-renderer",
          // community posts ("Latest YouTube posts" shelf) - UNVERIFIED
          "ytd-backstage-post-thread-renderer",
          // posts on a channel's Posts tab - UNVERIFIED
          // m.youtube.com (mobile web) - UNVERIFIED guesses
          "ytm-rich-item-renderer",
          "ytm-video-with-context-renderer",
          "ytm-compact-video-renderer"
        ],
        /** Tried in order; the first element with readable text wins. */
        title: [
          '[id="video-title"]',
          // attribute form: ids repeat on every card, and #id scoping is unreliable
          ".yt-lockup-metadata-view-model-wiz__title",
          "yt-lockup-metadata-view-model h3",
          "a[href*='/watch'][title]",
          "a[href*='/watch'][aria-label]",
          '[id="home-content-text"]',
          // community post body (unverified)
          '[id="content-text"]',
          ".media-item-headline",
          // mobile (unverified)
          ".compact-media-item-headline",
          "ytm-media-item h3"
        ],
        /** Specific sub-elements first: ytd-channel-name also holds a duplicate tooltip text. */
        channel: [
          '[id="author-text"]',
          // community post author (unverified)
          "ytd-channel-name yt-formatted-string a",
          'ytd-channel-name [id="text"]',
          "ytd-channel-name a",
          "ytd-channel-name",
          ".yt-content-metadata-view-model-wiz__metadata-text",
          "a[href^='/@']",
          "ytm-badge-and-byline-renderer .yt-core-attributed-string",
          // mobile (unverified)
          "ytm-badge-and-byline-renderer"
        ],
        /** The video page's main player, title and channel (UNVERIFIED). */
        watchPlayer: ["ytd-player", "#player"],
        watchTitle: ["ytd-watch-metadata h1", "h1.ytd-watch-metadata", "#above-the-fold #title h1"],
        watchChannel: [
          "ytd-watch-metadata ytd-channel-name a",
          "ytd-watch-metadata ytd-channel-name",
          "#owner ytd-channel-name a"
        ],
        /** Long-lived page container; the observer attaches here. */
        feedRoot: ["ytd-page-manager", "ytm-app"]
      };
      CARD_SELECTOR = SELECTORS.card.join(",");
    }
  });

  // src/platforms/youtube/adapter.ts
  function isElement3(node) {
    return node.nodeType === 1;
  }
  function firstText(card, selectors) {
    for (const selector of selectors) {
      const el = card.querySelector(selector);
      if (!el) continue;
      const text = (el.textContent ?? "").replace(/\s+/g, " ").trim() || el.getAttribute("title")?.trim() || el.getAttribute("aria-label")?.trim();
      if (text) return text;
    }
    return null;
  }
  function outermostCard2(card) {
    let current = card;
    let parent = current.parentElement?.closest(CARD_SELECTOR) ?? null;
    while (parent) {
      current = parent;
      parent = current.parentElement?.closest(CARD_SELECTOR) ?? null;
    }
    return current;
  }
  var youtubeAdapter;
  var init_adapter3 = __esm({
    "src/platforms/youtube/adapter.ts"() {
      "use strict";
      init_card_state();
      init_navigation2();
      init_selectors3();
      youtubeAdapter = {
        name: "youtube",
        siteKey: "youtube",
        matches(url) {
          return url.hostname === "www.youtube.com" || url.hostname === "m.youtube.com";
        },
        getFeedRoot() {
          for (const selector of SELECTORS.feedRoot) {
            const el = document.querySelector(selector);
            if (el) return el;
          }
          return null;
        },
        isCard(el) {
          return el.matches(CARD_SELECTOR);
        },
        findCards(root) {
          const found = /* @__PURE__ */ new Set();
          if ("closest" in root && isElement3(root)) {
            const containing = root.closest(CARD_SELECTOR);
            if (containing) found.add(outermostCard2(containing));
          }
          for (const card of Array.from(root.querySelectorAll(CARD_SELECTOR))) {
            found.add(outermostCard2(card));
          }
          return Array.from(found);
        },
        extract(card) {
          const title = firstText(card, SELECTORS.title);
          const channel = firstText(card, SELECTORS.channel);
          if (title === null && channel === null) return null;
          return { title: title ?? "", channel };
        },
        apply(card, verdict) {
          applyCardVerdict(card, verdict, "Show hidden video");
        },
        expectsCards(pathname) {
          return pathname === "/" || pathname === "/results" || pathname === "/watch" || pathname.startsWith("/feed/");
        },
        findWatchPlayer() {
          if (location.pathname !== "/watch") return null;
          for (const selector of SELECTORS.watchPlayer) {
            const el = document.querySelector(selector);
            if (el) return el;
          }
          return null;
        },
        extractWatch() {
          if (location.pathname !== "/watch") return null;
          const root = document.documentElement;
          const title = firstText(root, SELECTORS.watchTitle);
          const channel = firstText(root, SELECTORS.watchChannel);
          if (title === null && channel === null) return null;
          return { title: title ?? "", channel };
        },
        onNavigate
      };
    }
  });

  // src/platforms/index.ts
  function pickAdapter(url) {
    return ADAPTERS.find((a) => a.matches(url)) ?? null;
  }
  var ADAPTERS;
  var init_platforms = __esm({
    "src/platforms/index.ts"() {
      "use strict";
      init_adapter();
      init_adapter2();
      init_adapter3();
      ADAPTERS = [youtubeAdapter, xAdapter, instagramAdapter];
    }
  });

  // src/core/normalize.ts
  function normalize(input) {
    let s = input.normalize("NFKC").toLowerCase();
    s = s.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "");
    s = s.replace(/['‘’`]/g, "");
    s = s.replace(/[^\p{L}\p{N}]+/gu, " ");
    return s.trim();
  }
  var init_normalize = __esm({
    "src/core/normalize.ts"() {
      "use strict";
    }
  });

  // src/shared/constants.ts
  var SCHEMA_VERSION, STORAGE_KEY, MAX_RULE_LENGTH, MAX_RULES;
  var init_constants = __esm({
    "src/shared/constants.ts"() {
      "use strict";
      SCHEMA_VERSION = 2;
      STORAGE_KEY = "vffSettings";
      MAX_RULE_LENGTH = 200;
      MAX_RULES = 5e3;
    }
  });

  // src/storage/defaults.ts
  var DEFAULTS;
  var init_defaults = __esm({
    "src/storage/defaults.ts"() {
      "use strict";
      init_constants();
      DEFAULTS = {
        schemaVersion: SCHEMA_VERSION,
        enabled: true,
        blockShorts: false,
        sites: { youtube: true, instagram: true, x: true },
        mode: "off",
        action: "hide",
        defaultMatch: "phrase",
        blockRules: [],
        focusRules: [],
        blockedChannels: [],
        allowedChannels: [],
        pausedUntil: null,
        rulesVersion: 0
      };
    }
  });

  // src/storage/migrate.ts
  var init_migrate = __esm({
    "src/storage/migrate.ts"() {
      "use strict";
      init_constants();
    }
  });

  // src/core/types.ts
  var SITE_KEYS;
  var init_types = __esm({
    "src/core/types.ts"() {
      "use strict";
      SITE_KEYS = ["youtube", "instagram", "x"];
    }
  });

  // src/storage/schema.ts
  function oneOf(value, allowed, fallback) {
    return typeof value === "string" && allowed.includes(value) ? value : fallback;
  }
  function isRecord(x) {
    return typeof x === "object" && x !== null && !Array.isArray(x);
  }
  function sanitizeRules(raw, fallbackMatch) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (const item of raw) {
      if (out.length >= MAX_RULES) break;
      if (!isRecord(item)) continue;
      const { id, text, match, enabled } = item;
      if (typeof id !== "string" || id === "" || typeof text !== "string") continue;
      if (text.length > MAX_RULE_LENGTH) continue;
      const normalized = normalize(text);
      if (normalized === "" || seen.has(normalized)) continue;
      seen.add(normalized);
      out.push({
        id,
        text,
        normalized,
        match: oneOf(match, MATCHES, fallbackMatch),
        enabled: typeof enabled === "boolean" ? enabled : true
      });
    }
    return out;
  }
  function sanitizeStrings(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (const s of raw) {
      if (out.length >= MAX_RULES) break;
      if (typeof s !== "string" || s.length > MAX_RULE_LENGTH) continue;
      const n = normalize(s);
      if (n === "" || seen.has(n)) continue;
      seen.add(n);
      out.push(s);
    }
    return out;
  }
  function sanitizeSites(raw) {
    const o = isRecord(raw) ? raw : {};
    const out = { ...DEFAULTS.sites };
    for (const key of SITE_KEYS) out[key] = typeof o[key] === "boolean" ? o[key] : true;
    return out;
  }
  function sanitizeSettings(raw) {
    const o = isRecord(raw) ? raw : {};
    const defaultMatch = oneOf(o.defaultMatch, MATCHES, DEFAULTS.defaultMatch);
    return {
      schemaVersion: SCHEMA_VERSION,
      enabled: typeof o.enabled === "boolean" ? o.enabled : DEFAULTS.enabled,
      blockShorts: typeof o.blockShorts === "boolean" ? o.blockShorts : DEFAULTS.blockShorts,
      sites: sanitizeSites(o.sites),
      mode: oneOf(o.mode, MODES, DEFAULTS.mode),
      action: oneOf(o.action, ACTIONS, DEFAULTS.action),
      defaultMatch,
      blockRules: sanitizeRules(o.blockRules, defaultMatch),
      focusRules: sanitizeRules(o.focusRules, defaultMatch),
      blockedChannels: sanitizeStrings(o.blockedChannels),
      allowedChannels: sanitizeStrings(o.allowedChannels),
      pausedUntil: typeof o.pausedUntil === "number" && Number.isFinite(o.pausedUntil) ? o.pausedUntil : null,
      rulesVersion: typeof o.rulesVersion === "number" && Number.isInteger(o.rulesVersion) && o.rulesVersion >= 0 ? o.rulesVersion : DEFAULTS.rulesVersion
    };
  }
  var MODES, ACTIONS, MATCHES;
  var init_schema = __esm({
    "src/storage/schema.ts"() {
      "use strict";
      init_normalize();
      init_types();
      init_constants();
      init_defaults();
      MODES = ["off", "block", "focus"];
      ACTIONS = ["hide", "blur"];
      MATCHES = ["phrase", "word", "substring"];
    }
  });

  // src/storage/store.ts
  async function getSettings() {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return sanitizeSettings(result[STORAGE_KEY]);
  }
  function subscribe(callback) {
    const listener = (changes, area) => {
      if (area !== "local") return;
      const change = changes[STORAGE_KEY];
      if (!change) return;
      callback(sanitizeSettings(change.newValue));
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }
  var init_store = __esm({
    "src/storage/store.ts"() {
      "use strict";
      init_normalize();
      init_constants();
      init_defaults();
      init_migrate();
      init_schema();
    }
  });

  // src/core/matcher.ts
  function compileRule(rule) {
    const needle = normalize(rule.text);
    if (needle === "") return null;
    const joined = needle.includes(" ") ? needle.replace(/ /g, "") : null;
    return {
      id: rule.id,
      needle,
      padded: ` ${needle} `,
      joined,
      paddedJoined: joined === null ? null : ` ${joined} `,
      match: rule.match
    };
  }
  function compileRules(rules) {
    const out = [];
    for (const r of rules) {
      if (!r.enabled) continue;
      const c = compileRule(r);
      if (c) out.push(c);
    }
    return out;
  }
  function matchesRule(rule, haystack) {
    if (rule.match === "substring") {
      return haystack.includes(rule.needle) || rule.joined !== null && haystack.includes(rule.joined);
    }
    const padded = ` ${haystack} `;
    return padded.includes(rule.padded) || rule.paddedJoined !== null && padded.includes(rule.paddedJoined);
  }
  function normalizeCard(card) {
    return { title: normalize(card.title), channel: normalize(card.channel ?? "") };
  }
  function matchAny(rules, card) {
    for (const rule of rules) {
      if (card.title !== "" && matchesRule(rule, card.title)) return { rule, field: "title" };
      if (card.channel !== "" && matchesRule(rule, card.channel)) return { rule, field: "channel" };
    }
    return null;
  }
  var init_matcher = __esm({
    "src/core/matcher.ts"() {
      "use strict";
      init_normalize();
    }
  });

  // src/content/context.ts
  function normalizeAll(values) {
    return values.map(normalize).filter((v) => v !== "");
  }
  function buildContext(settings, site) {
    const siteOn = site === void 0 || settings.sites[site];
    const mode = settings.enabled && siteOn ? settings.mode : "off";
    return {
      mode,
      action: settings.action,
      pausedUntil: settings.pausedUntil,
      block: mode === "block" ? compileRules(settings.blockRules) : [],
      focus: mode === "focus" ? compileRules(settings.focusRules) : [],
      exceptions: [],
      blockedChannels: normalizeAll(settings.blockedChannels),
      allowedChannels: normalizeAll(settings.allowedChannels),
      rulesVersion: settings.rulesVersion
    };
  }
  var init_context = __esm({
    "src/content/context.ts"() {
      "use strict";
      init_normalize();
      init_matcher();
    }
  });

  // src/content/observer.ts
  function createFeedObserver(adapter, onCards, onRootChanged) {
    const pending = /* @__PURE__ */ new Set();
    let scheduled = false;
    let current = null;
    const observer = new MutationObserver(onMutations);
    function attach() {
      const root = adapter.getFeedRoot() ?? document.documentElement;
      if (root === current) return false;
      observer.disconnect();
      current = root;
      observer.observe(root, { childList: true, subtree: true });
      return true;
    }
    function onMutations(records) {
      for (const record of records) {
        if (record.addedNodes.length === 0) continue;
        for (const node of Array.from(record.addedNodes)) {
          if (node.nodeType === 1) {
            const el = node;
            if (!el.hasAttribute("data-vff-ui")) pending.add(el);
          } else if (record.target.nodeType === 1) {
            pending.add(record.target);
          }
        }
      }
      if (current === document.documentElement && adapter.getFeedRoot()) {
        if (attach()) onRootChanged();
      }
      if (pending.size > 0 && !scheduled) {
        scheduled = true;
        requestAnimationFrame(flush);
      }
    }
    function flush() {
      scheduled = false;
      const nodes = Array.from(pending);
      pending.clear();
      const cards = /* @__PURE__ */ new Set();
      for (const node of nodes) {
        if (!node.isConnected) continue;
        for (const card of adapter.findCards(node)) cards.add(card);
      }
      if (cards.size > 0) onCards(cards);
    }
    return {
      start() {
        attach();
      },
      reattach() {
        return attach();
      },
      stop() {
        observer.disconnect();
        current = null;
        pending.clear();
      }
    };
  }
  var init_observer = __esm({
    "src/content/observer.ts"() {
      "use strict";
    }
  });

  // src/core/decide.ts
  function decide(ctx, card, now = Date.now()) {
    if (ctx.mode === "off") return "show";
    if (ctx.pausedUntil !== null && now < ctx.pausedUntil) return "show";
    if (card === null) return "show";
    const n = normalizeCard(card);
    if (n.title === "" && n.channel === "") return "show";
    if (matchAny(ctx.exceptions, n)) return "show";
    if (ctx.mode === "block") {
      if (n.channel !== "" && ctx.blockedChannels.includes(n.channel)) return ctx.action;
      if (matchAny(ctx.block, n)) return ctx.action;
      return "show";
    }
    if (ctx.focus.length === 0 && ctx.allowedChannels.length === 0) return "show";
    if (n.channel !== "" && ctx.allowedChannels.includes(n.channel)) return "show";
    if (matchAny(ctx.focus, n)) return "show";
    return ctx.action;
  }
  var init_decide = __esm({
    "src/core/decide.ts"() {
      "use strict";
      init_matcher();
    }
  });

  // src/content/pipeline.ts
  function keyOf(text) {
    return text ? `${text.title}|${text.channel ?? ""}` : "";
  }
  function createPipeline(adapter, initial) {
    let ctx = initial;
    const queue = /* @__PURE__ */ new Set();
    const retries = /* @__PURE__ */ new WeakMap();
    let scheduled = false;
    let warned = false;
    function scheduleRetry(card) {
      const tries = retries.get(card) ?? 0;
      if (tries >= MAX_RETRIES) return;
      retries.set(card, tries + 1);
      setTimeout(() => {
        if (card.isConnected) enqueue([card]);
      }, RETRY_DELAY_MS);
    }
    function processCard(card) {
      try {
        const text = adapter.extract(card);
        const key = keyOf(text);
        const version = String(ctx.rulesVersion);
        const el = card;
        if (el.dataset.vffV === version && el.dataset.vffKey === key) return;
        if (el.dataset.vffKey !== void 0 && el.dataset.vffKey !== key) {
          delete el.dataset.vffRevealed;
        }
        adapter.apply(card, decide(ctx, text));
        if (text !== null && text.title !== "") {
          el.dataset.vffV = version;
          el.dataset.vffKey = key;
        } else {
          delete el.dataset.vffV;
          delete el.dataset.vffKey;
          scheduleRetry(card);
        }
      } catch (error) {
        try {
          adapter.apply(card, "show");
        } catch {
        }
        if (!warned) {
          warned = true;
          console.warn("[VFF] error while processing a card; it was left visible", error);
        }
      }
    }
    function drain() {
      scheduled = false;
      let n = 0;
      for (const card of queue) {
        queue.delete(card);
        if (card.isConnected) processCard(card);
        if (++n >= BATCH_SIZE) break;
      }
      if (queue.size > 0) schedule();
    }
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(drain);
    }
    function enqueue(cards) {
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
        return document.querySelectorAll("[data-vff-state]").length;
      }
    };
  }
  var BATCH_SIZE, RETRY_DELAY_MS, MAX_RETRIES;
  var init_pipeline = __esm({
    "src/content/pipeline.ts"() {
      "use strict";
      init_decide();
      BATCH_SIZE = 50;
      RETRY_DELAY_MS = 250;
      MAX_RETRIES = 5;
    }
  });

  // src/content/watch.ts
  function createWatchGuard(adapter, initial) {
    let ctx = initial;
    let blocking = false;
    let revealedKey = null;
    let current = null;
    const pauseAll = () => {
      document.querySelectorAll("video").forEach((v) => {
        if (!v.paused) v.pause();
      });
    };
    document.addEventListener(
      "play",
      () => {
        if (blocking) pauseAll();
      },
      true
    );
    function clear() {
      blocking = false;
      if (!current) return;
      current.player.removeAttribute("data-vff-player");
      current.cover.remove();
      current = null;
    }
    function block(player, verdict, key) {
      if (current && current.player !== player) clear();
      blocking = true;
      pauseAll();
      player.setAttribute("data-vff-player", verdict);
      if (current) return;
      const cover = document.createElement("div");
      cover.className = "vff-player-cover";
      cover.setAttribute(UI_ATTR2, "");
      const message = document.createElement("p");
      message.textContent = "Blocked by Video Feed Filter";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "vff-reveal-btn";
      button.textContent = "Show video";
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        revealedKey = key;
        clear();
      });
      cover.append(message, button);
      player.appendChild(cover);
      current = { player, cover };
    }
    function check() {
      const player = adapter.findWatchPlayer?.() ?? null;
      const text = adapter.extractWatch?.() ?? null;
      if (!player || !text || ctx.mode !== "block") {
        clear();
        return;
      }
      const key = `${text.title}|${text.channel ?? ""}`;
      const verdict = decide(ctx, text);
      if (verdict === "show" || key === revealedKey) {
        clear();
        return;
      }
      block(player, verdict, key);
    }
    return {
      setContext(next) {
        ctx = next;
      },
      check
    };
  }
  var UI_ATTR2;
  var init_watch = __esm({
    "src/content/watch.ts"() {
      "use strict";
      init_decide();
      UI_ATTR2 = "data-vff-ui";
    }
  });

  // src/content/shorts.ts
  function shortsEnabled(settings) {
    return settings.enabled && settings.blockShorts;
  }
  function setShortsAttribute(on) {
    if (on) document.documentElement.setAttribute("data-vff-shorts", "");
    else document.documentElement.removeAttribute("data-vff-shorts");
  }
  function redirectShortsPage(on) {
    if (!on) return;
    const m = SHORT_PATH.exec(location.pathname);
    if (m?.[1]) location.replace(`/watch?v=${m[1]}`);
  }
  var SHORT_PATH;
  var init_shorts = __esm({
    "src/content/shorts.ts"() {
      "use strict";
      SHORT_PATH = /^\/shorts\/([\w-]{6,20})\/?$/;
    }
  });

  // src/content/index.ts
  var require_content = __commonJS({
    "src/content/index.ts"() {
      init_messages();
      init_platforms();
      init_store();
      init_context();
      init_observer();
      init_pipeline();
      init_watch();
      init_shorts();
      function domReady() {
        if (document.readyState !== "loading") return Promise.resolve();
        return new Promise((resolve) => document.addEventListener("DOMContentLoaded", () => resolve(), { once: true }));
      }
      async function main() {
        const adapter = pickAdapter(location);
        if (adapter === null) return;
        const settings = await getSettings();
        const isYoutube = adapter.siteKey === "youtube";
        let blockShorts = isYoutube && shortsEnabled(settings) && settings.sites.youtube;
        setShortsAttribute(blockShorts);
        redirectShortsPage(blockShorts);
        const pipeline = createPipeline(adapter, buildContext(settings, adapter.siteKey));
        const watchGuard = createWatchGuard(adapter, buildContext(settings, adapter.siteKey));
        await domReady();
        pipeline.rescanAll();
        const observer = createFeedObserver(
          adapter,
          (cards) => pipeline.enqueue(cards),
          () => pipeline.rescanAll()
        );
        observer.start();
        adapter.onNavigate(() => {
          observer.reattach();
          redirectShortsPage(blockShorts);
          pipeline.rescanAll();
          watchGuard.check();
        });
        subscribe((next) => {
          blockShorts = isYoutube && shortsEnabled(next) && next.sites.youtube;
          setShortsAttribute(blockShorts);
          redirectShortsPage(blockShorts);
          const ctx = buildContext(next, adapter.siteKey);
          pipeline.setContext(ctx);
          watchGuard.setContext(ctx);
          pipeline.rescanAll();
          watchGuard.check();
        });
        if (adapter.findWatchPlayer) {
          watchGuard.check();
          window.setInterval(() => watchGuard.check(), 800);
        }
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
          if (sender.id !== chrome.runtime.id) return;
          if (!isMessage(message)) return;
          if (message.type === "VFF_GET_CHANNEL") {
            const channel = adapter.extractWatch?.()?.channel ?? null;
            const reply = { type: "VFF_CHANNEL", channel: channel && channel.length <= 200 ? channel : null };
            sendResponse(reply);
            return;
          }
          const response = { type: "VFF_STATUS", hidden: pipeline.hiddenCount() };
          sendResponse(response);
        });
        window.setTimeout(() => {
          if (adapter.expectsCards?.(location.pathname) && adapter.findCards(document).length === 0) {
            console.warn("[VFF] no cards found; selectors may be outdated");
          }
        }, 6e3);
      }
      main().catch((error) => console.warn("[VFF] failed to start", error));
    }
  });
  require_content();
})();
