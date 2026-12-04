# teach handoff — 4 Dec, pass 1 (#211: the 143 graded lesson questions `unfair()` was throwing away)

## What this pass was

Queue head: **#211**, the same disease #200 closed one level up. `unfair()` in
`tools/assemble-pack.py` runs over every activity and silently discards what it rejects, so a
rejected graded question never reaches a child. #200 cleared the chapter challenges (44 questions).
The lesson cards were still losing **143 distinct questions across 32 books**, measured by
`python3 tools/unfair-audit.py` (279 rows, because a book keeps a copy of the card in both
`ship/` and `lessons/`).

## What changed

- **Two of the 143 were not defects, and the rule was.** `mathematics-g4 ch4-l3-c1`/`c5` are
  `computed` cards: the engine prints the generated number in the stem and the child copies it, so
  the answer is in the prompt *by design*. `unfair()` already exempted `computed` from the
  "no blank" rule and did not exempt it from the leak rule. Now it does, with the reason in a
  comment beside the rule. Nothing else in the catalogue uses that tag (checked across all 143).
- **141 questions repaired**, from one patch file `work/qa/unfair-fixes-lessons.json`, applied by
  `tools/unfair-audit.py --apply`:
  - **95 "answer is the longest by far"** — 91 cards had a distractor lengthened into the wrong
    belief the page or the card's own explanation already names (`Mandela wrote a book about his
    prison years`, `They have all broken down and been replaced`, `पैसा, भोजन और लम्बी यात्रा`),
    and 4 had an over-long answer trimmed to the phrase the question actually asks for
    (`A group that makes rules and enforces them`, `A map has no room to draw every building and
    river`). No fact changed, no answer index moved.
  - **22 "no blank"** — a fillblank whose prompt had no `______`, usually a whole question where a
    sentence was needed (`Raja has 113 marbles and loses 25. He is left with ______ marbles.`).
  - **19 "prompt contains the answer"** — 17 rewritten so the blanked word is not in the stem
    (`The unit of magnetic field strength is the ______, named in honour of the scientist who
    discovered that a current makes a magnetic field`), and 4 where the answer itself moved to the
    honest second half of the pair (`South`, `minority`, `पूरा`, not `पूर्ण`).
  - **7 "no single true order"** — a dragorder prompt that said "logical / broad / most specific"
    rewritten to the concrete order the card's items actually have; the items are untouched.
  - One card (`hindi-g6 ch12-l6-a8`) was carrying English inside Hindi (`जिसे अ unclean माना जाता
    है`) and an unrelated explanation; prompt, answer and explanation rewritten from the page
    (`अपवित्रता का`, `लोग ऐसी चीज़ों का व्यापार नहीं करते जिन्हें अपवित्र माना जाता है।`).
- **The applier grew two guards it needed** (both in `tools/unfair-audit.py`):
  - `why` is keyed by option text, so replacing a distractor orphans its feedback line. The fix now
    re-keys `why` by position, so a lengthened distractor keeps the line it had. Measured: 50,401
    `why` keys before the rebuild, **50,420** after (the restored cards bring their own), 0 lost.
  - An id can exist in two copies of different **type** (one `truefalse`, one `mcq` in
    `hindi-g6 ch12`), and in `sst6 ch01` the `lessons/` copy is the flagged one while the `ship/`
    copy already carries a balanced rewrite. A fix can now name `type` and/or `file`, so repairing
    one copy cannot overwrite the other.

## Numbers

- `python3 tools/unfair-audit.py` → **0 graded questions dropped across 0 books** (was 279 rows /
  143 distinct / 32 books). `--apply` printed `applied 141 fixes, 0 problems`.
- **32 packs rebuilt.** Lessons **2,775 → 2,775**, unchanged in every one; **activities +113**,
  graded questions **+113** (the restored cards). Every rebuilt pack `node tools/validate-pack.mjs` →
  **All good** / OK. The assembler's four `dropping invalid` lines are all pre-existing: each of
  those ids is absent from the published pack too (`mathematics-g3-ch9-l4-a6`, `g5-ch15-l2-a7`,
  `g6-ch5-l4-a6`, `g7-ch11-l3-a6`) — not caused by this pass, not touched.
- `node tools/lesson-audit.mjs` on the **published** packs: **1,427** (1,131 / 616 / 197 / 122).
  After: **1,435** (1,139 / 617 / 197 / 122). The rise is the restored questions themselves: 13
  lessons went over the same-shape line (7 of 10 → 8 of 11 mcq) and 5 came off it. Filed as
  **#224** (the generator's default mix is 8 mcq of 11); `feedback-thin` did not move.
- `python3 tools/hindi-scan.py` → **0 lessons**, 9 provenance quotes (page references, never shown
  to a child), `--self-test` **10/10**.
- Orphan `why` keys: **51 before, 51 after**, all pre-existing in `social-science-g10` (18 cards) —
  filed as **#223**, not touched.

## What was read (390×844, played, not inferred)

- `english-g10-ch5-l1` with `WRONG="old furnaces"`: the restored question offers four options of
  comparable length, and after the wrong pick and the reveal the sheet reads *"Old, time-tested
  furnaces still exist, and their fire has not gone out."* 29 steps, 12/12, celebrated; the
  lengthened option wraps to two lines inside the card, nothing clipped.
- `hindi-g10-ch6-l1` with `WRONG="जन्म"`: the restored card asks `मंगलेश डबराल का जन्म कहाँ हुआ
  था?` and a wrong pick answers *"उनका जन्म उत्तराखंड के कौफल्पानी गाँव में हुआ था। देहरादून में
  उनकी पढ़ाई हुई थी।"* 35 steps, celebrated.

## What is left, honestly

1. **#192** — 1,338 Class 1-3 third-person strings (269 are app commentary) is still the biggest
   teach job; `tools/person-voice.py` already converts them once the case/rule exemptions widen.
2. **#224 (new)** — the lesson question mix defaults to 8 mcq of 11. 13 lessons now read as
   same-shape because the restored mcq tipped them; the fix is generator-level (more match/order/
   cloze per lesson), not per lesson.
3. **#223 (new)** — 51 `why` lines in `social-science-g10` are keyed to option texts the card no
   longer has, so that feedback never shows. Pre-existing; 18 cards listed in the register.
4. **#142** continues at `social-science-g8`; **#206** (124 explanation-only `hindi-g2` fixes) still
   waiting to be applied; **#201** (hindi-scan word-internal matra reorder) is the fix lane's tool;
   **#213** (chapter-challenge overflow at 390) is the design lane's.

## How to check this pass

```bash
python3 tools/unfair-audit.py                        # 0 rows, 0 books
python3 tools/unfair-audit.py --json /tmp/u.json    # the same, saved
python3 tools/defects.py list | grep -E '#22[34]'
SPARKLE_SUBJECT=english-g10 python3 tools/assemble-pack.py   # no 'dropping invalid'
node tools/validate-pack.mjs public/content/packs/english-g10/pack.json
VW=390 VH=844 SHOTS=/tmp/x WRONG="old furnaces" \
  node tools/play-lesson.mjs 'http://127.0.0.1:8131/#/lesson/english-g10/english-g10-ch5-l1'
```

Tool commit on `shift/teach`; the `work/<book>` source edits, the fix file, the register and this
handoff go to the private work repo with `bash tools/backup-work.sh`. Nothing pushed, nothing
published. The rebuilt `public/content/packs/*` and `public/content/index.json` are left dirty in
the worktree on purpose — build artefacts the integrator's publish regenerates.
