import { h, clear } from '../ui/dom.js';
import * as store from '../data/store.js';
import { search } from '../core/search.js';
import { posShort } from '../core/text.js';
import { go, levelBadge } from '../ui/nav.js';

let query = '';
let lang = 'auto';

export async function render(root) {
  const results = h('div', { class: 'list', role: 'list' });
  const input = h('input', {
    type: 'search', class: 'search', placeholder: 'Search English or Vietnamese', value: query,
    autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search',
    'aria-label': 'Search',
    onInput: () => { query = input.value; draw(); },
  });
  const seg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Search language' },
    ...[['auto', 'English'], ['vi', 'Tiếng Việt']].map(([v, label]) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(lang === v), class: lang === v ? 'on' : '',
      onClick: () => { lang = v; for (const b of seg.children) b.className = b.textContent === label ? 'on' : ''; draw(); },
    }, label)));
  const banner = h('div');
  root.append(h('header', { class: 'top' }, h('h1', {}, 'Dictionary')), h('div', { class: 'pad' }, input, seg, banner), results);
  await drawBanner(banner);

  async function draw() {
    clear(results);
    const index = store.getIndex();
    if (!query.trim()) {
      const recent = await store.getRecent();
      if (recent.length) {
        results.append(h('p', { class: 'caption' }, 'Recent'));
        for (const r of recent.slice(0, 15)) {
          const head = index.heads.get(r.key);
          if (head) results.append(row(head, ''));
        }
      } else {
        results.append(h('p', { class: 'hint' }, `${index.heads.size.toLocaleString('en-GB')} words from the CEFR lists, A1 to C2. Words with a full learner entry show a dot.`));
      }
      return;
    }
    const found = search(index, query, { lang: lang === 'vi' ? 'vi' : 'auto' });
    if (!found.length) results.append(h('p', { class: 'hint' }, lang === 'vi' ? 'No Vietnamese meaning matches. Vietnamese search covers downloaded entries only.' : 'No match.'));
    let shownFuzzy = false;
    for (const r of found) {
      if (r.via === 'fuzzy' && !shownFuzzy) { results.append(h('p', { class: 'caption' }, 'Did you mean')); shownFuzzy = true; }
      const note = r.via === 'form' ? r.note : r.via === 'phrase' ? r.note : r.via === 'vi' ? r.note : '';
      results.append(row(r.head, note));
    }
  }

  function row(head, note) {
    const written = head.parts.some((p) => p.id);
    return h('button', { type: 'button', class: 'row', role: 'listitem', onClick: () => go(`#/w/${encodeURIComponent(head.key)}`) },
      h('span', { class: 'row-main' },
        h('span', { class: 'row-word' }, head.hw, written ? h('span', { class: 'dot', title: 'Learner entry', 'aria-label': 'learner entry' }) : null),
        h('span', { class: 'row-pos' }, head.parts.map((p) => posShort(p.pos)).join(', ')),
        note ? h('span', { class: 'row-note' }, note) : null),
      h('span', { class: 'row-levels' }, [...new Set(head.parts.map((p) => p.level))].map(levelBadge)));
  }
  draw();
  if (!matchMedia('(hover: hover)').matches) return;
  input.focus();
}

async function drawBanner(el) {
  const m = store.getManifest();
  const have = await store.installedPacks();
  const missing = (m?.packs || []).filter((p) => !have[p.id]);
  if (!missing.length) return;
  const p = missing[0];
  const bar = h('div', { class: 'bar' });
  const btn = h('button', { type: 'button', class: 'btn-fill', onClick: async () => {
    btn.disabled = true;
    try {
      await store.downloadPack(p, (f) => { btn.textContent = `Downloading ${Math.round(f * 100)}%`; });
      clear(el); go(location.hash || '#/', { replace: true });
    } catch (e) { btn.disabled = false; btn.textContent = 'Try again'; bar.querySelector('.bar-text').textContent = e.message; }
  } }, 'Download');
  bar.append(h('span', { class: 'bar-text' }, `Save the ${p.level} entries for offline use (${p.count} entries, ${kb(p.bytes)}).`), btn);
  el.append(bar);
}
export const kb = (b) => (b > 900_000 ? `${(b / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
