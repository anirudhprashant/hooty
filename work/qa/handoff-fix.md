# Fix lane handoff — 2026-12-17 17:45 IST pass

Branch `shift/fix`, merged main at start (`e6a731b8`). No new verify report since 03:00 (all of
that report's items are live: #496–#504 verified at 04:45, #480/#505 at 17:00). Worked the queue
item **#389** — cards that point a child at a table or list the app never draws — to the end.

## #389 — cleared: no card asks a child to read values off an undrawn table; scanner refined

**Before.** `tools/table-ref-scan.py` reported **116 harmful cards in 26 books / 73 lessons**
(17:45 run), but most were not the defect: physical furniture ("on the table", "the table's
corners", "a table has legs"), multiplication tables, values written as words ("eight for
Mathematics, six for Languages"), lists enumerated on the card ("The list includes canals,
lizards…"), and concept mentions that point at nothing. Previous pass left the note:
"Fix lane next: #389's scanner refinement (mathematics-g4 16 and english-g3 13 are false positives:
spelled-out values, furniture 'table')".

**Changed — scanner (`tools/table-ref-scan.py`, fix's tool).**
- counts number words (two…hundred) as values on the card like digits, so "six plates, three
  pieces" and "eight for Mathematics, six for Languages" are `carrying`, not harmful;
- strips physical-table phrases before deciding (on/at/under/onto the table, table's
  corners/length/legs, the table is/fits/can, a table has legs, food/snack/rectangular tables);
  a card left with no table/list mention is `None`, not harmful;
- excludes multiplication tables (`match each table`, `table of four`, `tables of three and four`);
- treats a list/table enumerated on the card ("includes A, B, C and D") as `carrying`;
- requires a content pointer ("what does the table show", "the table shows/records/lists/gives",
  "table row/column/heading", "the listed …", "use the table to check", "recorded for", …)
  before calling a card harmful;
- adds `--self-test` (14 labelled cases: the old mathematics-g2 harmful shapes still read
  harmful; furniture, multiplication tables, spelled-out values and enumerated lists read
  not-harmful): **14/14 pass**.

**Changed — source cards (shared `work/`, 8 cards in 6 books; packs rebuilt).**
- `mathematics-g4-ch14-l2-a7` — prompt carries the table's subject: "The class table lists
  favourite subjects and the number of children who chose each one. What does the table show?"
- `mathematics-g4-ch14-l3-a7` — was "The subjects table has no row for Languages." (unanswerable
  without the book's table); now "A subjects table shows 8 children for Mathematics, 6 for
  Languages and 7 for Arts. Languages has its own row in the table." answer **true**, explanation
  "Languages has a row, and it shows six children."
- `mathematics-g5-ch15-l1-t1` — think problem now carries the fact the steps assert: "The table
  shows that more children watch TV for two hours than for half an hour. Kabir says fewer…".
- `mathematics-g5-ch3-l5-e1` — "A child starts facing North and makes two right-angle clockwise
  turns. Explain how to find the direction the child faces at the end." (was "the table case…");
  answer reworded to the child.
- `mathematics-g6-ch5-l1-d4` — "The factors of 24 are 1, 2, 3, 4, 6, 8, 12 and 24. A perfect number
  has factors whose sum is twice the number. Is 24 perfect?" (was "Using the listed factors of
  24…").
- `mathematics-g8-ch2-l1-e1` — "Explain how repeated folding changes the paper's thickness and
  why this is called multiplicative or exponential growth." (was "produces the listed thicknesses").
- `the-world-around-us-g4-ch8-l3-a8` — "You must use only the natural ingredients you already
  have; you cannot try other natural ingredients." (was "already listed on the table").
- `english-g3-ch11-l4-e1` — prompt now carries the teacher's list (children, flowers, books,
  pencils, fingers, people in a town or city, notebook pages) before asking how the two-column
  table helps sort it.

**After.** `python3 tools/table-ref-scan.py` → **22 cards in 11 books / 20 lessons**; every one
read: each is either a prompt that carries its own data ("a study table has five rows for India",
"The lesson lists drumbeats and rock carvings first, then messengers and pigeons…", "A boy…
makes a list: she cooks well, she looks fine, she reads a lot"), a spatial "bag is in the table",
a generic definition ("a more-than table gives the number of observations…"), or a concept
question whose table's columns/categories the lesson's concept card teaches (mathematics-g4 ch14
l2/l3/l5, mathematics-g5 ch15 a8/d1). None requires values off an undrawn table. One card left
deliberately: `english-g2-ch5-l5-a6` ("check it against the list") — its body was reworded and
reverted because the shorter paragraph made the lesson's checkpoint reveal `a6`'s instruction
sentence instead of `a1`'s content sentence; it is a concept instruction with no answer, kept as a
read lead.

**Proved.**
- `node tools/validate-pack.mjs` on all 6 rebuilt packs: **All good**; activity counts identical
  before/after (english-g3 1189, mathematics-g4 1753, mathematics-g5 1801, mathematics-g6 1336,
  mathematics-g8 1806, the-world-around-us-g4 1001), 0 added, 0 removed; changed cards are exactly
  the 8 above.
- `python3 tools/checkpoint-match.py --check`: 3,103 / no-answer 0 / echo 0 / reveal-ahead 12 /
  restatement 1 — unchanged.
- `node tools/lesson-audit.mjs`: 1,092 flagged — unchanged.
- `play-lesson.mjs` at 390x844 on local build (port 8147), each played to the celebration:
  - `mathematics-g4-ch14-l3` 42 steps, 16/16 — TARGET a7 reads "A subjects table shows 8 children
    for Mathematics, 6 for Languages and 7 for Arts. Languages has its own row in the table."
  - `mathematics-g4-ch14-l2` 43 steps, 13/15 — TARGET a7 reads the new prompt.
  - `mathematics-g5-ch15-l1` 22 steps, 10/10 — TARGET t1 shows the new problem and its 3 steps,
    Next bottom −248 px.
  - `mathematics-g5-ch3-l5` 46 steps, 18/18; `mathematics-g6-ch5-l1` 51 steps, 16/16 (TARGET d4
    reads the factors of 24 prompt); `mathematics-g8-ch2-l1` 50 steps, 17/17;
    `the-world-around-us-g4-ch8-l3` 22 steps (TARGET a8 reads the new prompt);
    `english-g3-ch11-l4` 22 steps, 12/12.
- `work/qa/defects.json` #389 fixed with this evidence.

## Left

- **english-g2-ch5-l5-a6** kept as a read lead (checkpoint reveal tie, see above); not harmful.
- `public/content/index.json` lost the per-book `v` hashes on rebuild (assemble-pack's normal
  output; the publisher writes them back).
- No new verify defects; the next verify pass re-tests #389 and the 8 cards live.

## Publish

Triggered via `hermes cron run 5d42a68983a6`.
