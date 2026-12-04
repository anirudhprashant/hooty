# teach handoff — 4 Dec, pass 2 (#192: 990 Class 1-3 strings now speak to the child)

## What this pass was

Queue head: **#192** — 1,338 Class 1-3 strings still written about "a child" in the third person.
The mixed-voice half (#183) was closed on 2 Dec; this is the narration that stayed third person on a
card the child is playing. `tools/person-voice.py` already converted subject, possessive and
complement; the missing piece was a reader mode and a card-level guard.

## What changed

- **`tools/person-voice.py --reader`** (new mode, 147 lines): converts a reader-facing string from
  "A child has chilla" to "You have chilla", conjugating the verb that moves (subject, complement,
  possessive, then coordinated verbs after and/or/then/but/so and a comma, excluding reporting verbs
  that keep their -s), then re-conjugates. It works **card by card**: a card whose text carries a
  cast ("children", "the child who…", "each child", "Find the child") is left alone, because there
  the child is a character, not the reader.
- **Guards that keep it grammatical**: strings with a relative clause ("A child who feels hot…") and
  strings carrying he/she/they/them/their are **held, not converted** — "her" can be Meenakshi rather
  than the reader, and a blind swap is the #183 failure again. A card's `why` dict is **re-keyed** when
  an option text moves, so a converted option keeps its feedback line.
- **990 strings rewritten** across the seven books.
- All seven packs rebuilt from source (`assemble-pack.py`), every one `validate-pack` **All good**.

## Numbers

- Child-referencing strings in the **packs**: **1,757 → 587** across the 7 books (same JSON walk
  before and after).
- `lesson-audit` on the rebuilt packs: **1,432** (1,139 same-shape / 617 no-interaction /
  **194** feedback-thin / 122 long-prompt). It was 1,437 at the start of the pass — nothing rose.
- `why` dict entries **identical per book** (582 / 1,206 / 1,248 / 1,157 / 1,045 / 1,241 / 1,098),
  so the re-keying kept every feedback line.
- Chapters, lessons and activities identical per book. The two `dropping invalid` lines
  (`english-g1-ch5-l1-a9`, `mathematics-g3-ch9-l4-a6`) are **pre-existing**: both ids are absent from
  the published pack too (checked against `git show main:public/content/packs/…`).
- `person-voice.py --check` (the #183 guard) still reads **0 mixed or ungrammatical**.

## What was read (390×844, played, not inferred)

- `english-g1-ch7-l1`, `WRONG="chilla"`: the card asks **"You have chilla. Where is the chilla?"** with
  A With chutney / B Inside the box / C With aloo sabzi / D With fruits; two wrong picks on purpose
  read *"Chilla is inside the lunch box."*, green 0 / crossed 2 on the first miss; 28 steps, 8/9,
  celebrated. Shot opened: nothing clipped.
- `mathematics-g1-ch2-l4`: the `gen` template now renders **"You have 3 rolling marbles and 2 sliding
  marbles. How many marbles are there altogether?"** — the placeholder survived; 44 steps, 12/13,
  celebrated.

## What is left, honestly

1. **#233 (new)** — 440 child-referencing strings remain, in four named families: **177 carry
   he/she/they/them/their** (referent-aware rewrite, the next job), **137 sit in cards with a cast**
   ("the child who answers it", "Find the child from Rajasthan"), **31 are relative clauses**, **95 are
   quotes, definitions and other children and should stay third person**.
2. **#224** — the lesson mix defaults to 8 MCQ of 11; generator-level.
3. **#223** — 51 `why` lines in social-science-g10 keyed to options the card no longer has.
4. **#142** continues at `social-science-g8`; **#206** (124 hindi-g2 fix files) still unapplied;
   **#201** is the fix lane's tool; **#213** is design's.

## How to check this pass

```bash
python3 tools/person-voice.py --reader --dry --book english-g1   # what the rule does, line by line
python3 tools/person-voice.py --check                            # 0 mixed (the #183 guard)
node tools/lesson-audit.mjs --json /tmp/la.json                   # 1,432
VW=390 VH=844 SHOTS=/tmp/look WRONG="chilla" \
  node tools/play-lesson.mjs 'http://127.0.0.1:8127/#/lesson/english-g1/english-g1-ch7-l1'
```

Tool commit **`f3f33ef7`** on `shift/teach`; the `work/<book>` source edits, the register and this
handoff go to the private work repo with `bash tools/backup-work.sh`. Nothing pushed, nothing
published. The rebuilt `public/content/packs/*` are left dirty in the worktree on purpose — build
artefacts the integrator's publish regenerates.
