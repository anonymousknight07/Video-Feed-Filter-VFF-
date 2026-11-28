type Listener = (changes: Record<string, { oldValue?: unknown; newValue?: unknown }>, area: string) => void;

export interface FakeChrome {
  data: Record<string, unknown>;
  listeners: Set<Listener>;
}

/** Minimal in-memory chrome.storage.local + onChanged, installed on globalThis. */
export function installFakeChrome(initial: Record<string, unknown> = {}): FakeChrome {
  const fake: FakeChrome = { data: { ...initial }, listeners: new Set() };
  const chromeMock = {
    storage: {
      local: {
        get: async (key?: string | string[] | null): Promise<Record<string, unknown>> => {
          if (key == null) return { ...fake.data };
          const keys = Array.isArray(key) ? key : [key];
          const out: Record<string, unknown> = {};
          for (const k of keys) if (k in fake.data) out[k] = structuredClone(fake.data[k]);
          return out;
        },
        set: async (items: Record<string, unknown>): Promise<void> => {
          const changes: Record<string, { oldValue?: unknown; newValue?: unknown }> = {};
          for (const [k, v] of Object.entries(items)) {
            changes[k] = { oldValue: fake.data[k], newValue: structuredClone(v) };
            fake.data[k] = structuredClone(v);
          }
          for (const l of fake.listeners) l(changes, 'local');
        },
      },
      onChanged: {
        addListener: (l: Listener) => fake.listeners.add(l),
        removeListener: (l: Listener) => fake.listeners.delete(l),
      },
    },
  };
  (globalThis as unknown as { chrome: unknown }).chrome = chromeMock;
  return fake;
}
