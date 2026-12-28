"""Automatic checks on written entries.

  python3 -I tools/check-entries.py data-src/entries/b1-batch-00.json [--out report.json]

Prints a summary and writes a report: per entry a list of flags. The PDF review
sheet puts the most-flagged entries first. These checks catch form and format
errors; they cannot judge whether a meaning or an example is right.
IPA is compared with Open English WordNet where it has a pronunciation
(data-src/basic/, built by tools/build-basic.py). Not checked yet (needs the
Wiktionary data, which this environment cannot reach): forms against
Wiktionary, sense coverage, overlap with Wiktionary examples.
"""
import csv, glob, json, os, re, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POS_CODE = {'verb': 'v', 'noun': 'n', 'adjective': 'adj', 'adverb': 'adv', 'preposition': 'prep',
            'conjunction': 'conj', 'pronoun': 'pron', 'determiner': 'det'}
GRAM = {'C', 'U', 'C, U', 'usually singular', 'usually plural', 'T', 'I', 'I, T', 'no passive', 'usually passive',
        'usually negative', 'not before noun', 'only before noun', 'formal', 'informal', 'BrE', 'AmE', 'disapproving',
        'approving', 'humorous', 'old-fashioned', 'literary', 'spoken', 'written'}
IPA_OK = set("abdefhijklmnoprstuvwzæðŋɑɒɔəɛɜɪʃʊʌʒθˈˌːɡ.()ʔ ɹ,")
FUNCTION = set('''a an the and or but if so as at by for from in into of off on onto out over to up with without about
after before than that this these those it its it's is are was were be been being am do does did done have has had
having not no can could will would shall should may might must you your yours he him his she her hers we us our they them
their there here who whom whose which what when where why how all any each every some such other another own same
very too also only just more most less least much many few one two three first something somebody someone anything
anybody anyone everything everybody nothing nobody etc e.g. eg i.e. ie way else
can't don't doesn't didn't won't isn't aren't wasn't weren't haven't hasn't couldn't wouldn't shouldn't'''.split())
BRITISH = [(r'\b(\w+)iz(e|ed|es|ing|ation)\b', 'American -ize spelling?'), (r'\bcolor', 'color → colour'),
           (r'\bcenter', 'center → centre'), (r'\bprogram\b', 'program → programme (unless computing)'),
           (r'\btraveled|traveling\b', 'American -l- spelling'), (r'\bfavor', 'favor → favour')]
BOX_TYPES = {'grammar', 'synonyms', 'which', 'collocations', 'british-american'}
GRAM |= {'technical', 'not used in the progressive', 'plural', 'comparative only'}
ex_of = lambda x: x if isinstance(x, str) else (x or {}).get('en', '')


def ipa_key(s):
    """Loose key: ignores stress, length, tie bars, optional sounds and notation choices."""
    s = re.sub(r'\([^)]*\)', '', s)
    for a, b in (('ˈ', ''), ('ˌ', ''), ('.', ''), ('ː', ''), ('\u0361', ''), ('\u0329', ''), ('ɹ', 'r'), ('ɡ', 'g'),
                 ('ɛ', 'e'), ('ɚ', 'ər'), ('ɝ', 'ɜr'), ('or', 'ɔr'), ('a', 'æ'), ('ææ', 'æ')):
        s = s.replace(a, b)
    s = re.sub(r'ɪ$', 'i', s).replace('ɪə', 'ɪr').replace('eə', 'er') if 'r' in s else re.sub(r'ɪ$', 'i', s)
    return s.strip()


def wordnet_ipa():
    out = {}
    for path in glob.glob(os.path.join(ROOT, 'data-src/basic/*.json')):
        for r in json.load(open(path, encoding='utf-8')):
            if r.get('ipa'):
                out[r['id']] = r['ipa']
    return out


def basic_words(levels=('A1', 'A2', 'B1')):
    words = set()
    with open(os.path.join(ROOT, 'data-src/lists/cefrj-vocabulary-profile-1.5.csv'), encoding='utf-8') as f:
        for r in csv.DictReader(f):
            if r['CEFR'] in levels:
                for n in r['headword'].split('/'):
                    words.update(n.lower().split())
    return words


IRREGULAR = {'made': 'make', 'said': 'say', 'got': 'get', 'gave': 'give', 'given': 'give', 'took': 'take', 'taken': 'take',
             'went': 'go', 'gone': 'go', 'done': 'do', 'did': 'do', 'known': 'know', 'knew': 'know', 'thought': 'think',
             'brought': 'bring', 'bought': 'buy', 'kept': 'keep', 'left': 'leave', 'felt': 'feel', 'paid': 'pay',
             'sent': 'send', 'spent': 'spend', 'told': 'tell', 'found': 'find', 'held': 'hold', 'built': 'build',
             'chosen': 'choose', 'written': 'write', 'seen': 'see', 'saw': 'see', 'became': 'become', 'began': 'begin',
             'people': 'person', 'children': 'child', 'men': 'man', 'women': 'woman', 'better': 'good', 'worse': 'bad'}


def lemmas(w):
    out = {w, IRREGULAR.get(w, w)}
    for suf, rep in (('ies', 'y'), ('ied', 'y'), ('es', ''), ('s', ''), ('ed', ''), ('ed', 'e'), ('ing', ''), ('ing', 'e'),
                     ('ly', ''), ('ily', 'y'), ('er', ''), ('est', ''), ("'s", '')):
        if w.endswith(suf) and len(w) - len(suf) >= 2:
            out.add(w[:-len(suf)] + rep)
    if re.search(r'(.)\1(ed|ing|er)$', w):
        out.add(re.sub(r'(.)\1(ed|ing|er)$', r'\1', w))
    return out


def has_form(text, forms):
    t = text.lower().replace('’', "'")
    # a contraction such as 'm or 's is joined to the word before it
    return any((f.startswith("'") and f.lower() in t) or re.search(r'(?<![a-z])' + re.escape(f.lower()) + r'(?![a-z])', t) for f in forms)


def check(entries, index_levels):
    basic_b1 = basic_words() | FUNCTION
    basic_a2 = basic_words(('A1', 'A2')) | FUNCTION
    wn = wordnet_ipa()
    report, ex_seen = {}, Counter()
    for e in entries:
        for s in e.get('senses', []):
            for x in s.get('ex', []):
                ex_seen[ex_of(x).strip().lower()] += 1
    for e in entries:
        flags = []
        f = flags.append
        for k in ('id', 'hw', 'pos', 'cefr', 'ipa', 'forms', 'senses'):
            if k not in e:
                f(f'missing field {k}')
        hw, pos = e.get('hw', ''), e.get('pos', '')
        basic = basic_a2 if e.get('cefr') in ('A1', 'A2') else basic_b1
        want_id = re.sub(r'\s+', '-', hw.lower()) + '-' + POS_CODE.get(pos, re.sub(r'[^\w]+', '', pos))
        if e.get('id') != want_id:
            f(f'id should be {want_id}')
        lv = index_levels.get((hw.lower(), pos))
        if lv is None:
            f('word + part of speech not on the CEFR lists')
        elif lv != e.get('cefr'):
            f(f'level {e.get("cefr")} but list says {lv}')
        for acc in ('uk', 'us'):
            ipa = (e.get('ipa') or {}).get(acc, '')
            if not ipa:
                f(f'no {acc.upper()} IPA')
                continue
            bad = {c for c in ipa if c not in IPA_OK}
            if bad:
                f(f'{acc.upper()} IPA has unusual characters: {"".join(sorted(bad))}')
            for form in ipa.split(','):
                vowels = len(re.findall(r'[aeiouæɑɒɔəɛɜɪʊʌ]+', form))
                if vowels > 1 and 'ˈ' not in form:
                    f(f'{acc.upper()} IPA has no stress mark: /{form.strip()}/')
            if '/' in ipa:
                f(f'{acc.upper()} IPA has slashes')
        for acc in ('uk', 'us'):
            theirs = (wn.get(e.get('id')) or {}).get(acc)
            ours = (e.get('ipa') or {}).get(acc, '')
            if theirs and ours and ipa_key(theirs) not in {ipa_key(x) for x in ours.split(',')}:
                f(f'{acc.upper()} IPA differs from Open English WordNet (/{theirs}/)')
        uk = (e.get('ipa') or {}).get('uk', '').split(',')[0]
        if re.search(r'r(?![aeiouæɑɒɔəɛɜɪʊʌj])', uk.replace('ˈ', '').replace('ˌ', '').replace('.', '')):
            f('UK IPA has an r not before a vowel (UK is non-rhotic)')
        forms = [hw] + list(e.get('forms') or [])
        all_forms = set(forms) | {x for w in forms for x in [w + 's', w + 'd', w + 'ed', w + 'ing']}
        if pos in ('verb',) and len(e.get('forms') or []) < 3:
            f('verb with fewer than 3 forms')
        if not e.get('senses'):
            f('no senses')
        family = {hw.lower()} | {x['w'].lower() for x in e.get('family') or []}
        for i, s in enumerate(e.get('senses') or [], 1):
            p = f'sense {i}: '
            for k in ('en', 'ex'):
                if not s.get(k):
                    f(p + f'missing {k}')
            if len(e.get('senses') or []) >= 3 and not s.get('sp'):
                f(p + 'no signpost (needed when there are 3+ senses)')
            if 'vi' in s:
                f(p + 'has Vietnamese (the app is English only)')
            for g in s.get('gram') or []:
                if g not in GRAM:
                    f(p + f'unknown grammar label "{g}"')
            en = s.get('en', '')
            words = re.findall(r"[a-z][a-z'-]*", en.lower())
            selfref = [w for w in words if any(l in family for l in lemmas(w))]
            if selfref and not en.lower().startswith('if '):  # 'if somebody deserves…' definitions name the word on purpose
                f(p + f'definition uses the word itself: {", ".join(sorted(set(selfref)))}')
            hard = sorted({w for w in words if not (lemmas(w) & basic) and w not in family and len(w) > 2})
            if hard:
                f(p + ('defining words above A2: ' if basic is basic_a2 else 'defining words above B1: ') + ', '.join(hard))
            if pos == 'noun' and (s.get('gram') or []) == ['U']:
                for x in s.get('ex') or []:
                    if re.search(r'\b(a|an)\s+(\w+\s+)?' + re.escape(hw.lower()) + r'\b', ex_of(x).lower()):
                        f(p + f'[U] noun with "a/an" in an example: "{ex_of(x)}"')
            if 'T' in (s.get('gram') or []) and pos == 'verb' and not s.get('pat'):
                f(p + '[T] verb sense with no pattern')
            for pat, msg in BRITISH:
                if re.search(pat, en, re.I) and not re.search(r'\b(size|seize|prize)\b', en, re.I):
                    f(p + msg)
            if len(s.get('ex') or []) < 2:
                f(p + 'fewer than 2 examples')
            for x in s.get('ex') or []:
                t = ex_of(x)
                n = len(t.split())
                if not (3 <= n <= 20):
                    f(p + f'example has {n} words: "{t}"')
                if not has_form(t, all_forms):
                    f(p + f'example lacks the headword: "{t}"')
                if ex_seen[t.strip().lower()] > 1:
                    f(p + 'example used twice in the batch')
        for b in e.get('boxes') or []:
            if b.get('type') not in BOX_TYPES:
                f(f'unknown box type "{b.get("type")}"')
            if not (b.get('text') or b.get('items') or b.get('groups')):
                f(f'empty {b.get("type")} box')
        for ph in (e.get('idioms') or []) + (e.get('phrasal') or []):
            name = ph.get('idiom') or ph.get('pv')
            if not ph.get('en') or not ph.get('ex'):
                f(f'"{name}" lacks a definition or an example')
        report[e.get('id', '?')] = flags
    return report


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    if out in args:
        args.remove(out)
    entries = [e for a in args for e in json.load(open(a, encoding='utf-8'))]
    levels = {}
    for name in ('cefrj-vocabulary-profile-1.5.csv', 'octanove-vocabulary-profile-c1c2-1.0.csv'):
        with open(os.path.join(ROOT, 'data-src/lists', name), encoding='utf-8') as fh:
            for r in csv.DictReader(fh):
                for n in r['headword'].split('/'):
                    levels.setdefault((n.strip().lower(), r['pos'].strip()), r['CEFR'].strip())
    report = check(entries, levels)
    total = sum(len(v) for v in report.values())
    flagged = sum(1 for v in report.values() if v)
    print(f'{len(entries)} entries, {flagged} with flags, {total} flags')
    kinds = Counter(re.sub(r'^sense \d+: ', '', x).split(':')[0].split('"')[0].strip() for v in report.values() for x in v)
    for k, n in kinds.most_common():
        print(f'  {n:3}  {k}')
    if out:
        json.dump(report, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
