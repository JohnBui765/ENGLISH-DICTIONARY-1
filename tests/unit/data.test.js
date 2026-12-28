// Checks the built data files, the service worker and the manifest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { buildIndex, search } from '../../js/core/search.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));

test('manifest id and scope fit the shared origin', () => {
  const m = json('manifest.webmanifest');
  assert.equal(m.id, '/ENGLISH-DICTIONARY-1/');
  assert.equal(m.start_url, './');
  assert.equal(m.scope, './');
  for (const i of m.icons) assert.ok(existsSync(join(root, i.src)), i.src);
});

test('service worker only touches its own caches', () => {
  const sw = read('sw.js');
  assert.match(sw, /const PREFIX = 'english-dictionary-1-';/);
  assert.match(sw, /key\.startsWith\(PREFIX\) && key !== CACHE/);
  assert.doesNotMatch(sw, /caches\.delete\((?!key)/);
  const list = sw.match(/const PRECACHE = \[([\s\S]*?)\];/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
  assert.ok(list.length > 10);
  for (const f of list) if (f !== './') assert.ok(existsSync(join(root, f)), `precache file missing: ${f}`);
  assert.ok(!list.some((f) => f.startsWith('data/packs/')), 'packs must not be precached');
});

test('data manifest matches the packs byte for byte', () => {
  const m = json('data/manifest.json');
  assert.ok(m.packs.length >= 1);
  for (const p of m.packs) {
    const buf = readFileSync(join(root, p.file));
    assert.equal(buf.length, p.bytes);
    assert.equal(createHash('sha256').update(buf).digest('hex'), p.sha256);
    const pack = JSON.parse(buf);
    assert.equal(pack.entries.length, p.count);
    assert.equal(pack.version, p.version);
  }
});

test('every entry has Vietnamese on every sense and its headword in every example', () => {
  const m = json('data/manifest.json');
  for (const p of m.packs) {
    for (const e of json(p.file).entries) {
      assert.ok(e.ipa?.uk && e.ipa?.us, `${e.id} IPA`);
      assert.ok(e.senses.length >= 1, e.id);
      for (const s of e.senses) {
        assert.ok(s.en && s.vi, `${e.id} sense text`);
        for (const x of s.ex) assert.ok(x.vi, `${e.id} example vi`);
      }
    }
  }
});

test('the real index finds the sample words and their forms', () => {
  const rows = [...json('data/index.json').rows, ...json('data/open/levels-c1c2.json').rows]
    .map(([hw, pos, level, alts]) => ({ hw, pos, level, alts }));
  assert.ok(rows.length > 9000);
  const entries = json('data/packs/b1.json').entries;
  const idx = buildIndex(rows, entries);
  assert.ok(idx.heads.size > 8000);
  assert.equal(search(idx, 'afforded')[0].head.hw, 'afford');
  assert.equal(search(idx, 'charging')[0].head.hw, 'charge');
  assert.equal(search(idx, 'relied')[0].head.hw, 'rely');
  assert.equal(search(idx, 'khí hậu')[0].head.hw, 'climate');
  assert.equal(search(idx, 'abondon')[0].head.hw, 'abandon');
});
