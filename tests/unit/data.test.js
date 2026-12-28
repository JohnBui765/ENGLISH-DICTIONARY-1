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
  for (const p of json('data/manifest.json').packs) assert.ok(!list.includes(p.file), `pack precached: ${p.file}`);
  assert.match(sw, /path\.startsWith\('data\/open\/basic\/'\)/);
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

test('learner entries are complete and English only', () => {
  const m = json('data/manifest.json');
  for (const p of m.packs.filter((x) => x.kind === 'learner')) {
    const text = read(p.file);
    assert.doesNotMatch(text, /"vi"\s*:/, 'no Vietnamese fields');
    for (const e of json(p.file).entries) {
      assert.ok(e.ipa?.uk && e.ipa?.us, `${e.id} IPA`);
      assert.ok(e.senses.length >= 1, e.id);
      for (const s of e.senses) {
        assert.ok(s.en, `${e.id} definition`);
        assert.ok(s.ex.length >= 2 && s.ex.every((x) => typeof x === 'string'), `${e.id} examples`);
        if (e.senses.length >= 3) assert.ok(s.sp, `${e.id} signpost`);
      }
    }
  }
});

test('basic packs cover every word on the lists, under their own ids', () => {
  const m = json('data/manifest.json');
  const basic = m.packs.filter((x) => x.kind === 'basic');
  assert.equal(basic.length, 6);
  const learner = new Set(m.packs.filter((x) => x.kind === 'learner').flatMap((p) => p.words.map((w) => w[0])));
  let n = 0;
  for (const p of basic) for (const e of json(p.file).entries) { assert.ok(e.id.startsWith('basic:')); assert.ok(!learner.has(e.id.slice(6))); n++; }
  assert.ok(n + learner.size >= 9700, `${n} basic + ${learner.size} learner`);
  const weather = json('data/open/basic/a1.json').entries.find((e) => e.id === 'basic:weather-n');
  assert.ok(weather.senses[0].en.length > 10);
});

test('the real index finds the sample words and their forms', () => {
  const rows = [...json('data/index.json').rows, ...json('data/open/levels-c1c2.json').rows]
    .map(([hw, pos, level, alts]) => ({ hw, pos, level, alts }));
  assert.ok(rows.length > 9000);
  const entries = json('data/packs/b1.json').entries.map((e) => ({ ...e, phrases: [...e.idioms.map((x) => ({ phrase: x.idiom })), ...e.phrasal.map((x) => ({ phrase: x.pv }))] }));
  const idx = buildIndex(rows, entries);
  assert.ok(idx.heads.size > 8000);
  assert.equal(search(idx, 'afforded')[0].head.hw, 'afford');
  assert.equal(search(idx, 'charging')[0].head.hw, 'charge');
  assert.equal(search(idx, 'relied')[0].head.hw, 'rely');
  assert.ok(search(idx, 'charge up').some((r) => r.head.hw === 'charge'));
  assert.equal(search(idx, 'abondon')[0].head.hw, 'abandon');
});
