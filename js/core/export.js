// Turns saved senses into Vocab Studio's one-line list format, so they can be
// pasted into English-Practice-1 ("1. afford (v) /əˈfɔːd/ : i) ... ii) ...").
import { posShort } from './text.js';

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];
const exText = (x) => (typeof x === 'string' ? x : x?.en || '');

// saved: [{ entry, senses: [index,...] }]  ->  text
export function toVocabStudio(saved, { title = '' } = {}) {
  const lines = [];
  if (title) lines.push(title, '');
  saved.forEach(({ entry, senses }, i) => {
    const picked = (senses?.length ? senses : entry.senses.map((_, j) => j))
      .map((j) => entry.senses[j]).filter(Boolean);
    const meaning = picked.length === 1
      ? picked[0].en
      : picked.map((s, j) => `${ROMAN[j] || j + 1}) ${s.en}.`).join(' ');
    const ipa = entry.ipa?.uk ? ` /${entry.ipa.uk.split(',')[0].trim()}/` : '';
    lines.push(`${i + 1}. ${entry.hw} (${posShort(entry.pos)})${ipa} : ${meaning}`);
    for (const e of picked.flatMap((s) => s.ex || []).slice(0, 2)) lines.push(`Example: ${exText(e)}`);
  });
  return lines.join('\n') + '\n';
}
