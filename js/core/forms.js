// Finds the dictionary form (lemma) of an inflected English word.
// Pure; unit-tested. Entries list their own forms; this covers every other
// headword in the index (e.g. "abandoned" -> "abandon", "went" -> "go").

// Irregular forms -> lemma. Common verbs, nouns and adjectives.
const IRREGULAR = {
  am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', been: 'be', being: 'be',
  has: 'have', had: 'have', having: 'have', does: 'do', did: 'do', done: 'do',
  went: 'go', gone: 'go', goes: 'go', made: 'make', took: 'take', taken: 'take',
  came: 'come', saw: 'see', seen: 'see', knew: 'know', known: 'know',
  got: 'get', gotten: 'get', gave: 'give', given: 'give', found: 'find',
  thought: 'think', told: 'tell', became: 'become', left: 'leave', felt: 'feel',
  brought: 'bring', began: 'begin', begun: 'begin', kept: 'keep', held: 'hold',
  wrote: 'write', written: 'write', stood: 'stand', heard: 'hear', meant: 'mean',
  met: 'meet', ran: 'run', paid: 'pay', sat: 'sit', spoke: 'speak', spoken: 'speak',
  lay: 'lie', lain: 'lie', led: 'lead', grew: 'grow', grown: 'grow', lost: 'lose',
  fell: 'fall', fallen: 'fall', sent: 'send', built: 'build', understood: 'understand',
  drew: 'draw', drawn: 'draw', broke: 'break', broken: 'break', spent: 'spend',
  rose: 'rise', risen: 'rise', arose: 'arise', arisen: 'arise', drove: 'drive',
  driven: 'drive', bought: 'buy', wore: 'wear', worn: 'wear', chose: 'choose',
  chosen: 'choose', sought: 'seek', threw: 'throw', thrown: 'throw', caught: 'catch',
  dealt: 'deal', won: 'win', forgot: 'forget', forgotten: 'forget', sold: 'sell',
  fought: 'fight', taught: 'teach', ate: 'eat', eaten: 'eat', flew: 'fly',
  flown: 'fly', hid: 'hide', hidden: 'hide', rode: 'ride', ridden: 'ride',
  sang: 'sing', sung: 'sing', swam: 'swim', swum: 'swim', drank: 'drink',
  drunk: 'drink', slept: 'sleep', woke: 'wake', woken: 'wake', shook: 'shake',
  shaken: 'shake', stole: 'steal', stolen: 'steal', froze: 'freeze',
  frozen: 'freeze', bit: 'bite', bitten: 'bite', bled: 'bleed', bred: 'breed',
  burnt: 'burn', burst: 'burst', fed: 'feed', fled: 'flee', hung: 'hang',
  lent: 'lend', lit: 'light', mistook: 'mistake', mistaken: 'mistake',
  overcame: 'overcome', shone: 'shine', shot: 'shoot', sank: 'sink', sunk: 'sink',
  slid: 'slide', spun: 'spin', stuck: 'stick', struck: 'strike', swore: 'swear',
  sworn: 'swear', tore: 'tear', torn: 'tear', withdrew: 'withdraw',
  withdrawn: 'withdraw', bent: 'bend', bound: 'bind', dug: 'dig', forbade: 'forbid',
  forbidden: 'forbid', forgave: 'forgive', forgiven: 'forgive', underwent: 'undergo',
  undergone: 'undergo', wept: 'weep', wound: 'wind', smelt: 'smell', spelt: 'spell',
  learnt: 'learn', dreamt: 'dream', leapt: 'leap',
  men: 'man', women: 'woman', children: 'child', people: 'person', feet: 'foot',
  teeth: 'tooth', mice: 'mouse', geese: 'goose', lives: 'life', wives: 'wife',
  knives: 'knife', leaves: 'leaf', halves: 'half', shelves: 'shelf',
  thieves: 'thief', wolves: 'wolf', analyses: 'analysis', crises: 'crisis',
  phenomena: 'phenomenon', criteria: 'criterion', data: 'datum',
  better: 'good', best: 'good', worse: 'bad', worst: 'bad', further: 'far',
  furthest: 'far', farther: 'far', farthest: 'far', less: 'little', least: 'little',
  more: 'much', most: 'much',
};

const VOWEL = /[aeiou]/;

// Every lemma the word might come from, most likely first. The caller keeps
// the ones that are real headwords.
export function lemmaCandidates(word) {
  const w = String(word || '').toLowerCase().trim();
  const out = [];
  const add = (lemma, rule) => {
    if (lemma && lemma.length >= 2 && lemma !== w && !out.some((c) => c.lemma === lemma)) out.push({ lemma, rule });
  };
  if (IRREGULAR[w]) add(IRREGULAR[w], 'irregular');
  if (w.length < 3) return out;

  const ends = (s) => w.endsWith(s);
  const cut = (n) => w.slice(0, -n);

  if (ends('ies') && w.length > 4) add(cut(3) + 'y', 'ies');
  if (ends('ied') && w.length > 4) add(cut(3) + 'y', 'ied');
  if (ends('ier')) add(cut(3) + 'y', 'ier');
  if (ends('iest')) add(cut(4) + 'y', 'iest');
  if (ends('ves')) { add(cut(3) + 'f', 'ves'); add(cut(3) + 'fe', 'ves'); }
  if (ends('es')) add(cut(2), 'es');
  if (ends('s') && !ends('ss')) add(cut(1), 's');
  if (ends('ing') && w.length > 4) {
    const stem = cut(3);
    add(stem, 'ing');
    add(stem + 'e', 'ing');
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) add(stem.slice(0, -1), 'ing');
    if (ends('ying')) add(cut(4) + 'ie', 'ing');
  }
  if (ends('ed') && w.length > 3) {
    const stem = cut(2);
    add(stem, 'ed');
    add(cut(1), 'ed'); // "arranged" -> "arrange"
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) add(stem.slice(0, -1), 'ed');
  }
  if (ends('er') && w.length > 4) {
    const stem = cut(2);
    add(stem, 'er');
    add(cut(1), 'er');
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) add(stem.slice(0, -1), 'er');
  }
  if (ends('est') && w.length > 5) {
    const stem = cut(3);
    add(stem, 'est');
    add(cut(2), 'est');
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) add(stem.slice(0, -1), 'est');
  }
  if (ends('ly') && w.length > 4 && VOWEL.test(cut(2))) {
    // only for adverbs that the index lacks: "quickly" -> "quick" (marked "adverb of")
    add(cut(2), 'ly');
    if (ends('ily')) add(cut(3) + 'y', 'ly');
  }
  return out;
}
