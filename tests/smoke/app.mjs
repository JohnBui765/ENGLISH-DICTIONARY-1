// Runs the real app in jsdom with a stand-in IndexedDB: start-up, search,
// level download, entry page, saving a meaning, the Saved tab, the export,
// a problem note and Settings. Not a real browser: no layout, no service
// worker, no speech. Run: npm install && npm run smoke
import 'fake-indexeddb/auto';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join, dirname } from 'node:path';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(join(root, 'index.html'), 'utf8').replace(/<script[^>]*><\/script>/, '');
const dom = new JSDOM(html, { url: 'https://johnbui765.github.io/ENGLISH-DICTIONARY-1/', pretendToBeVisual: true });
const w = dom.window;
for (const k of ['window', 'document', 'location', 'history', 'Node', 'HTMLElement', 'HashChangeEvent', 'Event', 'getComputedStyle', 'requestAnimationFrame'])
  Object.defineProperty(globalThis, k, { value: w[k], configurable: true, writable: true });
globalThis.addEventListener = w.addEventListener.bind(w);
globalThis.dispatchEvent = w.dispatchEvent.bind(w);
w.scrollTo = globalThis.scrollTo = () => {};
globalThis.matchMedia = w.matchMedia = () => ({ matches: false, addEventListener() {} });
w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
w.HTMLDialogElement.prototype.close = function () { this.open = false; };
let copied = '';
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async (t) => { copied = t; } }, storage: {} }, configurable: true });
const fileBase = pathToFileURL(root + '/').href;
let fetches = 0;
globalThis.fetch = async (url) => {
  fetches++;
  const u = String(url);
  const rel = u.startsWith(fileBase) ? u.slice(fileBase.length) : new URL(u).pathname.replace('/ENGLISH-DICTIONARY-1/', '');
  const body = readFileSync(join(root, rel));
  return new Response(body, { status: 200, headers: { 'content-length': String(body.length) } });
};
const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const text = () => $('#main').textContent;
async function until(fn, what, ms = 4000) {
  for (let t = 0; t < ms; t += 20) { if (fn()) return; await tick(20); }
  throw new Error('timed out waiting for ' + what);
}
const type = async (v) => { const i = $('input.search'); i.value = v; i.dispatchEvent(new w.Event('input')); await tick(80); };
const steps = [];
const ok = (s) => { steps.push(s); console.log('ok -', s); };

await import(pathToFileURL(join(root, 'js/app.js')).href);
await until(() => $('input.search') && /words from/.test(text()), 'search screen');
assert.match(text(), /8,\d{3} words/);
ok('starts and shows the word count');

await type('afforded');
assert.match($('.list .row').textContent, /afford/);
assert.match($('.list .row').textContent, /afforded → afford/);
ok('finds "afforded" through its forms');

location.hash = '#/w/climate';
await until(() => $('h1.hw')?.textContent === 'climate', 'climate before download');
assert.match(text(), /in the B1 learner download/);
ok('a written entry not downloaded yet offers the download');
location.hash = '#/w/museum';
await until(() => $('h1.hw')?.textContent === 'museum', 'museum before download');
assert.match(text(), /Download the A2 basic entries/);
ok('a word with no learner entry yet offers its basic entries');
history.replaceState(null, '', '#/'); dispatchEvent(new HashChangeEvent('hashchange'));
await until(() => $('input.search'), 'back to search');
const dl = $$('button').find((b) => b.textContent === 'Download');
assert.ok(dl, 'download banner');
dl.click();
await until(() => !$$('button').some((b) => /Download|%/.test(b.textContent)) && $('input.search'), 'download to finish', 20000);
ok('downloads every pack (learner + basic) into IndexedDB');
assert.equal($$('.seg').length, 0, 'no language switch');
await type('charge up');
assert.ok($$('.list .row').some((r) => /charge/.test(r.textContent)));
ok('finds a phrasal verb');

await type('afford');
$('.list .row').click();
await until(() => $('h1.hw'), 'entry page');
assert.equal($('h1.hw').textContent, 'afford');
assert.match(text(), /əˈfɔːd/);
assert.match(text(), /to have enough money or time/);
assert.equal($$('.sense').length, 3);
assert.equal($$('.cue').length, 3, 'signposts at the top');
assert.ok($$('.box').length >= 1, 'note boxes');
assert.match(text(), /Grammar point/);
assert.match(text(), /Idioms/);
assert.doesNotMatch(document.body.innerHTML, /lang="vi"|Vietnamese/);
ok('opens the afford entry: 3 senses, signposts, boxes, idiom, no Vietnamese');

const save = $$('button').find((b) => b.textContent === '+ Save this meaning');
save.click();
await until(() => save.textContent === '✓ Saved', 'save');
ok('saves a meaning');

$$('button').find((b) => b.textContent === 'Report a problem').click();
await tick();
$('dialog textarea').value = 'sense 1: test note';
$('dialog form').dispatchEvent(new w.Event('submit', { cancelable: true }));
await tick(100);
ok('saves a problem note');

location.hash = '#/saved';
await until(() => /Copy 1 for Vocab Studio/.test(text()), 'saved tab');
$$('button').find((b) => /Copy 1/.test(b.textContent)).click();
await tick(80);
assert.match(copied, /^1\. afford \(v\) \/əˈfɔːd\/ : to have enough money/);
ok('Saved tab copies the word in Vocab Studio format');

location.hash = '#/w/museum';
await until(() => $('h1.hw')?.textContent === 'museum', 'basic entry');
assert.match(text(), /Basic entry/);
assert.match(text(), /displaying objects/);
assert.match(text(), /mjuːˈziːəm/);
ok('museum (A2, not written yet) shows its basic entry with IPA');
location.hash = '#/w/the';
await until(() => $('h1.hw')?.textContent === 'the', 'A1 learner entry');
assert.match(text(), /Learner entry written for this dictionary/);
assert.match(text(), /a\/an or the\?/);
ok('the A1 grammar word the shows its learner entry and grammar box');
location.hash = '#/w/although';
await until(() => $('h1.hw')?.textContent === 'although', 'grammar word');
assert.match(text(), /no basic definition/);
ok('a grammar word without a WordNet sense says so');

location.hash = '#/w/charge';
await until(() => $('h1.hw')?.textContent === 'charge', 'charge');
assert.equal($$('.seg button').length, 2);
ok('a word with two parts of speech shows both');

location.hash = '#/settings';
await until(() => /Offline entries/.test(text()), 'settings');
assert.match(text(), /B1 · 50 entries/);
assert.match(text(), /Basic entries/);
assert.match(text(), /Open English WordNet/);
assert.match(text(), /1 problem report saved/);
assert.match(text(), /CEFR-J/);
assert.match(text(), /Attribution-ShareAlike/);
assert.doesNotMatch(text(), /Vietnamese/);
ok('Settings shows the saved level, the note and the credits');

console.log(`\n${steps.length} smoke steps passed (${fetches} file reads).`);
process.exit(0);
