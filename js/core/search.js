// Search over the headword index and the downloaded entries. Pure; tested.
import { normalize, searchKey, stripAccents, levenshtein, LEVELS } from './text.js';
import { lemmaCandidates } from './forms.js';

const LEVEL_RANK = Object.fromEntries(LEVELS.map((l, i) => [l, i]));

// rows: [{ hw, pos, level, alts?: [], src }]  (the CEFR lists)
// entries: full records that have been downloaded (may be [])
export function buildIndex(rows, entries = []) {
  const heads = new Map(); // key -> Head
  const byEntryId = new Map();
  const forms = new Map(); // form key -> Set(head key)
  const phrases = []; // { key, phrase, headKey, entryId }
  const vi = []; // { text, key, entryId, headKey, sense }

  const head = (hw) => {
    const key = searchKey(hw);
    let h = heads.get(key);
    if (!h) {
      h = { key, hw, parts: [] };
      heads.set(key, h);
    }
    return h;
  };
  for (const r of rows) {
    const h = head(r.hw);
    if (!h.parts.some((p) => p.pos === r.pos)) h.parts.push({ pos: r.pos, level: r.level, src: r.src, id: null });
    for (const alt of r.alts || []) {
      const k = searchKey(alt);
      if (k !== h.key) addForm(forms, k, h.key);
    }
  }
  for (const e of entries) {
    const h = head(e.hw);
    let part = h.parts.find((p) => p.pos === e.pos);
    if (!part) h.parts.push((part = { pos: e.pos, level: e.cefr, src: 'entry', id: null }));
    part.id = e.id;
    byEntryId.set(e.id, h.key);
    for (const f of e.forms || []) addForm(forms, searchKey(f), h.key);
    for (const p of e.phrases || []) {
      for (const variant of String(p.phrase).split('|')) {
        phrases.push({ key: searchKey(variant.replace(/[()]/g, '')), phrase: variant.trim(), headKey: h.key, entryId: e.id });
      }
    }
    (e.senses || []).forEach((s, i) => {
      if (s.vi) vi.push({ text: s.vi, key: searchKey(s.vi), entryId: e.id, headKey: h.key, sense: i });
    });
  }
  for (const h of heads.values()) h.parts.sort((a, b) => rank(a.level) - rank(b.level));
  const keys = [...heads.keys()].sort();
  return { heads, keys, forms, phrases, vi, byEntryId };
}

function addForm(forms, k, headKey) {
  if (!forms.has(k)) forms.set(k, new Set());
  forms.get(k).add(headKey);
}

const rank = (level) => LEVEL_RANK[level] ?? 9;
const bestLevel = (h) => Math.min(...h.parts.map((p) => rank(p.level)));

// Returns up to `limit` results: { head, via, note }
//   via: exact | form | prefix | phrase | vi | fuzzy
export function search(index, query, { limit = 40, levels = null, lang = 'auto' } = {}) {
  const q = searchKey(query);
  if (!q) return [];
  const out = [];
  const seen = new Set();
  const push = (h, via, note = '') => {
    if (!h || seen.has(h.key)) return;
    if (levels && !h.parts.some((p) => levels.includes(p.level))) return;
    seen.add(h.key);
    out.push({ head: h, via, note });
  };
  // lang: 'auto' (accents mean Vietnamese), 'en' or 'vi'.
  const accented = normalize(query) !== stripAccents(normalize(query));
  const vietnamese = lang === 'vi' || (lang === 'auto' && accented);

  if (!vietnamese) {
    push(index.heads.get(q), 'exact');
    for (const hk of index.forms.get(q) || []) push(index.heads.get(hk), 'form', `${query.trim()} → ${index.heads.get(hk).hw}`);
    for (const c of lemmaCandidates(q)) {
      const h = index.heads.get(c.lemma);
      if (h) push(h, 'form', `${query.trim()} → ${h.hw}`);
    }
    for (const p of index.phrases) if (p.key.startsWith(q) || (q.length > 3 && p.key.includes(q))) push(index.heads.get(p.headKey), 'phrase', p.phrase);
    const pre = [];
    for (const k of prefixRange(index.keys, q)) pre.push(index.heads.get(k));
    pre.sort((a, b) => a.key.length - b.key.length || bestLevel(a) - bestLevel(b) || a.key.localeCompare(b.key));
    for (const h of pre) {
      push(h, 'prefix');
      if (out.length >= limit) break;
    }
  }

  // Vietnamese meanings of downloaded entries (accents optional).
  if (q.length >= 2 && (vietnamese || (lang === 'auto' && out.length < 3))) {
    for (const v of index.vi) {
      if (wordStarts(v.key, q)) push(index.heads.get(v.headKey), 'vi', v.text);
      if (out.length >= limit) break;
    }
  }

  // "Did you mean": close spellings when little matched.
  if (!vietnamese && out.length < 3 && q.length >= 3) {
    const max = q.length <= 5 ? 1 : 2;
    const near = [];
    for (const k of index.keys) {
      if (Math.abs(k.length - q.length) > max) continue;
      const d = levenshtein(q, k, max);
      if (d <= max) near.push([d, k]);
    }
    near.sort((a, b) => a[0] - b[0] || bestLevel(index.heads.get(a[1])) - bestLevel(index.heads.get(b[1])));
    for (const [, k] of near.slice(0, 8)) push(index.heads.get(k), 'fuzzy');
  }
  return out.slice(0, limit);
}

function wordStarts(text, q) {
  let i = text.indexOf(q);
  while (i !== -1) {
    if (i === 0 || !/[a-z0-9]/.test(text[i - 1])) return true;
    i = text.indexOf(q, i + 1);
  }
  return false;
}

// Keys in the sorted array that start with q (binary search).
function* prefixRange(keys, q) {
  let lo = 0, hi = keys.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (keys[mid] < q) lo = mid + 1; else hi = mid;
  }
  for (let i = lo; i < keys.length && keys[i].startsWith(q); i++) yield keys[i];
}
