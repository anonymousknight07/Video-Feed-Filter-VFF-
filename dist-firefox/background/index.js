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
  function migrate(stored) {
    const out = { ...stored };
    const v = typeof out.schemaVersion === "number" ? out.schemaVersion : 0;
    if (v < 1) {
      if (typeof out.enabled !== "boolean") out.enabled = true;
    }
    if (v < 2) {
      out.sites = { youtube: true, instagram: true, x: true };
    }
    out.schemaVersion = SCHEMA_VERSION;
    return out;
  }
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
  async function write(next) {
    await chrome.storage.local.set({ [STORAGE_KEY]: next });
    return next;
  }
  async function initializeOnInstall() {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    if (result[STORAGE_KEY] === void 0) await write({ ...DEFAULTS });
  }
  async function runMigration() {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const stored = result[STORAGE_KEY];
    if (typeof stored !== "object" || stored === null || Array.isArray(stored)) {
      await write({ ...DEFAULTS });
      return;
    }
    await write(sanitizeSettings(migrate(stored)));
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

  // src/background/index.ts
  var require_background = __commonJS({
    "src/background/index.ts"() {
      init_store();
      chrome.runtime.onInstalled.addListener((details) => {
        const task = details.reason === "install" ? initializeOnInstall() : details.reason === "update" ? runMigration() : null;
        task?.catch((error) => console.error("[VFF] setup failed", error));
      });
    }
  });
  require_background();
})();
