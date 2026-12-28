import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, stripAccents, searchKey, levenshtein, entryId } from '../../js/core/text.js';
import { lemmaCandidates } from '../../js/core/forms.js';
import { buildIndex, search } from '../../js/core/search.js';
import { toVocabStudio } from '../../js/core/export.js';

test('normalize and accents', () => {
  assert.equal(normalize('  Can’t   AFFORD '), "can't afford");
  assert.equal(stripAccents('đủ khả năng'), 'du kha nang');
  assert.equal(searchKey('Đà Nẵng'), 'da nang');
});

test('levenshtein with a cut-off', () => {
  assert.equal(levenshtein('afford', 'aford'), 1);
  assert.equal(levenshtein('kitten', 'sitting'), 3);
  assert.ok(levenshtein('abc', 'xyzxyz', 2) > 2);
});

test('lemma candidates', () => {
  const has = (w, l) => lemmaCandidates(w).some((c) => c.lemma === l);
  assert.ok(has('afforded', 'afford'));
  assert.ok(has('arranged', 'arrange'));
  assert.ok(has('studies', 'study'));
  assert.ok(has('stopping', 'stop'));
  assert.ok(has('went', 'go'));
  assert.ok(has('children', 'child'));
  assert.ok(has('relies', 'rely'));
  assert.ok(has('bigger', 'big'));
  assert.ok(has('knives', 'knife'));
});

const rows = [
  { hw: 'afford', pos: 'verb', level: 'B1' }, { hw: 'affordable', pos: 'adjective', level: 'B2' },
  { hw: 'charge', pos: 'verb', level: 'B1' }, { hw: 'charge', pos: 'noun', level: 'B1' },
  { hw: 'go', pos: 'verb', level: 'A1' }, { hw: 'a.m.', pos: 'adverb', level: 'A1', alts: ['am', 'AM'] },
  { hw: 'study', pos: 'verb', level: 'A1' }, { hw: 'climate', pos: 'noun', level: 'B1' },
];
const slim = [
  { id: 'afford-v', hw: 'afford', pos: 'verb', cefr: 'B1', forms: ['affords', 'afforded', 'affording'], phrases: [{ phrase: 'can ill afford (to do) something' }] },
  { id: 'climate-n', hw: 'climate', pos: 'noun', cefr: 'B1', forms: ['climates'], phrases: [{ phrase: 'climate change' }] },
  { id: 'charge-v', hw: 'charge', pos: 'verb', cefr: 'B1', forms: ['charges', 'charged', 'charging'], idioms: [], phrasal: [{ pv: 'charge up' }] },
];
const idx = buildIndex(rows, slim);

test('index joins list rows and entries', () => {
  assert.equal(idx.heads.get('charge').parts.length, 2);
  assert.equal(idx.heads.get('afford').parts[0].id, 'afford-v');
  assert.equal(idx.heads.get('go').parts[0].id, null);
});

test('search: exact, forms, prefix, phrase, alternatives', () => {
  assert.equal(search(idx, 'afford')[0].head.hw, 'afford');
  assert.equal(search(idx, 'afford')[0].via, 'exact');
  const f = search(idx, 'Afforded');
  assert.equal(f[0].head.hw, 'afford');
  assert.equal(f[0].via, 'form');
  assert.equal(search(idx, 'went')[0].head.hw, 'go');
  assert.equal(search(idx, 'studied')[0].head.hw, 'study');
  assert.deepEqual(search(idx, 'aff').map((r) => r.head.hw), ['afford', 'affordable']);
  assert.ok(search(idx, 'ill afford').some((r) => r.head.hw === 'afford' && r.via === 'phrase'));
  assert.equal(search(idx, 'AM')[0].head.hw, 'a.m.');
});

test('search: idioms and phrasal verbs from full entries', () => {
  assert.ok(search(idx, 'climate change').some((r) => r.head.hw === 'climate' && r.via === 'phrase'));
  assert.ok(search(idx, 'charge up').some((r) => r.head.hw === 'charge' && r.via === 'phrase'));
});

test('entry ids match the data', () => {
  assert.equal(entryId('afford', 'verb'), 'afford-v');
  assert.equal(entryId('air force', 'noun'), 'air-force-n');
  assert.equal(entryId('can', 'modal auxiliary'), 'can-modalauxiliary');
});

test('search: did you mean', () => {
  const r = search(idx, 'climte');
  assert.equal(r[0].head.hw, 'climate');
  assert.equal(r[0].via, 'fuzzy');
  assert.deepEqual(search(idx, '   '), []);
});

test('search: level filter', () => {
  assert.deepEqual(search(idx, 'aff', { levels: ['B2'] }).map((r) => r.head.hw), ['affordable']);
});

test('export to Vocab Studio one-line format', () => {
  const entry = { hw: 'afford', pos: 'verb', ipa: { uk: 'əˈfɔːd' }, senses: [
    { en: 'to have enough money', ex: ['We can’t afford a car.'] }, { en: 'to be able to risk something', ex: [] }] };
  const one = toVocabStudio([{ entry, senses: [0] }]);
  assert.equal(one, '1. afford (v) /əˈfɔːd/ : to have enough money\nExample: We can’t afford a car.\n');
  const both = toVocabStudio([{ entry, senses: [0, 1] }]);
  assert.match(both, /^1\. afford \(v\) \/əˈfɔːd\/ : i\) to have enough money\. ii\) to be able to risk something\./);
  const two = toVocabStudio([{ entry: { ...entry, ipa: { uk: 'əbˈzɔːb, əbˈsɔːb' } }, senses: [0] }]);
  assert.match(two, /\/əbˈzɔːb\/ :/);
});
