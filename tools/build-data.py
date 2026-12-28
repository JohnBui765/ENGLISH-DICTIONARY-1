"""Builds the app's data files from data-src/.

  python3 -I tools/build-data.py

Reads  data-src/lists/cefrj-vocabulary-profile-1.5.csv        (CEFR-J, A1-B2)
       data-src/lists/octanove-vocabulary-profile-c1c2-1.0.csv (Octanove, C1-C2, CC BY-SA 4.0)
       data-src/entries/*.json                                 (written learner entries)
Writes data/index.json, data/open/levels-c1c2.json, data/packs/<level>.json, data/manifest.json
Then run: node tools/update-sw.mjs
"""
import csv, json, hashlib, glob, os, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
POS_FIX = {'vern': 'verb'}
POS_CODE = {'verb': 'v', 'noun': 'n', 'adjective': 'adj', 'adverb': 'adv', 'preposition': 'prep',
            'conjunction': 'conj', 'pronoun': 'pron', 'determiner': 'det'}


def read_list(path):
    rows = []
    with open(path, encoding='utf-8') as f:
        for r in csv.DictReader(f):
            names = [n.strip() for n in r['headword'].split('/') if n.strip()]
            if not names:
                continue
            pos = POS_FIX.get(r['pos'].strip(), r['pos'].strip())
            hw, alts = names[0], [n for n in dict.fromkeys(names[1:]) if n.lower() != names[0].lower()]
            row = [hw, pos, r['CEFR'].strip()]
            if alts:
                row.append(alts)
            rows.append(row)
    return rows


def dump(path, obj):
    text = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    return text


def main():
    cefrj = read_list(P('data-src/lists/cefrj-vocabulary-profile-1.5.csv'))
    seen = {(r[0].lower(), r[1]) for r in cefrj}
    octa = [r for r in read_list(P('data-src/lists/octanove-vocabulary-profile-c1c2-1.0.csv')) if (r[0].lower(), r[1]) not in seen]
    dump(P('data/index.json'), {
        'source': 'CEFR-J Wordlist Version 1.5, compiled by Yukio Tono, Tokyo University of Foreign Studies (via Open Language Profiles). Free for research and commercial use with citation.',
        'rows': cefrj})
    dump(P('data/open/levels-c1c2.json'), {
        'source': 'Octanove Vocabulary Profile C1/C2, version 1.0, Open Language Profiles (github.com/openlanguageprofiles/olp-en-cefrj).',
        'licence': 'CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ . This file may be copied and changed under that licence.',
        'changes': 'Headwords with several spellings split into a headword and alternatives; rows already in CEFR-J left out; pos "vern" read as verb.',
        'rows': octa})

    levels = {}
    for r in cefrj + octa:
        levels.setdefault((r[0].lower(), r[1]), r[2])
    entries, ids = [], set()
    for path in sorted(glob.glob(P('data-src/entries/*.json'))):
        for e in json.load(open(path, encoding='utf-8')):
            if e['id'] in ids:
                sys.exit(f'duplicate id {e["id"]} in {path}')
            ids.add(e['id'])
            lv = levels.get((e['hw'].lower(), e['pos']))
            if lv and lv != e['cefr']:
                print(f'warning: {e["id"]} says {e["cefr"]}, list says {lv}', file=sys.stderr)
            entries.append(e)
    packs = []
    for lv in ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']:
        group = [e for e in entries if e['cefr'] == lv]
        if not group:
            continue
        group.sort(key=lambda e: (e['hw'].lower(), e['pos']))
        file = f'data/packs/{lv.lower()}.json'
        body = json.dumps(group, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
        ver = hashlib.sha256(body.encode()).hexdigest()[:10]
        text = dump(P(file), {'pack': lv, 'version': ver, 'entries': group})
        b = text.encode('utf-8')
        packs.append({'id': lv, 'kind': 'learner', 'level': lv, 'file': file, 'count': len(group), 'bytes': len(b),
                      'sha256': hashlib.sha256(b).hexdigest(), 'version': ver,
                      'words': [[e['id'], e['hw'], e['pos']] for e in group]})
    # Basic entries (Open English WordNet, CC BY 4.0) for every word, per level.
    written = {e['id'] for e in entries}
    for lv in ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']:
        src = P(f'data-src/basic/basic-{lv.lower()}.json')
        if not os.path.exists(src):
            continue
        group = []
        for r in json.load(open(src, encoding='utf-8')):
            if r['id'] in written:
                continue  # the learner entry replaces it
            group.append({**r, 'id': 'basic:' + r['id']})
        file = f'data/open/basic/{lv.lower()}.json'
        body = json.dumps(group, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
        ver = hashlib.sha256(body.encode()).hexdigest()[:10]
        text = dump(P(file), {'pack': 'basic-' + lv, 'version': ver,
                              'source': 'Open English WordNet 2026 (CC BY 4.0, https://en-word.net), derived from Princeton WordNet. Definitions, examples, synonyms and pronunciations selected per word; IPA symbols normalised.',
                              'entries': group})
        b = text.encode('utf-8')
        packs.append({'id': 'basic-' + lv, 'kind': 'basic', 'level': lv, 'file': file, 'count': len(group), 'bytes': len(b),
                      'sha256': hashlib.sha256(b).hexdigest(), 'version': ver})
    for f in glob.glob(P('data/packs/*.json')) + glob.glob(P('data/open/basic/*.json')):
        if os.path.relpath(f, ROOT).replace(os.sep, '/') not in {p['file'] for p in packs}:
            os.remove(f)
    dump(P('data/manifest.json'), {'format': 1, 'built': datetime.date.today().isoformat(), 'packs': packs})
    print(f'index: {len(cefrj)} CEFR-J rows + {len(octa)} Octanove rows; entries: {len(entries)} in {len(packs)} pack(s)')
    for p in packs:
        print(f"  {p['id']}: {p['count']} entries, {p['bytes']:,} bytes")


if __name__ == '__main__':
    main()
