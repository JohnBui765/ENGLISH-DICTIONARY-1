# Entry style (rules for writing learner entries)

This file grows with Two's corrections. Every batch is written to it.

## Record format (one JSON object per entry)

The record below is shortened to its first sense; the full afford entry in data-src/entries/b1-batch-00.json has three.

```json
{"id":"afford-v","hw":"afford","pos":"verb","cefr":"B1",
 "ipa":{"uk":"əˈfɔːd","us":"əˈfɔːrd"},
 "forms":["affords","afforded","affording"],
 "note":"usually with can, could or be able to; not used in the -ing form",
 "senses":[
  {"gw":"have enough money","gram":["T","no passive"],
   "en":"to have enough money or time to buy or do something",
   "vi":"có đủ tiền hoặc thời gian để mua hoặc làm việc gì",
   "pat":["can afford something","can afford to do something"],
   "ex":[{"en":"Most students can't afford a flat in the city centre.","vi":"Hầu hết sinh viên không đủ tiền thuê một căn hộ ở trung tâm thành phố."},
         {"en":"I can only afford to take two days off at Tết.","vi":"Tôi chỉ có thể nghỉ hai ngày vào dịp Tết."}],
   "col":["can easily afford","can barely afford","afford the fees","afford the time"]}],
 "phrases":[{"phrase":"can ill afford (to do) something","label":"formal",
   "en":"if you can ill afford something, losing or doing it would hurt you badly",
   "vi":"khó lòng chịu nổi (việc gì)",
   "ex":[{"en":"The team can ill afford another injury.","vi":"Đội bóng khó lòng chịu nổi thêm một ca chấn thương nữa."}]}],
 "family":[{"w":"affordable","pos":"adjective"},{"w":"unaffordable","pos":"adjective"},{"w":"affordability","pos":"noun"}],
 "mistake":{"bad":"I can't afford buying a new phone.","good":"I can't afford to buy a new phone."},
 "batch":0,"rev":1}
```

- `id`: headword in lower case, spaces → `-`, then `-` and the pos code (`v n adj adv prep conj pron det`).
- `pos`: full word: verb, noun, adjective, adverb, preposition, conjunction, pronoun, determiner.
- `ipa`: no slashes. UK = RP, US = General American, both in OALD-style broad notation: UK /əʊ ɒ ɔː ɪə eə ʊə/, US /oʊ ɑː ɔːr ɜːr ər/. Primary stress ˈ, secondary ˌ. No flap marks.
- `forms`: verbs: -s, past, past participle (only if different from past), -ing. Nouns: plural (leave [] if only uncountable). Adjectives: comparative and superlative only when they are normal (bigger, more often "more casual" → leave []). Adverbs: [].
- `note`: one short usage note for the whole entry, or "".
- `gram` labels: nouns `C`, `U`, `C, U`, `usually singular`, `usually plural`; verbs `T`, `I`, `I, T`, `no passive`, `usually passive`, `usually negative`; adjectives `not before noun`, `only before noun`; any word `formal`, `informal`, `BrE`, `AmE`, `disapproving`.
- `pat`: verb and noun patterns written out with "something", "somebody", "to do something", "doing something", "that…".
- `col`: 2–5 strong collocations, short.
- `phrases`: idioms and fixed phrases that belong to this word ([] if none). Phrasal verbs go here too.
- `family`: other forms of the word family (not the headword).
- `mistake`: one real, common error by Vietnamese learners with this word, or null. `why` (optional) = short reason in English.

## Writing rules

1. **Most common learner sense first.** Cover the senses a B1–C1 learner meets; skip obsolete, rare and narrow technical senses. Usually 1–4 senses.
2. **Easy defining words.** Write definitions with A1–B1 words wherever possible. Never use the headword (or its family) to define itself. Start verb definitions with "to", noun definitions with "a/an/the" or a noun phrase, adjective definitions with a phrase that fits after "something is…" or "a person who is…".
3. **`gw`** (guide word): 1–3 words in plain English that tell the senses apart.
4. **Vietnamese on every sense** (`vi`), written at native level: a natural, concise Vietnamese definition, not a word-for-word copy of the English. Examples are translated naturally.
5. **Examples are fresh.** 1–2 per sense, 6–20 words, natural spoken or written English. Never copy or closely echo an example from any published dictionary (Oxford, Longman, Cambridge, Macmillan, Collins, Merriam-Webster) or Wiktionary. Mix settings: daily life, study, work, IELTS topics (environment, education, technology, health), and now and then Vietnam (Hồ Chí Minh City, Tết, motorbikes, street food). Every example contains a form of the headword (for a phrase, the phrase).
6. **British spelling** in definitions and examples (centre, organise, colour).
7. **No offensive or sensitive content**; no real living people.
