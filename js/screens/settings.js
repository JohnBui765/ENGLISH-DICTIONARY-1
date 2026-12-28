import { h, clear, toast, copyText } from '../ui/dom.js';
import * as store from '../data/store.js';
import { speak, bestVoice, supported as canSpeak } from '../ui/speech.js';
import { kb } from './search.js';
import { APP_VERSION } from '../ui/nav.js';

export async function render(root) {
  root.append(h('header', { class: 'top' }, h('h1', {}, 'Settings')));
  const s = store.getSettings();

  // Downloads
  const dl = h('section', { class: 'card' }, h('h2', {}, 'Offline entries'));
  const levelsEl = h('div');
  dl.append(levelsEl);
  root.append(dl);
  async function drawLevels() {
    clear(levelsEl);
    const m = store.getManifest();
    const have = await store.installedPacks();
    if (!m?.packs?.length) { levelsEl.append(h('p', { class: 'hint' }, 'Could not reach the list of downloads. Check the connection.')); return; }
    for (const p of m.packs) {
      const got = have[p.id];
      const stale = got && got.version !== p.version;
      const btn = h('button', { type: 'button', class: got && !stale ? 'link small danger' : 'btn-fill small', onClick: async () => {
        btn.disabled = true;
        try {
          if (got && !stale) await store.removePack(p.id);
          else await store.downloadPack(p, (f) => { btn.textContent = `${Math.round(f * 100)}%`; });
        } catch (e) { toast(e.message); }
        drawLevels();
      } }, got && !stale ? 'Remove' : stale ? 'Update' : 'Download');
      levelsEl.append(h('div', { class: 'set-row' }, h('span', {}, h('b', {}, p.level), ` · ${p.count} entries · ${kb(p.bytes)}`, got && !stale ? ' · saved' : ''), btn));
    }
    levelsEl.append(h('p', { class: 'hint' }, 'Other levels appear here as their entries are written.'));
  }
  drawLevels();

  // Voice
  const accSeg = h('div', { class: 'seg' }, [['uk', 'UK'], ['us', 'US']].map(([v, l]) => h('button', { type: 'button', class: s.accent === v ? 'on' : '', 'aria-pressed': String(s.accent === v), onClick: async (e) => {
    await store.setSetting('accent', v);
    for (const b of accSeg.children) { b.className = b === e.currentTarget ? 'on' : ''; b.setAttribute('aria-pressed', String(b === e.currentTarget)); }
  } }, l)));
  const rate = h('input', { type: 'range', min: '0.5', max: '1.2', step: '0.05', value: String(s.rate), 'aria-label': 'Speaking speed', onChange: () => store.setSetting('rate', Number(rate.value)) });
  const showVi = h('input', { type: 'checkbox', checked: s.showVi, onChange: () => store.setSetting('showVi', showVi.checked) });
  const voiceName = (acc) => bestVoice(acc)?.name || 'device default';
  root.append(h('section', { class: 'card' }, h('h2', {}, 'Sound and examples'),
    h('div', { class: 'set-row' }, h('span', {}, 'Accent for examples'), accSeg),
    h('div', { class: 'set-row' }, h('span', {}, 'Speed'), rate),
    canSpeak ? h('p', { class: 'hint' }, `Voices: UK ${voiceName('uk')}, US ${voiceName('us')}. For better voices on iPhone: Settings → Accessibility → Spoken Content → Voices → English, then download an Enhanced or Premium voice.`) : h('p', { class: 'hint' }, 'This browser has no speech voices.'),
    canSpeak ? h('button', { type: 'button', class: 'link small', onClick: () => speak('The top floor affords a clear view of the river.', { accent: store.getSettings().accent, rate: Number(rate.value) }) }, 'Test the voice') : null,
    h('label', { class: 'set-row' }, h('span', {}, 'Show Vietnamese under examples'), showVi)));

  // Notes
  const notes = await store.getNotes();
  root.append(h('section', { class: 'card' }, h('h2', {}, 'Your notes'),
    h('p', { class: 'hint' }, notes.length ? `${notes.length} problem report${notes.length > 1 ? 's' : ''} saved. Copy them and send them to Claude for the next batch.` : 'Notes you save with “Report a problem” collect here.'),
    notes.length ? h('div', { class: 'set-row' },
      h('button', { type: 'button', class: 'btn-fill small', onClick: async () => {
        const text = notes.map((n) => `${n.entryId} (rev ${n.rev ?? 1}): ${n.text}`).join('\n');
        toast((await copyText(text)) ? 'Notes copied' : 'Copying failed');
      } }, 'Copy notes'),
      h('button', { type: 'button', class: 'link small danger', onClick: async () => { await store.clearNotes(); toast('Notes cleared'); root.replaceChildren(); render(root); } }, 'Clear')) : null));

  // Storage
  const info = await store.storageInfo();
  root.append(h('section', { class: 'card' }, h('h2', {}, 'Storage'),
    h('p', { class: 'hint' }, info.memoryOnly
      ? 'This browser is not letting the app save data (private mode?). Downloads last only until you close it.'
      : `${info.persisted ? 'Saved data is protected from automatic clean-up.' : 'The browser may clear saved data if the device runs low on space.'} In use: ${kb(info.usage)}.`)));

  // About
  root.append(h('section', { class: 'card about' }, h('h2', {}, 'About and credits'),
    h('p', {}, 'Learner entries are written for this dictionary and reviewed in batches. They copy no text from Oxford, Longman, Cambridge, Macmillan or Wiktionary.'),
    h('p', {}, h('b', {}, 'Levels A1–B2: '), 'CEFR-J Vocabulary Profile, version 1.5. © Tono Laboratory, Tokyo University of Foreign Studies. Free for research and commercial use with citation. Via Open Language Profiles.'),
    h('p', {}, h('b', {}, 'Levels C1–C2: '), 'Octanove Vocabulary Profile C1/C2, version 1.0, by Octanove Labs, under the Creative Commons Attribution-ShareAlike 4.0 licence (creativecommons.org/licenses/by-sa/4.0). The file data/open/levels-c1c2.json stays under that licence.'),
    h('p', {}, h('b', {}, 'Sound: '), 'your device’s own voices.'),
    h('p', { class: 'hint' }, `Version ${APP_VERSION}`)));
}
