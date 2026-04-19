// Node 25 ships a non-functional built-in `localStorage` that shadows jsdom's
// copy. Replace it with a working in-memory implementation for tests.
const makeStorage = (): Storage => {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? (store.get(k) as string) : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => void store.delete(k),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
  };
};

Object.defineProperty(globalThis, 'localStorage', {
  value: makeStorage(),
  configurable: true,
  writable: true,
});
Object.defineProperty(globalThis, 'sessionStorage', {
  value: makeStorage(),
  configurable: true,
  writable: true,
});

class MockAudioContext {
  destination = {};
  decodeAudioData = async () => ({});
  createBufferSource = () => ({
    buffer: null,
    connect: () => undefined,
    start: () => undefined,
  });
}
Object.defineProperty(globalThis, 'AudioContext', {
  value: MockAudioContext,
  configurable: true,
  writable: true,
});

if (typeof globalThis.fetch !== 'function') {
  globalThis.fetch = (async () =>
    new Response(null, { status: 200 })) as typeof fetch;
}
