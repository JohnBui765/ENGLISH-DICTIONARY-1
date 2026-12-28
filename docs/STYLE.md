# Entry style, version 2 (English only)

Goal: a learner's dictionary with the depth of a major advanced learner's dictionary, written
entirely fresh. Never copy, paraphrase closely, or reconstruct wording, examples, notes or lists from
Oxford (OALD), Longman, Cambridge, Collins, Macmillan, Merriam-Webster or Wiktionary. Match the
*kind* of information, never the text. This file grows with Two's corrections.

## Record format (one JSON object per entry)

```json
{"id":"afford-v","hw":"afford","pos":"verb","cefr":"B1",
 "ipa":{"uk":"əˈfɔːd","us":"əˈfɔːrd"},
 "forms":["affords","afforded","affording"],
 "note":"usually with can, could or be able to; not used in the progressive",
 "senses":[
  {"sp":"have money/time","gram":["T","no passive"],
   "en":"to have enough money or time to buy, pay for or do something",
   "pat":["can afford something","can afford to do something","can afford something for somebody"],
   "ex":["Most students can't afford a flat in the city centre.",
         "I can only afford to take two days off this month.",
         "We could easily afford the fees if we both worked."],
   "col":["can easily afford","can barely afford","afford the rent"],
   "syn":["have the money for","manage"]}],
 "phrasal":[],
 "idioms":[{"idiom":"can ill afford (to do) something","label":"formal",
   "en":"if you can ill afford something, losing it or doing it would cause you real problems",
   "ex":["The team can ill afford another injury this season."]}],
 "family":[{"w":"affordable","pos":"adjective"},{"w":"affordability","pos":"noun"},{"w":"unaffordable","pos":"adjective"}],
 "boxes":[
  {"type":"grammar","title":"afford + to do",
   "text":"Use afford to do something, not afford doing something.",
   "right":["We can't afford to wait."],"wrong":["We can't afford waiting."]},
  {"type":"synonyms","title":"afford, manage, run to",
   "items":[{"w":"afford","text":"the general word for having enough money or time"},
            {"w":"manage","text":"to succeed in paying or doing something, often with difficulty"},
            {"w":"run to","text":"(BrE, informal) used about a price or a sum someone can pay"}]}],
 "mistake":{"bad":"I can't afford buying a new phone.","good":"I can't afford to buy a new phone."},
 "batch":0,"rev":2}
```

### Fields

- `id`: headword in lower case, spaces → `-`, then `-` and the pos code (`v n adj adv prep conj pron det`).
- `pos`: verb, noun, adjective, adverb, preposition, conjunction, pronoun, determiner.
- `ipa`: no slashes. UK = RP, US = General American, broad notation: UK /əʊ ɒ ɔː ɪə eə ʊə/, US /oʊ ɑː ɔːr ɜːr ər/. ˈ primary, ˌ secondary stress. If two pronunciations are both common, give both in one string separated by ", " (e.g. "əbˈzɔːb, əbˈsɔːb").
- `forms`: verbs: -s, past, past participle (only if different), -ing. Nouns: plural ([] if only uncountable). Adjectives: comparative and superlative only when normal. Adverbs: [].
- `note`: one short usage note for the whole entry, or "".
- **senses** (most common for learners first; usually 1–6; skip obsolete and very narrow senses):
  - `sp` (signpost): 1–3 words that tell the senses apart at a glance. Required when there are 3+ senses; otherwise "".
  - `gram`: grammar and register labels. Nouns `C`, `U`, `C, U`, `usually singular`, `usually plural`, `plural`; verbs `T`, `I`, `I, T`, `no passive`, `usually passive`, `usually negative`, `not used in the progressive`; adjectives `not before noun`, `only before noun`, `comparative only`; register `formal`, `informal`, `BrE`, `AmE`, `disapproving`, `approving`, `humorous`, `literary`, `old-fashioned`, `technical`, `spoken`.
  - `en`: the definition, in easy words (see rules).
  - `pat`: patterns written out with something / somebody / to do something / doing something / that… / wh-…
  - `ex`: 2–4 examples (strings), the first one the most typical. Bold is not marked.
  - `col`: 2–6 strong collocations for this sense.
  - `syn`, `opp`: optional short lists of near synonyms / opposites for this sense.
- `phrasal`: phrasal verbs that belong to the headword: `{"pv":"charge up","gram":["T"],"en":…,"pat":["charge something up"],"ex":[…]}`. [] if none.
- `idioms`: fixed phrases and idioms: `{"idiom":…,"label":"","en":…,"ex":[…]}`. [] if none.
- `family`: other members of the word family (not the headword).
- `boxes`: 0–2 note boxes, only where they truly help a learner:
  - `grammar`: a grammar point (title, text, optional `right` and `wrong` example lists).
  - `synonyms`: 3–5 words of similar meaning, each with one line on how it differs (title lists the words).
  - `which`: "which word?" for a confusable pair (affect/effect, rely/depend) — title + text.
  - `collocations`: grouped collocations for a big topic word: `{"type":"collocations","title":…,"groups":[{"label":"adjective + climate","items":[…]},…]}`.
  - `british-american`: a BrE/AmE difference — title + text.
- `mistake`: one real, common learner error with this word, or null.
- `batch`, `rev`.

## Two's standing rule (28 Dec 2026)

"I just want you to fully focus on the content, not the audio, we can use the audio of the device. Just make sure the definitions and the examples are carefully curated."
Sound stays the device's voices; no recordings are planned. Every definition and example is curated, as below.

## Writing rules

1. **Easy defining words.** Define with A1–B1 words wherever possible (the check script flags words above B1). Never use the headword or its family to define itself, except in "if somebody…" definitions.
2. **Verb definitions** start "to …"; noun definitions with "a/an/the …" or a noun phrase; adjective definitions fit after "something is / a person is"; adverb definitions as phrases ("in a … way").
3. **Examples are fresh and natural**, 3–20 words, everyday British English. Vary the settings: home, study, work, travel, news, the environment, health, technology, and now and then Vietnam. Each contains a form of the headword (or the phrase).
4. **British spelling** (centre, organise, colour, travelled).
5. **Sense order** by how often learners meet the sense, not by history.
6. **Place names** in plain English spelling: Hanoi, Ho Chi Minh City, Da Nang, Tet (no Vietnamese accents).
6b. **No offensive or sensitive content**; no real living people; no brand names.
7. **Every example earns its place:** it shows the sense it sits under (not another sense), uses at least one listed pattern or collocation of that sense across the set, and gives enough context to guess the meaning. No filler ("This is a good example of…"), no two examples with the same frame.
8. **Labels match examples:** a [U] noun never appears with "a"; a [T] verb has an object; "usually passive" senses mostly show the passive.
9. **Two passes:** each batch is drafted, then read again by a separate editor pass against rules 1–8 before the checks and Two's review.
