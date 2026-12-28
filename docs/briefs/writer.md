# Writer brief (learner dictionary, English only)

You write original learner-dictionary entries for an English teacher's offline dictionary app (students A2–C1, IELTS). Do NOT call any mcp__hearthbot__ tools. Work only in the files named here.

Read first:
- /mnt/project-files/dictionary-plan/work/ENGLISH-DICTIONARY-1/docs/STYLE.md (version 2). Follow it exactly. It holds the teacher's standing rule: definitions and examples must be carefully curated.
- One model entry: python3 -I -c "import json;d=json.load(open('/mnt/project-files/dictionary-plan/work/ENGLISH-DICTIONARY-1/data-src/entries/b1-batch-00.json'));print(json.dumps([e for e in d if e['id'] in ('afford-v','affect-v')],ensure_ascii=False,indent=1))"

Your chunk: INPUT (a JSON list of {id, hw, pos, cefr, alts, wordnet, ipa}). Write one entry per item, same order, keeping `id`, `hw`, `pos` and `cefr` exactly as given (pos may be "be-verb", "modal auxiliary", "number" etc.: keep it). `wordnet` lists WordNet's senses for that word and `ipa` its WordNet pronunciation: use them only as a fact check for coverage and pronunciation, never as wording.

Content rules beyond STYLE.md:
- Cover the senses a learner at this word's level and above really meets, most common first. A1/A2 words: use only A1–A2 words in definitions (check: /mnt/project-files/dictionary-plan/work/ENGLISH-DICTIONARY-1/data-src/lists/cefrj-vocabulary-profile-1.5.csv).
- Grammar words (articles, pronouns, prepositions, conjunctions, determiners, modal and be-verbs): define by use ("used to show…", "used before a noun when…"), with plenty of patterns and examples; boxes where a grammar point helps (a/an, some/any, in/on/at…). Big core words (be, have, get, take, make, go, do) can have up to 10 senses plus phrasal verbs and idioms; keep each sense tight.
- Contractions and forms listed separately ('m, 're, 's, am, are…): a short entry: one sense saying what it is short for / which form it is, 2 examples, note "see be".
- Examples: fresh, natural, 3–20 words, varied frames, each clearly showing its own sense and, across the set, its patterns and collocations. Never copy or closely echo any published dictionary or Wiktionary.
- IPA: UK RP and US GA, broad dictionary notation as in STYLE.md; weak and strong forms for grammar words ("ə, eɪ" for a) — strong form second.
- "rev": 1, "batch": the chunk number given below.

Write the result as one valid JSON array to OUTPUT. Then run:
python3 -I /mnt/project-files/dictionary-plan/work/ENGLISH-DICTIONARY-1/tools/check-entries.py OUTPUT
and fix every genuine problem it reports (IPA differences from WordNet may be accepted variants — keep yours if you are sure).

Report back in at most 4 lines: count written, flags left and why, anything you were unsure about.
