// Downloads level packs (data/packs/*.json) into IndexedDB. Packs are not in
// the service-worker cache: once stored here they work offline, and an app
// update does not download them again.
import * as db from './db.js';

const BASE = new URL('../../', import.meta.url);
export const dataUrl = (path) => new URL(path, BASE).href;

export async function fetchJson(path, { fresh = false } = {}) {
  const res = await fetch(dataUrl(path), { cache: fresh ? 'no-store' : 'default' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// The list of packs on the server. Falls back to the copy the service worker keeps.
export async function loadManifest() {
  try { return await fetchJson('data/manifest.json', { fresh: true }); }
  catch { return fetchJson('data/manifest.json'); }
}

export async function installed() {
  const list = await db.getAll('packs');
  return Object.fromEntries(list.filter((p) => !p.removed).map((p) => [p.id, p]));
}

// Downloads one pack, checks its size and fingerprint, then stores it.
export async function download(pack, onProgress = () => {}) {
  const res = await fetch(dataUrl(pack.file), { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const total = pack.bytes || Number(res.headers.get('content-length')) || 0;
  let text;
  if (res.body && total) {
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress(Math.min(1, got / total));
    }
    const all = new Uint8Array(got);
    let o = 0;
    for (const c of chunks) { all.set(c, o); o += c.length; }
    text = new TextDecoder().decode(all);
  } else {
    text = await res.text();
  }
  if (pack.sha256 && (await sha256(text)) !== pack.sha256) throw new Error('The download was damaged. Please try again.');
  const data = JSON.parse(text);
  if (!Array.isArray(data.entries) || data.entries.length !== pack.count) throw new Error('The download is incomplete. Please try again.');
  await db.replacePack({ id: pack.id, kind: pack.kind || 'learner', level: pack.level, version: pack.version, count: pack.count, at: Date.now() }, data.entries);
  onProgress(1);
  return data.entries.length;
}

// Packs whose server version is newer than the stored one.
export function outdated(manifest, have) {
  return manifest.packs.filter((p) => have[p.id] && have[p.id].version !== p.version);
}
