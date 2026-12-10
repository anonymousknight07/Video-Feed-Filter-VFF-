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

  // src/shared/messages.ts
  function isStatusResponse(x) {
    if (typeof x !== "object" || x === null) return false;
    const r = x;
    return r.type === "VFF_STATUS" && typeof r.hidden === "number" && Number.isFinite(r.hidden);
  }
  function isChannelResponse(x) {
    if (typeof x !== "object" || x === null) return false;
    const r = x;
    return r.type === "VFF_CHANNEL" && (r.channel === null || typeof r.channel === "string" && r.channel.length <= 200);
  }
  var init_messages = __esm({
    "src/shared/messages.ts"() {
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
  async function write(next) {
    await chrome.storage.local.set({ [STORAGE_KEY]: next });
    return next;
  }
  async function updateSettings(update) {
    const current = await getSettings();
    const patch = typeof update === "function" ? update(current) : update;
    return write(sanitizeSettings({ ...current, ...patch, rulesVersion: current.rulesVersion + 1 }));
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
  function listKey(kind) {
    return kind === "block" ? "blockRules" : "focusRules";
  }
  async function addRule(kind, text) {
    const trimmed = text.trim();
    const normalized = normalize(trimmed);
    if (normalized === "") return { ok: false, reason: "empty" };
    if (trimmed.length > MAX_RULE_LENGTH) return { ok: false, reason: "too_long" };
    const current = await getSettings();
    const key = listKey(kind);
    const list = current[key];
    if (list.some((r) => r.normalized === normalized)) return { ok: false, reason: "duplicate" };
    if (list.length >= MAX_RULES) return { ok: false, reason: "too_many" };
    const rule = {
      id: crypto.randomUUID(),
      text: trimmed,
      normalized,
      match: current.defaultMatch,
      enabled: true
    };
    const settings = await write(
      sanitizeSettings({ ...current, [key]: [rule, ...list], rulesVersion: current.rulesVersion + 1 })
    );
    return { ok: true, settings, rule };
  }
  async function removeRule(kind, id) {
    const key = listKey(kind);
    return updateSettings((s) => ({ [key]: s[key].filter((r) => r.id !== id) }));
  }
  async function restoreRule(kind, rule, index) {
    const key = listKey(kind);
    return updateSettings((s) => {
      const list = s[key];
      if (list.some((r) => r.normalized === rule.normalized)) return {};
      const next = [...list];
      next.splice(Math.min(Math.max(index, 0), next.length), 0, rule);
      return { [key]: next };
    });
  }
  async function addChannel(name) {
    const trimmed = name.trim().replace(/\s+/g, " ");
    const normalized = normalize(trimmed);
    if (normalized === "") return { ok: false, reason: "empty" };
    if (trimmed.length > MAX_RULE_LENGTH) return { ok: false, reason: "too_long" };
    const current = await getSettings();
    if (current.blockedChannels.some((c) => normalize(c) === normalized)) return { ok: false, reason: "duplicate" };
    if (current.blockedChannels.length >= MAX_RULES) return { ok: false, reason: "too_many" };
    const settings = await write(
      sanitizeSettings({
        ...current,
        blockedChannels: [trimmed, ...current.blockedChannels],
        rulesVersion: current.rulesVersion + 1
      })
    );
    return { ok: true, settings };
  }
  async function removeChannel(name) {
    return updateSettings((s) => ({ blockedChannels: s.blockedChannels.filter((c) => c !== name) }));
  }
  async function setMatchStrategy(match) {
    return updateSettings((s) => ({
      defaultMatch: match,
      blockRules: s.blockRules.map((r) => ({ ...r, match })),
      focusRules: s.focusRules.map((r) => ({ ...r, match }))
    }));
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

  // src/popup/view.ts
  function activeKind(settings) {
    return settings.mode === "focus" ? "focus" : "block";
  }
  function plural(n, one, many) {
    return `${n} ${n === 1 ? one : many}`;
  }
  function statusFor(settings, hidden) {
    const suffix = hidden === null ? "" : ` \xB7 ${hidden} hidden`;
    if (!settings.enabled || settings.mode === "off") {
      return { text: "Filtering off.", dot: "off" };
    }
    if (settings.mode === "block") {
      const n2 = settings.blockRules.filter((r) => r.enabled).length;
      const channels = settings.blockedChannels.length;
      const channelText = channels > 0 ? ` \xB7 ${plural(channels, "channel", "channels")}` : "";
      return { text: `Block Mode on \xB7 ${plural(n2, "keyword", "keywords")}${channelText}${suffix}`, dot: "on" };
    }
    const n = settings.focusRules.filter((r) => r.enabled).length;
    if (n === 0) {
      return { text: "Focus Mode is on, but no topics are set. Nothing is hidden.", dot: "warn" };
    }
    return { text: `Focus Mode on \xB7 showing ${plural(n, "topic", "topics")}${suffix}`, dot: "on" };
  }
  function labelFor(kind) {
    return kind === "focus" ? "Topics to keep" : "Words to block";
  }
  function emptyTextFor(kind) {
    return kind === "focus" ? "No topics yet. Add one to start. Until then nothing is hidden." : "No blocked words yet. Type one above, for example: Avengers Doomsday.";
  }
  function errorText(reason) {
    switch (reason) {
      case "empty":
        return "Type something first";
      case "duplicate":
        return "Already in your list";
      case "too_long":
        return "That is too long (200 characters max)";
      case "too_many":
        return "Your list is full";
    }
  }
  var init_view = __esm({
    "src/popup/view.ts"() {
      "use strict";
    }
  });

  // src/popup/popup.ts
  var require_popup = __commonJS({
    "src/popup/popup.ts"() {
      init_normalize();
      init_messages();
      init_defaults();
      init_store();
      init_view();
      var UNDO_MS = 5e3;
      function byId(id) {
        const el = document.getElementById(id);
        if (!el) throw new Error(`popup.html is missing #${id}`);
        return el;
      }
      var els = {
        master: byId("masterToggle"),
        block: byId("blockToggle"),
        focus: byId("focusToggle"),
        shorts: byId("shortsToggle"),
        siteYoutube: byId("siteYoutube"),
        siteInstagram: byId("siteInstagram"),
        siteX: byId("siteX"),
        channelSection: byId("channelSection"),
        channelForm: byId("channelForm"),
        channelInput: byId("channelInput"),
        channelError: byId("channelError"),
        channelList: byId("channelList"),
        channelEmpty: byId("channelEmpty"),
        blockThis: byId("blockThisChannel"),
        form: byId("addForm"),
        input: byId("keywordInput"),
        label: byId("inputLabel"),
        error: byId("error"),
        list: byId("keywordList"),
        empty: byId("emptyState"),
        banner: byId("banner"),
        action: byId("actionSelect"),
        match: byId("matchSelect"),
        dot: byId("statusDot"),
        statusText: byId("statusText"),
        pageNote: byId("pageNote"),
        undoBar: byId("undoBar"),
        undoText: byId("undoText"),
        undoButton: byId("undoButton")
      };
      var state = {
        settings: DEFAULTS,
        error: "",
        banner: "",
        hidden: null,
        supported: true,
        undo: null,
        channelError: "",
        currentChannel: null
      };
      function render() {
        const { settings } = state;
        const kind = activeKind(settings);
        document.body.classList.toggle("mode-block", settings.enabled && settings.mode === "block");
        document.body.classList.toggle("mode-focus", settings.enabled && settings.mode === "focus");
        els.master.checked = settings.enabled;
        els.block.checked = settings.mode === "block";
        els.focus.checked = settings.mode === "focus";
        els.shorts.checked = settings.blockShorts;
        els.siteYoutube.checked = settings.sites.youtube;
        els.siteInstagram.checked = settings.sites.instagram;
        els.siteX.checked = settings.sites.x;
        els.action.value = settings.action;
        els.match.value = settings.defaultMatch;
        els.label.textContent = labelFor(kind);
        els.error.textContent = state.error;
        els.banner.hidden = state.banner === "";
        els.banner.textContent = state.banner;
        const rules = kind === "focus" ? settings.focusRules : settings.blockRules;
        els.list.replaceChildren(
          ...rules.map((rule) => {
            const li = document.createElement("li");
            const text = document.createElement("span");
            text.className = "text";
            text.textContent = rule.text;
            text.title = rule.text;
            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "\xD7";
            remove.setAttribute("aria-label", `Remove ${rule.text}`);
            remove.addEventListener("click", () => void onRemove(kind, rule));
            li.append(text, remove);
            return li;
          })
        );
        els.empty.hidden = rules.length > 0;
        els.empty.textContent = emptyTextFor(kind);
        els.channelSection.hidden = kind !== "block";
        els.channelError.textContent = state.channelError;
        els.channelList.replaceChildren(
          ...settings.blockedChannels.map((name) => {
            const li = document.createElement("li");
            const text = document.createElement("span");
            text.className = "text";
            text.textContent = name;
            text.title = name;
            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "\xD7";
            remove.setAttribute("aria-label", `Unblock channel ${name}`);
            remove.addEventListener("click", () => void onRemoveChannel(name));
            li.append(text, remove);
            return li;
          })
        );
        els.channelEmpty.hidden = settings.blockedChannels.length > 0;
        const current = state.currentChannel;
        const alreadyBlocked = current !== null && settings.blockedChannels.some((c) => normalize(c) === normalize(current));
        els.blockThis.hidden = current === null || alreadyBlocked;
        els.blockThis.textContent = current === null ? "" : `Block this channel: ${current}`;
        els.undoBar.hidden = state.undo === null;
        if (state.undo) els.undoText.textContent = `Removed \u201C${state.undo.rule.text}\u201D`;
        const status = statusFor(settings, state.supported ? state.hidden : null);
        els.statusText.textContent = status.text;
        els.dot.className = `dot ${status.dot === "off" ? "" : status.dot}`.trim();
        els.pageNote.hidden = state.supported;
        els.pageNote.textContent = state.supported ? "" : "This page is not supported. You can still edit your rules.";
      }
      async function save(task) {
        try {
          const result = await task();
          state.banner = "";
          return result;
        } catch (error) {
          console.error("[VFF] save failed", error);
          state.banner = "Could not save. Try again.";
          render();
          return null;
        }
      }
      async function onAdd() {
        const result = await save(() => addRule(activeKind(state.settings), els.input.value));
        if (!result) return;
        if (!result.ok) {
          state.error = errorText(result.reason);
          render();
          els.input.focus();
          return;
        }
        state.error = "";
        state.settings = result.settings;
        els.input.value = "";
        render();
        els.input.focus();
        scheduleStatusRefresh();
      }
      async function onAddChannel(name) {
        const result = await save(() => addChannel(name));
        if (!result) return;
        if (!result.ok) {
          state.channelError = errorText(result.reason);
          render();
          els.channelInput.focus();
          return;
        }
        state.channelError = "";
        state.settings = result.settings;
        els.channelInput.value = "";
        render();
        scheduleStatusRefresh();
      }
      async function onRemoveChannel(name) {
        const next = await save(() => removeChannel(name));
        if (next) state.settings = next;
        render();
        scheduleStatusRefresh();
      }
      async function onRemove(kind, rule) {
        const list = kind === "focus" ? state.settings.focusRules : state.settings.blockRules;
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
      async function onUndo() {
        const undo = state.undo;
        if (!undo) return;
        window.clearTimeout(undo.timer);
        state.undo = null;
        const next = await save(() => restoreRule(undo.kind, undo.rule, undo.index));
        if (next) state.settings = next;
        render();
        scheduleStatusRefresh();
      }
      async function change(patch) {
        const next = await save(() => updateSettings(patch));
        if (next) {
          state.settings = next;
          state.error = "";
        }
        render();
        scheduleStatusRefresh();
      }
      async function refreshPageStatus() {
        try {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (tab?.id === void 0) throw new Error("no active tab");
          const timeout = new Promise((_, reject) => window.setTimeout(() => reject(new Error("timeout")), 600));
          const response = await Promise.race([
            chrome.tabs.sendMessage(tab.id, { type: "VFF_GET_STATUS" }),
            timeout
          ]);
          if (!isStatusResponse(response)) throw new Error("bad response");
          state.hidden = response.hidden;
          state.supported = true;
          try {
            const reply = await chrome.tabs.sendMessage(tab.id, { type: "VFF_GET_CHANNEL" });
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
      var refreshTimer = 0;
      function scheduleStatusRefresh() {
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => void refreshPageStatus(), 250);
      }
      els.form.addEventListener("submit", (event) => {
        event.preventDefault();
        void onAdd();
      });
      els.input.addEventListener("input", () => {
        if (state.error) {
          state.error = "";
          els.error.textContent = "";
        }
      });
      els.master.addEventListener("change", () => void change({ enabled: els.master.checked }));
      els.block.addEventListener("change", () => void change({ mode: els.block.checked ? "block" : "off" }));
      els.focus.addEventListener("change", () => void change({ mode: els.focus.checked ? "focus" : "off" }));
      els.shorts.addEventListener("change", () => void change({ blockShorts: els.shorts.checked }));
      var siteToggles = [
        [els.siteYoutube, "youtube"],
        [els.siteInstagram, "instagram"],
        [els.siteX, "x"]
      ];
      for (const [input, site] of siteToggles) {
        input.addEventListener("change", () => void change({ sites: { ...state.settings.sites, [site]: input.checked } }));
      }
      els.action.addEventListener("change", () => void change({ action: els.action.value === "blur" ? "blur" : "hide" }));
      els.match.addEventListener("change", () => {
        const v = els.match.value;
        const match = v === "word" || v === "substring" ? v : "phrase";
        void save(() => setMatchStrategy(match)).then((next) => {
          if (next) state.settings = next;
          render();
          scheduleStatusRefresh();
        });
      });
      els.channelForm.addEventListener("submit", (event) => {
        event.preventDefault();
        void onAddChannel(els.channelInput.value);
      });
      els.channelInput.addEventListener("input", () => {
        if (state.channelError) {
          state.channelError = "";
          els.channelError.textContent = "";
        }
      });
      els.blockThis.addEventListener("click", () => {
        if (state.currentChannel !== null) void onAddChannel(state.currentChannel);
      });
      els.undoButton.addEventListener("click", () => void onUndo());
      subscribe((next) => {
        state.settings = next;
        render();
      });
      async function init() {
        try {
          state.settings = await getSettings();
        } catch (error) {
          console.error("[VFF] could not load settings", error);
          state.banner = "Could not load your settings.";
        }
        render();
        els.input.focus();
        void refreshPageStatus();
      }
      void init();
    }
  });
  require_popup();
})();
