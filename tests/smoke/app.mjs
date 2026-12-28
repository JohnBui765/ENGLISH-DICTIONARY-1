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
assert.match(text(), /in the B1 download/);
ok('a written entry not downloaded yet offers the download');
history.replaceState(null, '', '#/'); dispatchEvent(new HashChangeEvent('hashchange'));
await until(() => $('input.search'), 'back to search');
const dl = $$('button').find((b) => b.textContent === 'Download');
assert.ok(dl, 'download banner');
dl.click();
await until(() => !$$('button').some((b) => /Download/.test(b.textContent)) && $('input.search'), 'download to finish');
ok('downloads the B1 pack into IndexedDB');

await type('khí hậu');
assert.match($('.list .row').textContent, /climate/);
ok('finds climate from Vietnamese');

await type('afford');
$('.list .row').click();
await until(() => $('h1.hw'), 'entry page');
assert.equal($('h1.hw').textContent, 'afford');
assert.match(text(), /əˈfɔːd/);
assert.match(text(), /có đủ tiền/);
assert.ok($$('.sense').length >= 2);
assert.ok($$('.ex-vi').every((e) => e.hidden), 'Vietnamese examples hidden at first');
$$('.ex button.link.tiny')[0].click();
assert.equal($$('.ex-vi')[0].hidden, false);
ok('opens the afford entry in the app format; example Vietnamese shows on tap');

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
assert.match(copied, /^1\. afford \(v\) \/əˈfɔːd\/ : có đủ tiền/);
ok('Saved tab copies the word in Vocab Studio format');

location.hash = '#/w/go';
await until(() => $('h1.hw')?.textContent === 'go', 'basic entry');
assert.match(text(), /not written yet/);
ok('a word without an entry shows its level and a short note');

location.hash = '#/w/charge';
await until(() => $('h1.hw')?.textContent === 'charge', 'charge');
assert.equal($$('.seg button').length, 2);
ok('a word with two parts of speech shows both');

location.hash = '#/settings';
await until(() => /Offline entries/.test(text()), 'settings');
assert.match(text(), /B1 · 50 entries/);
assert.match(text(), /1 problem report saved/);
assert.match(text(), /CEFR-J/);
assert.match(text(), /Attribution-ShareAlike/);
ok('Settings shows the saved level, the note and the credits');

console.log(`\n${steps.length} smoke steps passed (${fetches} file reads).`);
process.exit(0);
