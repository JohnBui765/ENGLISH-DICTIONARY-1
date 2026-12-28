// Start-up: data, tabs, routes, service worker and the update bar.
import { h, clear } from './ui/dom.js';
import * as store from './data/store.js';
import { go } from './ui/nav.js';
import * as searchScreen from './screens/search.js';
import * as entryScreen from './screens/entry.js';
import * as savedScreen from './screens/saved.js';
import * as settingsScreen from './screens/settings.js';

const main = document.getElementById('main');
const tabs = document.getElementById('tabs');
let renderId = 0;

async function route() {
  const id = ++renderId;
  const [, name = '', a, b] = (location.hash || '#/').split('/');
  const view = h('div', { class: 'view' });
  const tab = name === 'saved' ? 'saved' : name === 'settings' ? 'settings' : 'search';
  for (const t of tabs.querySelectorAll('a')) t.setAttribute('aria-current', t.dataset.tab === tab ? 'page' : 'false');
  try {
    if (name === 'w' && a) await entryScreen.render(view, decodeURIComponent(a), b);
    else if (name === 'saved') await savedScreen.render(view);
    else if (name === 'settings') await settingsScreen.render(view);
    else await searchScreen.render(view);
  } catch (e) {
    console.error(e);
    view.append(h('p', { class: 'hint pad' }, 'Something went wrong on this screen. ', String(e.message || e)));
  }
  if (id !== renderId) return; // a newer screen started meanwhile
  clear(main).append(view);
  if (name === 'w') window.scrollTo(0, 0);
}

async function start() {
  try {
    await store.init();
  } catch (e) {
    main.append(h('p', { class: 'hint pad' }, 'The word list could not load. Open the app once with a connection.'));
    console.error(e);
    return;
  }
  addEventListener('hashchange', route);
  await route();
  store.requestPersistence();
  registerWorker();
}

// Updates never reload by themselves: the bar asks first.
function registerWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (worker) => {
      if (!worker || !navigator.serviceWorker.controller) return;
      const bar = h('div', { class: 'update', role: 'status' }, 'A new version is ready.',
        h('button', { type: 'button', class: 'btn-fill small', onClick: () => { worker.postMessage('skipWaiting'); bar.remove(); } }, 'Update'));
      document.body.append(bar);
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    });
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
  }).catch(() => {});
}

tabs.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-tab]');
  if (!a) return;
  e.preventDefault();
  go(a.getAttribute('href'), { replace: true });
});

start();
