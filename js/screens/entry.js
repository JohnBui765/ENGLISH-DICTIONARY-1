import { h, clear, sheet, toast, speakerIcon } from '../ui/dom.js';
import * as store from '../data/store.js';
import { speak, supported as canSpeak } from '../ui/speech.js';
import { posShort } from '../core/text.js';
import { go, back, levelBadge } from '../ui/nav.js';
import { kb } from './search.js';

export async function render(root, key, wantPos) {
  const index = store.getIndex();
  const head = index.heads.get(key);
  const nav = h('header', { class: 'nav' }, h('button', { type: 'button', class: 'link', onClick: back }, '‹ Search'));
  root.append(nav);
  if (!head) { root.append(h('p', { class: 'hint pad' }, 'This word is not in the dictionary.')); return; }
  await store.addRecent(head.key, head.hw);
  const part = head.parts.find((p) => p.pos === decodeURIComponent(wantPos || '')) || head.parts[0];
  const s = store.getSettings();

  if (head.parts.length > 1) {
    root.append(h('div', { class: 'pad' }, h('div', { class: 'seg' }, head.parts.map((p) => h('button', {
      type: 'button', class: p === part ? 'on' : '', 'aria-pressed': String(p === part),
      onClick: () => go(`#/w/${encodeURIComponent(head.key)}/${encodeURIComponent(p.pos)}`, { replace: true }),
    }, p.pos)))));
  }

  const entry = part.id ? await store.getEntry(part.id) : null;
  if (!entry) return renderBasic(root, head, part);

  const say = (text, accent) => speak(text, { accent, rate: s.rate });
  const saved = await store.getSavedOne(entry.id);
  const savedSet = new Set(saved?.senses || []);

  // Head card
  root.append(h('section', { class: 'card' },
    h('div', { class: 'hw-line' }, h('h1', { class: 'hw' }, entry.hw), h('span', { class: 'pos' }, entry.pos), h('span', { class: 'grow' }), levelBadge(entry.cefr)),
    ['uk', 'us'].map((acc) => entry.ipa?.[acc] ? h('div', { class: 'ipa-line' },
      h('span', { class: 'acc' }, acc.toUpperCase()),
      h('span', { class: 'ipa' }, `/${entry.ipa[acc]}/`),
      canSpeak ? h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Say ${entry.hw}, ${acc === 'uk' ? 'British' : 'American'}`, onClick: () => say(entry.hw, acc) }, speakerIcon()) : null) : null),
    entry.forms?.length ? h('p', { class: 'forms' }, h('b', {}, 'Forms '), entry.forms.join(' · ')) : null,
    entry.note ? h('p', { class: 'note' }, entry.note) : null));

  // Senses
  entry.senses.forEach((sn, i) => {
    const saveBtn = h('button', { type: 'button', class: 'link small', 'aria-pressed': String(savedSet.has(i)), onClick: async () => {
      const r = await store.toggleSense(entry.id, i);
      const on = !!r?.senses.includes(i);
      saveBtn.setAttribute('aria-pressed', String(on));
      saveBtn.textContent = on ? '✓ Saved' : '+ Save this meaning';
      toast(on ? 'Saved' : 'Removed from Saved');
    } }, savedSet.has(i) ? '✓ Saved' : '+ Save this meaning');
    root.append(h('section', { class: 'card sense' },
      h('div', { class: 'sense-top' }, h('span', { class: 'num' }, String(i + 1)), sn.gw ? h('span', { class: 'gw' }, sn.gw) : null, (sn.gram || []).map((g) => h('span', { class: 'chip-gram' }, g))),
      h('p', { class: 'def' }, sn.en),
      h('p', { class: 'vi', lang: 'vi' }, h('span', { class: 'bar-mark' }, '| '), sn.vi),
      (sn.pat || []).length ? h('ul', { class: 'pats' }, sn.pat.map((p) => h('li', {}, p))) : null,
      examples(sn.ex, say, s.showVi),
      (sn.col || []).length ? h('div', { class: 'cols' }, h('p', { class: 'caption' }, 'Collocations'), h('div', { class: 'chips' }, sn.col.map((c) => h('span', { class: 'chip' }, c)))) : null,
      saveBtn));
  });

  // Phrases, family, mistake
  const extra = [];
  if (entry.phrases?.length) {
    extra.push(h('p', { class: 'caption' }, entry.phrases.length > 1 ? 'Phrases' : 'Phrase'));
    for (const p of entry.phrases) {
      extra.push(h('div', { class: 'phrase' },
        h('p', {}, h('b', {}, p.phrase), p.label ? h('span', { class: 'label' }, ` ${p.label}`) : null),
        h('p', { class: 'def' }, p.en, h('span', { class: 'vi-inline', lang: 'vi' }, `  | ${p.vi}`)),
        examples(p.ex, say, s.showVi)));
    }
  }
  if (entry.family?.length) {
    extra.push(h('p', { class: 'caption' }, 'Word family'));
    extra.push(h('div', { class: 'family' }, entry.family.map((f) => {
      const k = f.w.toLowerCase();
      const there = index.heads.get(k);
      const lv = there?.parts.find((p) => p.pos === f.pos)?.level;
      return there
        ? h('button', { type: 'button', class: 'link fam', onClick: () => go(`#/w/${encodeURIComponent(k)}/${encodeURIComponent(f.pos)}`) }, `${f.w} (${posShort(f.pos)})`, lv ? levelBadge(lv) : null)
        : h('span', { class: 'fam plain' }, `${f.w} (${posShort(f.pos)})`);
    })));
  }
  if (entry.mistake) {
    extra.push(h('p', { class: 'caption' }, 'Common mistake'));
    extra.push(h('p', { class: 'bad' }, h('span', { class: 'mark' }, '✗ '), entry.mistake.bad));
    extra.push(h('p', { class: 'good' }, h('span', { class: 'mark' }, '✓ '), entry.mistake.good));
    if (entry.mistake.why) extra.push(h('p', { class: 'why' }, entry.mistake.why));
  }
  if (extra.length) root.append(h('section', { class: 'card' }, extra));

  root.append(h('footer', { class: 'src' },
    h('p', {}, 'Written for this dictionary. Level: ', entry.cefr?.startsWith('C') ? 'Octanove C1/C2 (CC BY-SA 4.0)' : 'CEFR-J', '. Sound: your device’s voices.'),
    h('button', { type: 'button', class: 'link', onClick: () => report(entry) }, 'Report a problem')));
}

function examples(list, say, showVi) {
  if (!list?.length) return null;
  return h('div', { class: 'exs' }, list.map((ex) => {
    const vi = h('p', { class: 'ex-vi', lang: 'vi', hidden: !showVi }, ex.vi);
    const toggle = h('button', { type: 'button', class: 'link tiny', hidden: showVi || !ex.vi, onClick: () => { vi.hidden = false; toggle.hidden = true; } }, 'Show Vietnamese');
    return h('div', { class: 'ex' },
      h('div', { class: 'ex-row' }, h('p', { class: 'ex-en' }, ex.en),
        canSpeak ? h('button', { type: 'button', class: 'icon-btn muted', 'aria-label': 'Say this example', onClick: () => say(ex.en, store.getSettings().accent) }, speakerIcon()) : null),
      vi, toggle);
  }));
}

async function renderBasic(root, head, part) {
  const s = store.getSettings();
  const manifest = store.getManifest();
  const pack = part.id && manifest?.packs.find((p) => (p.words || []).some(([id]) => id === part.id));
  root.append(h('section', { class: 'card' },
    h('div', { class: 'hw-line' }, h('h1', { class: 'hw' }, head.hw), h('span', { class: 'pos' }, part.pos), h('span', { class: 'grow' }), levelBadge(part.level)),
    canSpeak ? h('div', { class: 'ipa-line' },
      ['uk', 'us'].map((acc) => h('button', { type: 'button', class: 'pill', onClick: () => speak(head.hw, { accent: acc, rate: s.rate }) }, speakerIcon(), acc === 'uk' ? ' UK' : ' US'))) : null,
    pack
      ? h('div', {}, h('p', { class: 'hint' }, `This learner entry is in the ${pack.level} download (${kb(pack.bytes)}).`),
          h('button', { type: 'button', class: 'btn-fill', onClick: async (e) => {
            e.target.disabled = true;
            try { await store.downloadPack(pack, (f) => { e.target.textContent = `Downloading ${Math.round(f * 100)}%`; }); go(location.hash, { replace: true }); }
            catch (err) { e.target.disabled = false; e.target.textContent = 'Try again'; toast(err.message); }
          } }, 'Download'))
      : h('p', { class: 'hint' }, `The learner entry for this word is not written yet. It comes with the ${part.level} batches.`)));
}

async function report(entry) {
  const text = await sheet((close) => {
    const ta = h('textarea', { rows: 5, placeholder: 'What is wrong? For example: sense 2, the Vietnamese should be …', 'aria-label': 'Problem' });
    setTimeout(() => ta.focus(), 50);
    return h('form', { class: 'sheet-body', onSubmit: (e) => { e.preventDefault(); close(ta.value.trim()); } },
      h('h2', {}, `Report a problem: ${entry.hw}`), ta,
      h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'link', onClick: () => close('') }, 'Cancel'), h('button', { type: 'submit', class: 'btn-fill' }, 'Save note')));
  });
  if (!text) return;
  await store.addNote({ entryId: entry.id, rev: entry.rev, text });
  toast('Saved. Settings → Your notes collects them.');
}
