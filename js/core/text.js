// Pure text helpers (no DOM). Unit-tested in Node.

// Lower case, NFC, unify quotes and dashes, collapse spaces, trim.
export function normalize(s) {
  return String(s ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc`´]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

// Removes accents for accent-free searching; Vietnamese đ becomes d.
export function stripAccents(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFC');
}

// The key used to match search text: normalised and accent-free.
export function searchKey(s) {
  return stripAccents(normalize(s));
}

export const POS_SHORT = Object.freeze({
  verb: 'v', noun: 'n', adjective: 'adj', adverb: 'adv', preposition: 'prep',
  conjunction: 'conj', pronoun: 'pron', determiner: 'det', number: 'num',
  'modal auxiliary': 'modal', 'be-verb': 'v', 'do-verb': 'v', 'have-verb': 'v',
  interjection: 'exclam', 'infinitive-to': 'prep',
});

export function posShort(pos) {
  return POS_SHORT[pos] || pos || '';
}

export const LEVELS = Object.freeze(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export function levenshtein(a, b, max = Infinity) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// The id an entry has in the data: "afford-v", "air-force-n", "modal-auxiliary" -> "modalauxiliary".
const ID_CODE = { verb: 'v', noun: 'n', adjective: 'adj', adverb: 'adv', preposition: 'prep', conjunction: 'conj', pronoun: 'pron', determiner: 'det' };
export function entryId(hw, pos) {
  return String(hw).toLowerCase().replace(/\s+/g, '-') + '-' + (ID_CODE[pos] || String(pos).replace(/[^\p{L}\p{N}_]+/gu, ''));
}
