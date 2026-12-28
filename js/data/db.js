// IndexedDB storage for the dictionary: entries of downloaded levels, saved
// words, notes ("Report a problem"), recent look-ups and settings.
// Database name = repo name, so it never clashes with another app on
// johnbui765.github.io.
export const DB_NAME = 'english-dictionary-1';

// One function per database version. Add new steps at the end; never edit old ones.
const UPGRADES = [
  (db) => {
    db.createObjectStore('entries', { keyPath: 'id' }).createIndex('pack', 'pack');
    db.createObjectStore('packs', { keyPath: 'id' });
    db.createObjectStore('saved', { keyPath: 'key' });
    db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true });
    db.createObjectStore('recent', { keyPath: 'key' });
    db.createObjectStore('settings', { keyPath: 'key' });
  },
];
export const DB_VERSION = UPGRADES.length;

let dbPromise = null;
let memory = null; // fallback when IndexedDB is unavailable (private mode)

const req2p = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch { return resolve(null); }
    req.onupgradeneeded = (ev) => { for (let v = ev.oldVersion; v < DB_VERSION; v++) UPGRADES[v](req.result, req.transaction); };
    req.onsuccess = () => { const db = req.result; db.onversionchange = () => db.close(); resolve(db); };
    req.onerror = () => resolve(null);
    req.onblocked = () => {};
  });
  return dbPromise;
}

function mem(store) {
  memory ??= new Map();
  if (!memory.has(store)) memory.set(store, new Map());
  return memory.get(store);
}
const keyOf = (store, v) => (store === 'entries' || store === 'packs' || store === 'notes' ? v.id : v.key);

export async function getAll(store) {
  const db = await openDb();
  if (!db) return [...mem(store).values()];
  return req2p(db.transaction(store).objectStore(store).getAll());
}
export async function get(store, key) {
  const db = await openDb();
  if (!db) return mem(store).get(key);
  return req2p(db.transaction(store).objectStore(store).get(key));
}
export async function put(store, value) {
  const db = await openDb();
  if (!db) { const v = { ...value }; if (store === 'notes' && v.id == null) v.id = mem(store).size + 1; mem(store).set(keyOf(store, v), v); return; }
  return req2p(db.transaction(store, 'readwrite').objectStore(store).put(value));
}
export async function del(store, key) {
  const db = await openDb();
  if (!db) { mem(store).delete(key); return; }
  return req2p(db.transaction(store, 'readwrite').objectStore(store).delete(key));
}
export async function clear(store) {
  const db = await openDb();
  if (!db) { mem(store).clear(); return; }
  return req2p(db.transaction(store, 'readwrite').objectStore(store).clear());
}

// Replaces one pack's entries and its record in a single transaction, so a
// half-finished download never leaves a pack half-written.
export async function replacePack(pack, entries) {
  const db = await openDb();
  if (!db) {
    const m = mem('entries');
    for (const [k, v] of m) if (v.pack === pack.id) m.delete(k);
    for (const e of entries) m.set(e.id, { ...e, pack: pack.id });
    mem('packs').set(pack.id, pack);
    return;
  }
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['entries', 'packs'], 'readwrite');
    const es = tx.objectStore('entries');
    const idx = es.index('pack').openKeyCursor(IDBKeyRange.only(pack.id));
    idx.onsuccess = () => {
      const c = idx.result;
      if (c) { es.delete(c.primaryKey); c.continue(); return; }
      for (const e of entries) es.put({ ...e, pack: pack.id });
      tx.objectStore('packs').put(pack);
    };
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function removePack(id) {
  await replacePack({ id, removed: true }, []);
  await del('packs', id);
}

export const isMemoryOnly = async () => !(await openDb());
