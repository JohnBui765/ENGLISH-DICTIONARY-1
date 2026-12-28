import { h, toast, copyText } from '../ui/dom.js';
import * as store from '../data/store.js';
import { toVocabStudio } from '../core/export.js';
import { posShort } from '../core/text.js';
import { go } from '../ui/nav.js';

export async function render(root) {
  root.append(h('header', { class: 'top' }, h('h1', {}, 'Saved')));
  const saved = (await store.getSaved()).sort((a, b) => a.at - b.at);
  const items = [];
  for (const s of saved) {
    const entry = await store.getEntry(s.key);
    if (entry) items.push({ entry, senses: s.senses });
  }
  if (!items.length) {
    root.append(h('p', { class: 'hint pad' }, 'Tap “+ Save this meaning” under any meaning to keep it here. You can then copy the list into Vocab Studio.'));
    return;
  }
  root.append(h('div', { class: 'pad' }, h('button', { type: 'button', class: 'btn-fill wide', onClick: async () => {
    const ok = await copyText(toVocabStudio(items));
    toast(ok ? 'Copied. In Vocab Studio, tap New list and paste.' : 'Copying failed on this device.', 3200);
  } }, `Copy ${items.length} for Vocab Studio`)));
  const list = h('div', { class: 'list' });
  for (const { entry, senses } of items) {
    list.append(h('div', { class: 'row' },
      h('button', { type: 'button', class: 'row-main plain', onClick: () => go(`#/w/${encodeURIComponent(entry.hw.toLowerCase())}/${encodeURIComponent(entry.pos)}`) },
        h('span', { class: 'row-word' }, entry.hw, h('span', { class: 'row-pos' }, ` ${posShort(entry.pos)}`)),
        h('span', { class: 'row-note' }, senses.map((i) => entry.senses[i]?.sp || entry.senses[i]?.en).filter(Boolean).join(' · '))),
      h('button', { type: 'button', class: 'link small', 'aria-label': `Remove ${entry.hw}`, onClick: async (e) => { await store.unsave(entry.id); e.target.closest('.row').remove(); } }, 'Remove')));
  }
  root.append(list);
}
