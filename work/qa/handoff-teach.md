# teach handoff — 5 Dec, pass 1 (#233, the pronoun half: the reader is "you")

## What this pass was

Queue head: **#233**, the 177 Class 1-3 strings that still carried he/she/they/them/their for the child.
The previous pass closed the plain "A child has chilla" family and held these; this pass resolves the
referent instead of guessing.

## What changed

- **`tools/person-voice.py --reader` now rewrites the pronoun family.** `personal_rewrite()` decides per
  string: a named character (Meenakshi, Lina, Pihu, Munna, Riya, Sarah, Ritu…), a poem/song line, a card
  with a cast, a quoted line and a definition are held and counted; otherwise the child is the reader and
  `she/he` → `you`, `his/her/their` + a body-word → `your`, `what they …` → `what you …`, `should they` /
  `can they` (except *differ*) → `you`, `when they enter` → `when you enter`.
- **The referent is checked, not assumed.** `reader_is_nearest()` looks back from the pronoun: the
  nearest referent must be the child or "you", not a name — this is what keeps "Munna used **his** thumb"
  and "Meenakshi … **her** home state" third person while "A child can choose **their** own pattern" moves.
- **A converted card finishes the job.** If a card's prompt is second person, its `explanation`, `hint`,
  `steps` and `gen` strings cannot still say "she" about the same reader (the generated subtraction cards
  read "You have 13 toy blocks … what **she** has now"). `force_pronouns()` closes that, only when the
  card has no proper name anywhere.
- **Guards tightened after reading their false positives** (each now has a comment saying what it
  wrongly held): `REPORTED` no longer treats "tells the child to sit" as a line of the book; `is_a_child`
  no longer reads "was the child born?" or "the same as the child" as a definition; `is_reader_string`
  now honours the cast guard too; held strings are held on every path, not only the pronoun path.
- **`work/qa/person-voice-overrides.json`** carries 21 `reader_hold` strings, each held for a named
  reason (a poem's child, a story child, a definition, a hypothetical child stating a wrong belief),
  and a dead-hold/dead-post check so an override that stops matching fails the run instead of pretending.

## Numbers (seven books: english-g1/2/3, mathematics-g1/2/3, the-world-around-us-g3)

- Child-referencing strings in the packs **467 → 336**; strings with a child **and** a he/she/they
  pronoun **192 → 88**.
- **131 strings converted** (119 carrying a child reference, 12 pronoun lines in the two generated
  subtraction cards). Exact counts per book: english-g1 20→13, english-g2 136→106, english-g3 75→56,
  mathematics-g1 103→78, mathematics-g2 66→39, mathematics-g3 52→38, the-world-around-us-g3 15→6.
- All seven packs rebuilt from source, `validate-pack` **All good**; chapters / lessons / activities
  unchanged; the two `dropping invalid` lines (`english-g1-ch5-l1-a9`, `mathematics-g3-ch9-l4-a6`) are
  **pre-existing** (both ids absent from the published pack too).
- `why` dicts identical per book (582 / 1,209 / 1,254 / 1,220 / 1,048 / 1,241 / 1,098), **0 orphan keys**.
- `lesson-audit` **1,429** (1,139 same-shape / 617 no-interaction / **191** feedback-thin / 122 long-prompt;
  the pass brief's gate was 1,437 and the last published build read 1,432 with 194 thin). Nothing rose.
- `precheck-audit --packs` **0**; `person-voice.py --check` **0 mixed or ungrammatical**;
  `person-voice.py --reader --dry` now reads **0 strings rewritten** (idempotent, exit 0).

## What was read (390×844, played, not inferred)

- `english-g1-ch4-l2`, `WRONG="shakes its fists"`: the card asks **"You shake your fists. A monkey shakes
  its fists after. Why does the monkey do this?"**; a wrong pick opens `Not quite. Have another go!` and
  the line **"Wrong: shaking fists may look angry, but here it is copying."** (sheet opened, nothing
  clipped); 25 steps, 9/10, celebrated.
- `mathematics-g3-ch13-l4`: 43 steps, 14/15, celebrated; `c2` prints **"Your birth certificate is made in
  2021, when you are 7 years old. In which year were you born?"** and `c9` **"Your birth certificate is
  made in 2021, when you are 7. You entered Class 1 in 2017…"**.
- `mathematics-g1-ch6-l4`: plays cleanly; `c4` prints **"You have 13 toy blocks. You give 5 blocks to a
  friend. How many toy blocks do you have now?"** (template and rendered step agree).

## What is left, honestly

The other three families of #233 are **measured, not guessed** (rebuilt packs, classification by the
tool's own guards): **246 strings sit in cards with a cast** ("children", "the child who…", "Find the
child"), **10 are strings with a cast** ("another child", "the child with the longest name"), **2 are
relative clauses**, **23 hold a pronoun on purpose** (poem/song children, definitions, misconception
foils), **37 are quotes or definitions**, and **18 are picture captions/glossary definitions** ("A child
sorts colourful wooden blocks") that address the image, not the reader. That is the new item **#240**.
Also: **#224** (8 MCQ of 11), **#223** (51 misplaced `why` keys in social-science-g10), **#142** at
social-science-g8, **#206** (124 hindi-g2 fix files) still unapplied.

## How to check this pass

```bash
python3 tools/person-voice.py --reader --dry     # 0 rewritten, 0 dead holds, exit 0
python3 tools/person-voice.py --check            # 0 mixed or ungrammatical
node tools/lesson-audit.mjs --json /tmp/la.json  # 1,429
VW=390 VH=844 SHOTS=/tmp/look WRONG="shakes its fists" \
  node tools/play-lesson.mjs 'http://127.0.0.1:8129/#/lesson/english-g1/english-g1-ch4-l2'
```

Tool commit **`17aa3d8a`** on `shift/teach`; the `work/<book>` sources, the overrides, the register and this
handoff go to the private work repo with `bash tools/backup-work.sh`. Nothing pushed, nothing published.
The rebuilt `public/content/packs/*` are left dirty on purpose — build artefacts the publish regenerates.

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
- The 8127 dev server belongs to the **design lane**; this lane played on **8129**.
