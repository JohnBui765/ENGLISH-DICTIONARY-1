# English Dictionary (ENGLISH-DICTIONARY-1) — notes for whoever works on this

Learner's dictionary PWA for Two's Vietnamese students (A2–C1, IELTS). iPhone first; plain ES
modules, no build step, no runtime dependencies. Served by GitHub Pages at
https://johnbui765.github.io/ENGLISH-DICTIONARY-1/ — an origin shared with Two's other apps.

## Rules that must not break
- manifest `id` is "/ENGLISH-DICTIONARY-1/" (never "./" or "/").
- Cache names start with `english-dictionary-1-`; sw.js deletes only caches with that prefix.
- IndexedDB database is `english-dictionary-1`. Structure changes: add a step at the END of
  `UPGRADES` in js/data/db.js; never edit an old step.
- After changing any app file: `node tools/update-sw.mjs` (rewrites VERSION + PRECACHE).
- No innerHTML with data: build DOM with `h()` (js/ui/dom.js).
- Never commit or push without Two's fresh yes. Deliver a zip + assessment.

## Layout
```
index.html, manifest.webmanifest, sw.js   shell, install data, offline worker
css/app.css                                all styles (light + dark)
js/app.js                                  start-up, routes (#/, #/w/<key>/<pos>, #/saved, #/settings), update bar
js/core/   text.js forms.js search.js export.js   pure, unit-tested in Node
js/data/   db.js (IndexedDB), packs.js (downloads), store.js (the app's data API)
js/ui/     dom.js, nav.js, speech.js
js/screens/ search.js entry.js saved.js settings.js
data/index.json            CEFR-J rows [hw, pos, level, alts?] (precached)
data/open/levels-c1c2.json Octanove rows, CC BY-SA 4.0 — keep separate, keep its licence
data/manifest.json         packs: id, file, count, bytes, sha256, version, words [[id, hw, pos]]
data/packs/<level>.json    entries (NOT precached; the app stores them in IndexedDB)
data-src/lists/            the two source CSVs
data-src/entries/*.json    written entries, one file per batch (b1-batch-00.json = style sample)
data-src/reports/          check results per batch
docs/STYLE.md              entry format and writing rules; add Two's corrections here
tools/build-data.py        data-src -> data/
tools/check-entries.py     automatic checks per batch
tools/review-pdf.py        phone-sized PDF review sheet (reportlab + FreeSans)
tools/update-sw.mjs        service-worker version and precache list
tests/unit/*.test.js       npm test
tests/smoke/app.mjs        npm run smoke (jsdom + fake-indexeddb; npm install first)
```

## Adding a batch
1. Write entries to data-src/entries/<level>-batch-NN.json following docs/STYLE.md.
2. `python3 -I tools/check-entries.py data-src/entries/<file> --out data-src/reports/<file>`
3. `python3 -I tools/review-pdf.py data-src/entries/<file> data-src/reports/<file> review.pdf --seed NN`
4. Apply Two's corrections to the batch and to docs/STYLE.md.
5. `npm run data && npm test`

## Licences
Entries are written fresh: no wording from Oxford, Longman, Cambridge, Macmillan, Collins,
Merriam-Webster or Wiktionary. Facts (IPA, forms) may be checked against Wiktionary. Anything taken
from a CC BY-SA source goes in data/open/ with credit.
