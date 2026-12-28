// Navigation helpers shared by the screens (hash routes, so the app works
// from any folder on GitHub Pages).
import { h } from './dom.js';

export const APP_VERSION = '1.0.0';
let depth = 0; // screens opened inside the app, for the back button

export function go(hash, { replace = false } = {}) {
  if (replace) { history.replaceState(null, '', hash); dispatchEvent(new HashChangeEvent('hashchange')); return; }
  depth++;
  if (location.hash === hash) dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}
export function back() {
  if (depth > 0) { depth--; history.back(); } else go('#/', { replace: true });
}

const LEVEL_CLASS = { A1: 'a', A2: 'a', B1: 'b', B2: 'b', C1: 'c', C2: 'c' };
export const levelBadge = (lv) => (lv ? h('span', { class: `lv lv-${LEVEL_CLASS[lv] || 'b'}`, title: `CEFR ${lv}` }, lv) : null);
