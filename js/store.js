// Треки лежат в IndexedDB, настройки и ключи — в localStorage этого телефона.
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('rap-pod-bit', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('tracks', { keyPath: 'id' }); r.result.createObjectStore('audio'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
let dbp; const db = () => dbp ||= open();
const run = async (store, mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const saveTrack = t => run('tracks', 'readwrite', s => s.put(t));
export const allTracks = async () => (await run('tracks', 'readonly', s => s.getAll())).sort((a, b) => b.updated - a.updated);
export const saveAudio = (id, blob) => run('audio', 'readwrite', s => s.put(blob, id));
export const getAudio = id => run('audio', 'readonly', s => s.get(id));
export const dropTrack = async id => { await run('tracks', 'readwrite', s => s.delete(id)); await run('audio', 'readwrite', s => s.delete(id)); };
const K = 'rap-pod-bit';
const DEF = { provider: 'gemini', conn: {}, facts: '', shift: 0, last: '' };
export const settings = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(K)) }; } catch { return { ...DEF }; } })();
export const saveSettings = () => localStorage.setItem(K, JSON.stringify(settings));
export const conn = () => ({ provider: settings.provider, key: '', model: '', base: '', models: [], ...settings.conn[settings.provider] });
