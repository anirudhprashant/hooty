# teach handoff — 17 Dec, pass 19 (#387 fixed: 7 checkpoint ticks that only named a keyword now state the content)

*Earlier passes (#496 pass 18, #468 pass 16, #445 pass 15, #426 pass 14, #423/#424 pass 13, #407 pass 8,
#386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8 ch03,
#326, #313, #269, #275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

Queue head **#387** — five checkpoints (7 tick lines) ticked a sentence whose only content was "this page has
this word": `english-g1-ch4-l3` "The song has the word 'butterflies'.", `english-g1-ch3-l1` "Picture Time has
the words animals, birds and monkey.", `english-g1-ch3-l2` ×3 "The part has the word fish/picture/correct.",
`english-g5-ch1-l4` "The word 'pair' is used in phrases like 'a pair of shoes'.", `english-g5-ch3-l2` "The new
words are overtops, bridges and bow.". A tick line is what the child compares their own answer against ("Did you
say these?"); naming the page's keyword is not a point a good answer makes. The points are the concept card's
own `keyPoints`, so the fix is at source and also improves the Remember step of each concept card.

## What changed (5 files, source `keyPoints` only — no tool change)

- `work/english-g1/ch03/ship/1.json` (ch3-l1-a1): "Picture Time has the words animals, birds and monkey." →
  "In Picture Time, you will see words about animals, birds and a monkey."
- `work/english-g1/ch03/ship/2.json` (ch3-l2-a1): all three "The part has the word fish/picture/correct." →
  "The special words include fish, colour, letters and alphabetical order." /
  "The other special words are picture, draw, teacher, children and correct." / "Look for these words as you read."
- `work/english-g1/ch04/ship/3.json` (ch4-l3-a1): dropped "The song has the word 'butterflies'."; "Words like
  'in the sky' tell where something is." → "Words like 'on the tree', 'on the ground' and 'in the sky' tell
  where something is." (2 ticks now)
- `work/english-g5/ch01/ship/4.json` (ch1-l4-a1): "The word 'pair' is used in phrases like 'a pair of shoes'."
  → "A pair means two things that go together."
- `work/english-g5/ch03/ship/2.json` (ch3-l2-a1): "The new words are overtops, bridges and bow." →
  "A bow here is the lovely arch in the sky."

Every new sentence is the page's own words (body / say lines), nothing invented. The verify lane called this
class "too few to be a generator rewrite, cheap to reword by hand" (7 of 3,097 checkpoints); no tool change.

## Verified

- Rebuilt `english-g1`, `english-g5` in the lane worktree (`SPARKLE_SUBJECT=… python3 tools/assemble-pack.py`):
  activity counts unchanged (787 / 1,024 = main), `validate-pack` **All good** on both; rebuilt packs differ from
  main in exactly these 5 lessons (plus the 2 ch3-exam cards' anchor/focus metadata only).
- After the rebuild, a scan of all 9,477 checkpoint points for the flagged shapes ("has the word", "the new
  words are", "the word X is used in") reads 0 in the five fixed checkpoints (was 7 ticks). The other word-linked
  point candidates (34) were read and left: they state content ("The word 'an' comes before words beginning with
  'e'.") or answer a which-words hook (english-g2-ch2-l2's sight/new-word list).
- `python3 tools/checkpoint-match.py --check`: **3,103 / 2,974 words + 129 section / no-answer 0 / echo 0 /
  echo-prompt 9 / reveal-ahead 12 / restatement 1** — unchanged from main.
- `node tools/lesson-audit.mjs`: lane **1,082** (894 same-shape / 618 no-interaction / 119 long-prompt / 68
  feedback-thin; no-checkpoint 0) = main; `--book english-g1` 11 flagged and `--book english-g5` 15 flagged =
  main. `precheck-audit --packs` 1 (hindi-g8 ch03, on main too).
- Played at 390×844 with `REVEAL=`: `english-g1-ch4-l3` 18 steps, 8/8, 100%, celebrated — reveal "You will meet
  butterflies in a song. The song says they go up, down, in, and out.", the 2 new ticks, Next bottom 551 vs 844;
  `english-g5-ch1-l4` with `WRONG="A child arranges three stones"` 22 steps, 8/9, 89%, celebrated — reveal Next
  756 vs 844, wrong pick reads "Not quite … Ascending order does matter, because the lightest stone must come
  first and the heaviest last." (retry: "A brick is heavier than a pebble…"). Screenshots `/tmp/teach19-g1-*`,
  `/tmp/teach19-g5-*`; looked at both reveal PNGs — g1 question + both ticks + Next whole; g5's 3rd tick sits in
  the scrollable reveal panel (by design, as pass 18's maths-g9), Next on screen; concept PNGs still fit.

## For the integrator

- Merge `shift/teach` (2 commits, both `work/qa/handoff-teach.md` only). The five `keyPoints` edits are in the shared
  `work/english-g1/ch03/ship/{1,2}.json`, `work/english-g1/ch04/ship/3.json`,
  `work/english-g5/ch01/ship/4.json`, `work/english-g5/ch03/ship/2.json`; publish re-assembles both books.
- Check live: the `-chk` cards of `english-g1-ch3-l1`, `english-g1-ch3-l2`, `english-g1-ch4-l3`,
  `english-g5-ch1-l4`, `english-g5-ch3-l2` show the new ticks (no "has the word" line).
- Register: **#387 fixed** (commit + evidence recorded).

## What is next

Queue: **#480 → #16 → #22** (#387 done). Also open: #28 (in-lesson cards have no per-option why), #5 (maths-g9
thin feedbacks), #3/#14/#36/#58 (Kannada/text repair), #352's remaining English narration reveals.
Observation, filed as **#511**: a verb-start scan of the 9,477 checkpoint points finds ~310 tick lines that
read as an activity instruction or a statement about the page rather than a point a good answer would make
("Read each word clearly.", "Listen to the teacher's words.", "The story gives clothes words." — e.g.
english-g1-ch8-l5, english-g2-ch7-l5, mathematics-g2-ch2-l2; 196 lessons, english-g2 57, mathematics-g1 39). Some
are genuine content imperatives ("Say Namaste when you meet someone."), so it needs a read before a rewrite queue.

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
