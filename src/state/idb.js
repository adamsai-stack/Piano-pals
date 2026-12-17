// Tiny IndexedDB key-value store. Falls back to memory if IndexedDB is unavailable or full.
export function openStore(dbName = 'piano-pals', store = 'kv') {
  const memory = new Map();
  const dbp = new Promise((resolve) => {
    try {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  const tx = async (mode, fn) => {
    const db = await dbp;
    if (!db) return fn(null);
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const r = fn(t.objectStore(store));
      t.oncomplete = () => resolve(r?.result);
      t.onerror = () => reject(t.error);
    });
  };
  return {
    async get(key) {
      const v = await tx('readonly', (s) => (s ? s.get(key) : { result: memory.get(key) }));
      return v;
    },
    async set(key, value) {
      try {
        await tx('readwrite', (s) => (s ? s.put(value, key) : memory.set(key, value)));
        return true;
      } catch {
        memory.set(key, value);
        return false;
      }
    },
    async persistent() {
      return navigator.storage?.persisted ? navigator.storage.persisted() : null;
    },
    async askPersist() {
      return navigator.storage?.persist ? navigator.storage.persist() : null;
    },
  };
}
