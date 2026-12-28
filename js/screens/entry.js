import { h, sheet, toast, speakerIcon } from '../ui/dom.js';
import * as store from '../data/store.js';
import { speak, supported as canSpeak } from '../ui/speech.js';
import { posShort } from '../core/text.js';
import { go, back, levelBadge } from '../ui/nav.js';
import { kb } from './search.js';

const exText = (x) => (typeof x === 'string' ? x : x?.en || '');

export async function render(root, key, wantPos) {
  const index = store.getIndex();
  const head = index.heads.get(key);
  root.append(h('header', { class: 'nav' }, h('button', { type: 'button', class: 'link', onClick: back }, '‹ Search')));
  if (!head) { root.append(h('p', { class: 'hint pad' }, 'This word is not in the dictionary.')); return; }
  await store.addRecent(head.key, head.hw);
  const part = head.parts.find((p) => p.pos === decodeURIComponent(wantPos || '')) || head.parts[0];

  if (head.parts.length > 1) {
    root.append(h('div', { class: 'pad' }, h('div', { class: 'seg' }, head.parts.map((p) => h('button', {
      type: 'button', class: p === part ? 'on' : '', 'aria-pressed': String(p === part),
      onClick: () => go(`#/w/${encodeURIComponent(head.key)}/${encodeURIComponent(p.pos)}`, { replace: true }),
    }, p.pos)))));
  }

  const entry = part.id ? await store.getEntry(part.id) : null;
  if (entry) return renderLearner(root, entry, index);
  const basic = await store.getBasic(head.hw, part.pos);
  return renderBasic(root, head, part, basic);
}

const say = (text, accent) => speak(text, { accent, rate: store.getSettings().rate });

function headCard(hw, pos, level, ipa, extra = []) {
  return h('section', { class: 'card' },
    h('div', { class: 'hw-line' }, h('h1', { class: 'hw' }, hw), h('span', { class: 'pos' }, pos), h('span', { class: 'grow' }), levelBadge(level)),
    ['uk', 'us'].map((acc) => h('div', { class: 'ipa-line' },
      h('span', { class: 'acc' }, acc.toUpperCase()),
      ipa?.[acc] ? h('span', { class: 'ipa' }, ipa[acc].split(',').map((x) => `/${x.trim()}/`).join(', ')) : h('span', { class: 'ipa muted' }, '—'),
      canSpeak ? h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Say ${hw}, ${acc === 'uk' ? 'British' : 'American'}`, onClick: () => say(hw, acc) }, speakerIcon()) : null)),
    extra);
}

async function renderLearner(root, entry, index) {
  const saved = await store.getSavedOne(entry.id);
  const savedSet = new Set(saved?.senses || []);

  root.append(headCard(entry.hw, entry.pos, entry.cefr, entry.ipa, [
    entry.forms?.length ? h('p', { class: 'forms' }, h('b', {}, 'Forms '), entry.forms.join(' · ')) : null,
    entry.note ? h('p', { class: 'note' }, entry.note) : null,
  ]));

  // Short cues at the top when the entry is long, like a contents line.
  const cues = entry.senses.map((s, i) => s.sp ? h('a', { href: '#', class: 'cue', onClick: (e) => { e.preventDefault(); document.getElementById(`s${i + 1}`)?.scrollIntoView({ behavior: 'smooth' }); } }, `${i + 1} ${s.sp}`) : null).filter(Boolean);
  if (cues.length >= 3) root.append(h('nav', { class: 'cues pad', 'aria-label': 'Meanings' }, cues));

  entry.senses.forEach((sn, i) => {
    const saveBtn = h('button', { type: 'button', class: 'link small', 'aria-pressed': String(savedSet.has(i)), onClick: async () => {
      const r = await store.toggleSense(entry.id, i);
      const on = !!r?.senses.includes(i);
      saveBtn.setAttribute('aria-pressed', String(on));
      saveBtn.textContent = on ? '✓ Saved' : '+ Save this meaning';
      toast(on ? 'Saved' : 'Removed from Saved');
    } }, savedSet.has(i) ? '✓ Saved' : '+ Save this meaning');
    root.append(h('section', { class: 'card sense', id: `s${i + 1}` },
      h('div', { class: 'sense-top' }, h('span', { class: 'num' }, String(i + 1)), sn.sp ? h('span', { class: 'gw' }, sn.sp.toUpperCase()) : null, (sn.gram || []).map((g) => h('span', { class: 'chip-gram' }, g))),
      h('p', { class: 'def' }, sn.en),
      (sn.pat || []).length ? h('ul', { class: 'pats' }, sn.pat.map((p) => h('li', {}, p))) : null,
      examples(sn.ex),
      (sn.syn || []).length ? h('p', { class: 'rel' }, h('span', { class: 'rel-k' }, 'SYNONYM '), sn.syn.join(', ')) : null,
      (sn.opp || []).length ? h('p', { class: 'rel' }, h('span', { class: 'rel-k' }, 'OPPOSITE '), sn.opp.join(', ')) : null,
      (sn.col || []).length ? h('div', { class: 'cols' }, h('p', { class: 'caption' }, 'Collocations'), h('div', { class: 'chips' }, sn.col.map((c) => h('span', { class: 'chip' }, c)))) : null,
      saveBtn));
  });

  for (const b of entry.boxes || []) root.append(box(b));

  const extra = [];
  if (entry.phrasal?.length) {
    extra.push(h('p', { class: 'caption' }, 'Phrasal verbs'));
    for (const p of entry.phrasal) extra.push(h('div', { class: 'phrase' },
      h('p', {}, h('b', {}, p.pv), ' ', (p.gram || []).map((g) => h('span', { class: 'chip-gram' }, g))),
      h('p', { class: 'def' }, p.en),
      (p.pat || []).length ? h('ul', { class: 'pats' }, p.pat.map((x) => h('li', {}, x))) : null,
      examples(p.ex)));
  }
  if (entry.idioms?.length) {
    extra.push(h('p', { class: 'caption' }, 'Idioms'));
    for (const p of entry.idioms) extra.push(h('div', { class: 'phrase' },
      h('p', {}, h('b', {}, p.idiom), p.label ? h('span', { class: 'label' }, ` ${p.label}`) : null),
      h('p', { class: 'def' }, p.en),
      examples(p.ex)));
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
    h('p', {}, 'Learner entry written for this dictionary. Level: ', entry.cefr?.startsWith('C') ? 'Octanove C1/C2 (CC BY-SA 4.0)' : 'CEFR-J', '. Sound: your device’s voices.'),
    h('button', { type: 'button', class: 'link', onClick: () => report(entry.id, entry.hw, entry.rev) }, 'Report a problem')));
}

function box(b) {
  const title = { grammar: 'Grammar point', synonyms: 'Synonyms', which: 'Which word?', collocations: 'Collocations', 'british-american': 'British / American' }[b.type] || 'Note';
  const body = [h('p', { class: 'box-k' }, title), b.title ? h('p', { class: 'box-t' }, b.title) : null];
  if (b.text) body.push(h('p', {}, b.text));
  if (b.items) body.push(h('ul', { class: 'box-list' }, b.items.map((it) => h('li', {}, h('b', {}, it.w), ' ', it.text))));
  if (b.groups) for (const g of b.groups) body.push(h('p', { class: 'box-g' }, g.label), h('p', {}, (g.items || []).join(' · ')));
  for (const r of b.right || []) body.push(h('p', { class: 'good' }, h('span', { class: 'mark' }, '✓ '), r));
  for (const r of b.wrong || []) body.push(h('p', { class: 'bad' }, h('span', { class: 'mark' }, '✗ '), r));
  return h('section', { class: `card box box-${b.type}` }, body);
}

function examples(list) {
  if (!list?.length) return null;
  return h('div', { class: 'exs' }, list.map((x) => {
    const t = exText(x);
    return h('div', { class: 'ex' }, h('div', { class: 'ex-row' }, h('p', { class: 'ex-en' }, t),
      canSpeak ? h('button', { type: 'button', class: 'icon-btn muted', 'aria-label': 'Say this example', onClick: () => say(t, store.getSettings().accent) }, speakerIcon()) : null));
  }));
}

async function renderBasic(root, head, part, basic) {
  const manifest = store.getManifest();
  const learnerPack = part.id && manifest?.packs.find((p) => (p.words || []).some(([id]) => id === part.id));
  const basicPack = manifest?.packs.find((p) => p.kind === 'basic' && p.level === part.level);
  root.append(headCard(head.hw, part.pos, part.level, basic?.ipa));

  if (learnerPack) root.append(downloadCard(`The learner entry for this word is in the ${learnerPack.level} learner download (${kb(learnerPack.bytes)}).`, learnerPack));

  if (basic?.senses?.length) {
    basic.senses.forEach((sn, i) => root.append(h('section', { class: 'card sense basic' },
      h('div', { class: 'sense-top' }, h('span', { class: 'num' }, String(i + 1))),
      h('p', { class: 'def' }, sn.en),
      examples(sn.ex),
      (sn.syn || []).length ? h('p', { class: 'rel' }, h('span', { class: 'rel-k' }, 'SAME MEANING '), sn.syn.join(', ')) : null)));
    root.append(h('footer', { class: 'src' },
      h('p', {}, h('b', {}, 'Basic entry. '), 'From Open English WordNet (CC BY 4.0), based on Princeton WordNet. Its definitions are written for linguists, not learners; a learner entry will replace it.'),
      h('button', { type: 'button', class: 'link', onClick: () => report('basic:' + head.key + ':' + part.pos, head.hw, 0) }, 'Report a problem')));
  } else if (basic) {
    root.append(h('section', { class: 'card' }, h('p', { class: 'hint' }, `There is no basic definition for this ${part.pos}. Its learner entry comes with the ${part.level} batches.`)));
  } else if (!learnerPack && basicPack) {
    root.append(downloadCard(`Download the ${part.level} basic entries (${kb(basicPack.bytes)}) to read a short definition now. The learner entry comes with the ${part.level} batches.`, basicPack));
  } else if (!learnerPack) {
    root.append(h('section', { class: 'card' }, h('p', { class: 'hint' }, `The learner entry for this word is not written yet. It comes with the ${part.level} batches.`)));
  }
}

function downloadCard(text, pack) {
  return h('section', { class: 'card' }, h('p', { class: 'hint' }, text),
    h('button', { type: 'button', class: 'btn-fill', onClick: async (e) => {
      e.target.disabled = true;
      try { await store.downloadPack(pack, (f) => { e.target.textContent = `Downloading ${Math.round(f * 100)}%`; }); go(location.hash, { replace: true }); }
      catch (err) { e.target.disabled = false; e.target.textContent = 'Try again'; toast(err.message); }
    } }, 'Download'));
}

async function report(id, hw, rev) {
  const text = await sheet((close) => {
    const ta = h('textarea', { rows: 5, placeholder: 'What is wrong? For example: sense 2, the second example sounds unnatural.', 'aria-label': 'Problem' });
    setTimeout(() => ta.focus(), 50);
    return h('form', { class: 'sheet-body', onSubmit: (e) => { e.preventDefault(); close(ta.value.trim()); } },
      h('h2', {}, `Report a problem: ${hw}`), ta,
      h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'link', onClick: () => close('') }, 'Cancel'), h('button', { type: 'submit', class: 'btn-fill' }, 'Save note')));
  });
  if (!text) return;
  await store.addNote({ entryId: id, rev, text });
  toast('Saved. Settings → Your notes collects them.');
}
