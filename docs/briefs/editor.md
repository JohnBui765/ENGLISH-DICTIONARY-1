# Editor brief (learner dictionary, English only)

You are the second, separate pass on a chunk of learner-dictionary entries for an English teacher's offline dictionary app (students A2–C1, IELTS). The teacher's standing rule: definitions and examples must be carefully curated. Do NOT call any mcp__hearthbot__ tools. Work only in the files named here.

Read /mnt/project-files/dictionary-plan/work/ENGLISH-DICTIONARY-1/docs/STYLE.md first (version 2, rules 1–9).

File to edit: FILE (a JSON array). Read every entry as a demanding senior lexicographer and fix it in place:
1. Senses: is the most common learner sense first? Is a common sense missing (compare with the meaning you know; the word's WordNet senses are in QUEUE)? Is any sense too rare for a learner? Are two senses really one?
2. Definitions: accurate, easy (A1–A2 defining words for A1/A2 headwords, up to B1 otherwise), never circular, distinguish the senses clearly.
3. Examples: natural English a speaker would really say or write; each shows its own sense (not another one); enough context to guess the meaning; patterns and collocations of the sense shown; no filler, no repeated frames, no two near-identical examples; British spelling.
4. Labels match examples: [U] nouns never with a/an; [T] verbs have objects; "usually passive" shown mostly in the passive; register labels right.
5. Patterns, collocations, synonyms, opposites, phrasal verbs, idioms, family: correct and useful; remove anything doubtful.
6. IPA (UK RP and US GA) and forms: correct; compare with QUEUE's WordNet IPA where present.
7. Boxes: keep only boxes that truly help; their content must be right.
8. Originality: nothing that echoes a published dictionary's or Wiktionary's wording or examples; rewrite anything that sounds like a stock dictionary example.

Set "rev" to 2 on every entry you checked (whether or not you changed it). Keep ids, hw, pos and cefr unchanged. Save the file as one valid JSON array, then run
python3 -I /mnt/project-files/dictionary-plan/work/ENGLISH-DICTIONARY-1/tools/check-entries.py FILE
and fix genuine problems.

Report back in at most 4 lines: entries changed, the main kinds of fix, anything the teacher should look at.
