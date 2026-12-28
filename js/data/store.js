// The app's data API: the search index, entries, settings, saved words,
// notes and recent look-ups. Screens call these and never touch IndexedDB.
import * as db from './db.js';
import * as packs from './packs.js';
import { buildIndex } from '../core/search.js';
import { entryId } from '../core/text.js';

export const DEFAULT_SETTINGS = Object.freeze({ accent: 'uk', rate: 0.9 });
let settings = { ...DEFAULT_SETTINGS };
let rows = [];
let index = null;
let manifest = null;

export const getIndex = () => index;
export const getManifest = () => manifest;
export const getSettings = () => settings;

export async function init() {
  for (const r of await db.getAll('settings')) settings[r.key] = r.value;
  const [main, open] = await Promise.all([packs.fetchJson('data/index.json'), packs.fetchJson('data/open/levels-c1c2.json')]);
  rows = [...main.rows, ...open.rows].map(([hw, pos, level, alts]) => ({ hw, pos, level, alts: alts || [], src: level.startsWith('C') ? 'octanove' : 'cefrj' }));
  try { manifest = await packs.loadManifest(); } catch { manifest = { packs: [] }; }
  await rebuild();
}

// Builds the index from the CEFR lists plus the short search records that
// each downloaded learner pack keeps (forms, phrases, idioms, phrasal verbs).
export async function rebuild() {
  const have = (await db.getAll('packs')).filter((p) => !p.removed);
  const slim = have.flatMap((p) => p.slim || []);
  // Entries written but not downloaded yet still get their dot and id, so the
  // entry page can offer the download.
  const got = new Set(slim.map((e) => e.id));
  const stubs = (manifest?.packs || []).filter((p) => p.kind !== 'basic').flatMap((p) => (p.words || [])
    .filter(([id]) => !got.has(id)).map(([id, hw, pos]) => ({ id, hw, pos, cefr: p.level })));
  index = buildIndex(rows, [...slim, ...stubs]);
  return index;
}

export async function setSetting(key, value) {
  settings[key] = value;
  await db.put('settings', { key, value });
}

export const getEntry = (id) => db.get('entries', id);
// The basic (Open English WordNet) entry for a word, if its level is downloaded.
export const getBasic = (hw, pos) => db.get('entries', 'basic:' + entryId(hw, pos));
export const installedPacks = () => packs.installed();

export async function downloadPack(pack, onProgress) {
  const n = await packs.download(pack, onProgress);
  if (pack.kind === 'basic') return n;
  // Keep a short search record per entry with the pack.
  const entries = (await db.getAll('entries')).filter((e) => e.pack === pack.id);
  const p = await db.get('packs', pack.id);
  p.slim = entries.map((e) => ({
    id: e.id, hw: e.hw, pos: e.pos, cefr: e.cefr, forms: e.forms || [],
    phrases: [...(e.idioms || []).map((x) => ({ phrase: x.idiom })), ...(e.phrasal || []).map((x) => ({ phrase: x.pv }))],
  }));
  await db.put('packs', p);
  await rebuild();
  return n;
}
export async function removePack(id) { await db.removePack(id); await rebuild(); }

// Saved words: key = entry id, senses = indexes the learner ticked ([] = all).
export const getSaved = () => db.getAll('saved');
export const getSavedOne = (id) => db.get('saved', id);
export async function toggleSense(id, sense) {
  const cur = (await db.get('saved', id)) || { key: id, senses: [], at: Date.now() };
  const i = cur.senses.indexOf(sense);
  if (i === -1) cur.senses.push(sense); else cur.senses.splice(i, 1);
  cur.senses.sort((a, b) => a - b);
  if (!cur.senses.length) { await db.del('saved', id); return null; }
  await db.put('saved', cur);
  return cur;
}
export const unsave = (id) => db.del('saved', id);

export const addNote = (note) => db.put('notes', { ...note, at: Date.now() });
export const getNotes = () => db.getAll('notes');
export const clearNotes = () => db.clear('notes');

export async function addRecent(key, hw) {
  await db.put('recent', { key, hw, at: Date.now() });
  const all = (await db.getAll('recent')).sort((a, b) => b.at - a.at);
  for (const r of all.slice(30)) await db.del('recent', r.key);
}
export async function getRecent() { return (await db.getAll('recent')).sort((a, b) => b.at - a.at); }

export async function requestPersistence() {
  try { return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch { return false; }
}
export async function storageInfo() {
  try {
    const [persisted, est] = await Promise.all([navigator.storage?.persisted?.(), navigator.storage?.estimate?.()]);
    return { persisted: !!persisted, usage: est?.usage || 0, memoryOnly: await db.isMemoryOnly() };
  } catch { return { persisted: false, usage: 0, memoryOnly: await db.isMemoryOnly() }; }
}
