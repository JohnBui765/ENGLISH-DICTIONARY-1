# English Dictionary (ENGLISH-DICTIONARY-1) — notes for whoever works on this

Learner's dictionary PWA for Two's students (A2–C1, IELTS). English only: no Vietnamese anywhere
(Two's decision, 28 Dec 2026). iPhone first; plain ES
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
data/packs/<level>.json    learner entries (NOT precached; the app stores them in IndexedDB)
data/open/basic/<lv>.json  basic entries from Open English WordNet, CC BY 4.0, ids "basic:<id>" (NOT precached)
data-src/lists/            the two source CSVs
data-src/entries/*.json    written entries, one file per batch (b1-batch-00.json = style sample)
data-src/reports/          check results per batch
data-src/basic/            basic entries built by tools/build-basic.py from Open English WordNet
docs/STYLE.md              entry format and writing rules; add Two's corrections here
tools/build-data.py        data-src -> data/ (learner packs, basic packs, manifest)
tools/build-basic.py       Open English WordNet yaml -> data-src/basic/ (needs PyYAML)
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

## Batch order (see dictionary-plan/oald10-comparison.md in the project files)
A1 first (grammar words with no basic entry first), then A2, B1, B2, C1, C2; ~200 entries a batch.

## Licences
Entries are written fresh: no wording from Oxford, Longman, Cambridge, Macmillan, Collins,
Merriam-Webster or Wiktionary. Facts (IPA, forms) may be checked against Wiktionary. Anything taken
from an open source goes in data/open/ with its own licence and credit (data/open/LICENSE.txt).
