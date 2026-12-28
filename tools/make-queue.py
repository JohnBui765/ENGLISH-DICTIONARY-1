"""Splits the words still without a learner entry into writing chunks.

  python3 -I tools/make-queue.py A1 [--size 60] [--grammar-size 30]

Writes data-src/queue/<level>-NN.json: [{id, hw, pos, cefr, alts, wordnet: [definitions], ipa}]
Order inside a level: grammar words (no noun/verb/adjective/adverb), then verbs,
nouns, adjectives, adverbs; alphabetical inside each group. The WordNet senses
and IPA are a fact sheet for the writer (sense coverage, pronunciation check),
never text to copy.
"""
import json, os, re, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODE = {'verb': 'v', 'noun': 'n', 'adjective': 'adj', 'adverb': 'adv', 'preposition': 'prep',
        'conjunction': 'conj', 'pronoun': 'pron', 'determiner': 'det'}
ORDER = {'verb': 1, 'noun': 2, 'adjective': 3, 'adverb': 4}


def eid(hw, pos):
    return re.sub(r'\s+', '-', hw.lower()) + '-' + CODE.get(pos, re.sub(r'[^\w]+', '', pos))


def main():
    level = sys.argv[1].upper()
    size = int(sys.argv[sys.argv.index('--size') + 1]) if '--size' in sys.argv else 60
    gsize = int(sys.argv[sys.argv.index('--grammar-size') + 1]) if '--grammar-size' in sys.argv else 30
    done = {e['id'] for f in glob.glob(os.path.join(ROOT, 'data-src/entries/*.json')) for e in json.load(open(f, encoding='utf-8'))}
    basic = {r['id']: r for f in glob.glob(os.path.join(ROOT, 'data-src/basic/*.json')) for r in json.load(open(f, encoding='utf-8'))}
    rows = json.load(open(os.path.join(ROOT, 'data/index.json'), encoding='utf-8'))['rows']
    rows += json.load(open(os.path.join(ROOT, 'data/open/levels-c1c2.json'), encoding='utf-8'))['rows']
    todo, seen = [], set()
    for hw, pos, lv, *alts in rows:
        i = eid(hw, pos)
        if lv != level or i in done or i in seen:
            continue
        seen.add(i)
        b = basic.get(i, {})
        todo.append({'id': i, 'hw': hw, 'pos': pos, 'cefr': lv, 'alts': alts[0] if alts else [],
                     'wordnet': [s['en'] for s in b.get('senses', [])], 'ipa': b.get('ipa', {})})
    todo.sort(key=lambda r: (ORDER.get(r['pos'], 0), r['hw'].lower(), r['pos']))
    out_dir = os.path.join(ROOT, 'data-src/queue')
    os.makedirs(out_dir, exist_ok=True)
    for f in glob.glob(os.path.join(out_dir, f'{level.lower()}-*.json')):
        os.remove(f)
    grammar = [r for r in todo if r['pos'] not in ORDER]
    rest = [r for r in todo if r['pos'] in ORDER]
    chunks = [grammar[i:i + gsize] for i in range(0, len(grammar), gsize)] + [rest[i:i + size] for i in range(0, len(rest), size)]
    for n, c in enumerate(chunks, 1):
        json.dump(c, open(os.path.join(out_dir, f'{level.lower()}-{n:02}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(f'{level}: {len(todo)} words in {len(chunks)} chunks ({len(grammar)} grammar words)')


if __name__ == '__main__':
    main()
