"""Makes the phone-sized PDF review sheet for a batch.

  python3 -I tools/review-pdf.py ENTRIES.json REPORT.json OUT.pdf [--all] [--seed N]

Default: 20 entries, the 10 with the most flags and 10 others picked at random
(seed = batch number, so the pick can be repeated). --all puts every entry in,
most-flagged first. Needs reportlab and the GNU FreeSans fonts (for the IPA
symbols); set DICT_FONT_DIR if they live elsewhere.
"""
import json, os, random, sys
from html import escape
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether, PageBreak
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

FD = os.environ.get('DICT_FONT_DIR', '/usr/share/fonts/truetype/freefont')
for name, f in (('D', 'FreeSans.ttf'), ('D-B', 'FreeSansBold.ttf'), ('D-I', 'FreeSansOblique.ttf'), ('D-BI', 'FreeSansBoldOblique.ttf')):
    pdfmetrics.registerFont(TTFont(name, os.path.join(FD, f)))
pdfmetrics.registerFontFamily('D', normal='D', bold='D-B', italic='D-I', boldItalic='D-BI')

ACC, GREY, GREEN, RED = HexColor('#4b49c4'), HexColor('#6b6b73'), HexColor('#1f7a37'), HexColor('#c62828')
st = lambda **k: ParagraphStyle('x', **{'fontName': 'D', 'fontSize': 9.5, 'leading': 13, **k})
S = {'h': st(fontSize=15, leading=19, fontName='D-B'), 'flag': st(textColor=RED, fontSize=8.5, leading=11),
     'p': st(), 'grey': st(textColor=GREY), 'vi': st(textColor=GREY), 'ex': st(leftIndent=8, textColor=HexColor('#333333')),
     'exvi': st(leftIndent=8, textColor=GREEN, fontSize=8.5, leading=11.5), 'cap': st(textColor=GREY, fontSize=8, leading=10, spaceBefore=4),
     'title': st(fontSize=17, leading=22, fontName='D-B'), 'small': st(fontSize=8.5, leading=11.5, textColor=GREY)}
E = lambda s: escape(str(s or ''))


ex_of = lambda x: x if isinstance(x, str) else (x or {}).get('en', '')
BOX = {'grammar': 'Grammar point', 'synonyms': 'Synonyms', 'which': 'Which word?', 'collocations': 'Collocations',
       'british-american': 'British / American'}


def examples(xs, out):
    for x in xs or []:
        out.append(Paragraph('<i>' + E(ex_of(x)) + '</i>', S['ex']))


def entry_flow(n, e, flags):
    out = [Paragraph(f'<font color="#4b49c4">R{n}</font>  <b>{E(e["hw"])}</b> <i><font color="#6b6b73">{E(e["pos"])}</font></i>  '
                     f'<font size="9" color="#4b49c4">{E(e["cefr"])}</font>', S['h'])]
    for fl in flags:
        out.append(Paragraph('Check: ' + E(fl), S['flag']))
    ipa = e.get('ipa') or {}
    out.append(Paragraph(f'UK /{E(ipa.get("uk"))}/    US /{E(ipa.get("us"))}/', S['p']))
    if e.get('forms'):
        out.append(Paragraph('<b>Forms</b> ' + E(' · '.join(e['forms'])), S['grey']))
    if e.get('note'):
        out.append(Paragraph('<i>' + E(e['note']) + '</i>', S['grey']))
    for i, s in enumerate(e.get('senses') or [], 1):
        gram = ' '.join(f'[{E(g)}]' for g in s.get('gram') or [])
        sp = f' <font color="#6b6b73">{E(s["sp"]).upper()}</font>' if s.get('sp') else ''
        out.append(Spacer(1, 3))
        out.append(Paragraph(f'<b><font color="#4b49c4">{i}</font></b>{sp} {gram}', S['p']))
        out.append(Paragraph(E(s.get('en')), S['p']))
        for p in s.get('pat') or []:
            out.append(Paragraph('▸ <b>' + E(p) + '</b>', S['p']))
        examples(s.get('ex'), out)
        for k, label in (('syn', 'Synonyms'), ('opp', 'Opposites'), ('col', 'Collocations')):
            if s.get(k):
                out.append(Paragraph(f'<font color="#6b6b73">{label}:</font> ' + E(' · '.join(s[k])), S['p']))
    for pv in e.get('phrasal') or []:
        out.append(Paragraph('Phrasal verb', S['cap']))
        out.append(Paragraph(f'<b>{E(pv.get("pv"))}</b> {" ".join("[" + E(g) + "]" for g in pv.get("gram") or [])}: {E(pv.get("en"))}', S['p']))
        for p in pv.get('pat') or []:
            out.append(Paragraph('▸ <b>' + E(p) + '</b>', S['p']))
        examples(pv.get('ex'), out)
    for idm in e.get('idioms') or []:
        out.append(Paragraph('Idiom', S['cap']))
        lab = f' <font color="#6b6b73">({E(idm["label"])})</font>' if idm.get('label') else ''
        out.append(Paragraph(f'<b>{E(idm.get("idiom"))}</b>{lab}: {E(idm.get("en"))}', S['p']))
        examples(idm.get('ex'), out)
    for b in e.get('boxes') or []:
        out.append(Paragraph(BOX.get(b.get('type'), 'Note') + (': ' + E(b['title']) if b.get('title') else ''), S['cap']))
        if b.get('text'):
            out.append(Paragraph(E(b['text']), S['p']))
        for it in b.get('items') or []:
            out.append(Paragraph(f'<b>{E(it.get("w"))}</b> {E(it.get("text"))}', S['p']))
        for g in b.get('groups') or []:
            out.append(Paragraph(f'<font color="#6b6b73">{E(g.get("label"))}:</font> ' + E(' · '.join(g.get('items') or [])), S['p']))
        for r in b.get('right') or []:
            out.append(Paragraph('<font color="#1f7a37">Right:</font> ' + E(r), S['p']))
        for r in b.get('wrong') or []:
            out.append(Paragraph('<font color="#c62828">Wrong:</font> ' + E(r), S['p']))
    if e.get('family'):
        out.append(Paragraph('<font color="#6b6b73">Word family:</font> ' + E(', '.join(f'{f["w"]} ({f["pos"]})' for f in e['family'])), S['p']))
    m = e.get('mistake')
    if m:
        why = f' <font color="#6b6b73">({E(m.get("why"))})</font>' if m.get('why') else ''
        out.append(Paragraph(f'<font color="#c62828">Wrong:</font> {E(m.get("bad"))}  <font color="#1f7a37">Right:</font> {E(m.get("good"))}{why}', S['p']))
    out.append(Spacer(1, 4))
    out.append(Paragraph('[ ] OK     [ ] Change: ____________________________', S['small']))
    return out


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    seed = int(sys.argv[sys.argv.index('--seed') + 1]) if '--seed' in sys.argv else 0
    if seed and str(seed) in a:
        a.remove(str(seed))
    entries_path, report_path, out = a[:3]
    entries = json.load(open(entries_path, encoding='utf-8'))
    report = json.load(open(report_path, encoding='utf-8'))
    ranked = sorted(entries, key=lambda e: (-len(report.get(e['id'], [])), e['hw'].lower()))
    if '--all' in sys.argv:
        picked = ranked
    else:
        top = [e for e in ranked if report.get(e['id'])][:10]
        rest = [e for e in entries if e not in top]
        random.Random(seed).shuffle(rest)
        picked = top + sorted(rest[:20 - len(top)], key=lambda e: e['hw'].lower())
    name = os.path.splitext(os.path.basename(entries_path))[0]
    doc = SimpleDocTemplate(out, pagesize=(100 * mm, 178 * mm), leftMargin=7 * mm, rightMargin=7 * mm, topMargin=8 * mm, bottomMargin=8 * mm,
                            title=f'Review sheet {name}', author='English Dictionary')
    flow = [Paragraph(f'Review sheet: {E(name)}', S['title']),
            Paragraph(f'{len(picked)} of {len(entries)} entries. Flagged entries come first; red “Check:” lines are what the automatic checks found.', S['p']),
            Spacer(1, 6),
            Paragraph('How to answer: write back with the R number, the sense and the change, for example '
                      '“R12 sense 2: the second example sounds unnatural”, or “R12 OK”. One message for the whole sheet is fine. '
                      'Each correction becomes a rule for every later batch.', S['p']),
            Spacer(1, 6),
            Paragraph('What to look at: Is the first meaning the one students meet most? Is the definition easy? '
                      'Are the examples natural and right for your students? Are the grammar labels, patterns, synonyms and notes right? '
                      'Is anything missing that a learner would need?', S['grey']),
            PageBreak()]
    for n, e in enumerate(picked, 1):
        flow.append(KeepTogether(entry_flow(n, e, report.get(e['id'], []))))
        flow.append(Spacer(1, 10))
    doc.build(flow)
    print(f'{out}: {len(picked)} entries')


if __name__ == '__main__':
    main()
