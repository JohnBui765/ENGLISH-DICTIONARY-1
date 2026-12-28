"""Builds basic entries for every CEFR headword from Open English WordNet.

  python3 -I tools/build-basic.py PATH/TO/english-wordnet/src/yaml

Writes data-src/basic/basic-<level>.json (one record per word + part of speech
on the CEFR lists). A basic entry has up to 5 senses in WordNet's order (most
frequent first), up to 2 examples each, synonyms, and IPA where WordNet has it.
It is NOT a learner entry: WordNet definitions are written for linguists, so the
app labels these "Basic entry" until a learner entry replaces them.

Open English WordNet: CC BY 4.0, derived from Princeton WordNet (WordNet
licence). Get it with:  git clone --depth 1 https://github.com/globalwordnet/english-wordnet
"""
import csv, glob, json, os, re, sys
import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WN_POS = {'noun': ['n'], 'verb': ['v'], 'adjective': ['a', 's'], 'adverb': ['r']}
POS_CODE = {'verb': 'v', 'noun': 'n', 'adjective': 'adj', 'adverb': 'adv', 'preposition': 'prep',
            'conjunction': 'conj', 'pronoun': 'pron', 'determiner': 'det'}
MAX_SENSES, MAX_EX = 5, 2


def norm_ipa(s, variety):
    """WordNet's IPA into the app's broad, dictionary-style notation."""
    s = s.replace('ɹ', 'r').replace('ɫ', 'l').replace('\u0329', '').replace('ɚ', 'ər').replace('ɝ', 'ɜːr')
    s = s.replace('ɛ', 'e').replace('ɐ', 'ʌ').replace('ɾ', 't').replace('g', 'ɡ').replace('.', '')
    if variety == 'GB':
        s = s.replace('ɜ', 'ɜː').replace('ːː', 'ː')
    return s


def load(yaml_dir):
    loader = getattr(yaml, 'CSafeLoader', yaml.SafeLoader)
    load_ = lambda p: yaml.load(open(p, encoding='utf-8'), Loader=loader) or {}
    synsets = {}
    for p in glob.glob(os.path.join(yaml_dir, '*.yaml')):
        b = os.path.basename(p)
        if b.split('.')[0] in ('noun', 'verb', 'adj', 'adv'):
            synsets.update(load_(p))
    entries = {}
    for p in glob.glob(os.path.join(yaml_dir, 'entries-*.yaml')):
        if p.endswith('-name.yaml'):
            continue
        for lemma, by_pos in load_(p).items():
            entries.setdefault(lemma.lower(), {}).update(by_pos)
    return synsets, entries


def ex_text(x):
    return x.get('text', '') if isinstance(x, dict) else str(x)


def basic_for(hw, pos, level, synsets, entries):
    rec = {'id': re.sub(r'\s+', '-', hw.lower()) + '-' + POS_CODE.get(pos, re.sub(r'\W+', '', pos)),
           'hw': hw, 'pos': pos, 'cefr': level, 'basic': True, 'ipa': {}, 'senses': []}
    by_pos = entries.get(hw.lower(), {})
    for wp in WN_POS.get(pos, []):
        e = by_pos.get(wp)
        if not e:
            continue
        for pr in e.get('pronunciation') or []:
            var = pr.get('variety')
            key = 'uk' if var == 'GB' else 'us' if var == 'US' else None
            if key and key not in rec['ipa']:
                rec['ipa'][key] = norm_ipa(pr['value'], var)
        for sn in e.get('sense') or []:
            if len(rec['senses']) >= MAX_SENSES:
                break
            ss = synsets.get(sn['synset'])
            if not ss:
                continue
            syn = [m for m in ss.get('members', []) if m.lower() != hw.lower()][:4]
            ex = [ex_text(x) for x in ss.get('example') or []][:MAX_EX]
            rec['senses'].append({'en': (ss.get('definition') or [''])[0], 'ex': ex, 'syn': syn})
    return rec


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    synsets, entries = load(sys.argv[1])
    rows = []
    for name in ('cefrj-vocabulary-profile-1.5.csv', 'octanove-vocabulary-profile-c1c2-1.0.csv'):
        with open(os.path.join(ROOT, 'data-src/lists', name), encoding='utf-8') as f:
            for r in csv.DictReader(f):
                hw = r['headword'].split('/')[0].strip()
                pos = {'vern': 'verb'}.get(r['pos'].strip(), r['pos'].strip())
                rows.append((hw, pos, r['CEFR'].strip()))
    seen, out, empty = set(), {}, 0
    for hw, pos, lv in rows:
        if (hw.lower(), pos) in seen:
            continue
        seen.add((hw.lower(), pos))
        rec = basic_for(hw, pos, lv, synsets, entries)
        if not rec['senses']:
            empty += 1
        out.setdefault(lv, []).append(rec)
    os.makedirs(os.path.join(ROOT, 'data-src/basic'), exist_ok=True)
    for lv, recs in sorted(out.items()):
        json.dump(recs, open(os.path.join(ROOT, f'data-src/basic/basic-{lv.lower()}.json'), 'w', encoding='utf-8'),
                  ensure_ascii=False, separators=(',', ':'))
        print(f'{lv}: {len(recs)} records, {sum(1 for r in recs if r["senses"])} with WordNet senses, '
              f'{sum(1 for r in recs if r["ipa"])} with IPA')
    print(f'{empty} records without WordNet senses (mostly grammar words: prepositions, determiners, pronouns)')


if __name__ == '__main__':
    main()
