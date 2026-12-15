# teach handoff — 16 Dec, pass 15 (#445: pictureless lessons stop telling children to look at a picture)

*Earlier passes (#426 pass 14, #423/#424 pass 13, #407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5,
#382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279,
#266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

The brief's queue head: **#445** — after #423/#424 removed the borrowed chapter picture, 31 lessons
in `work/qa/picture-refs-losing.json` (14 exam, 4 boss, 13 lesson cards) still told a child to look
at "the picture" the app will never draw. Examples: english-g3 ch4 l1 "Look closely at each person
and the games in the picture", mathematics-g2 ch11-l2 c4 "How many children are in the picture
altogether?", mathematics-g2 ch5-l2 c4 "6 vertical lines in the picture".

Read all 31 as a child. Two were self-contained and left as they are:
- `english-g2-ch6-l3-a7` "Their drawing shows the route from school to home." — "their drawing" is
  the drawing the children do in the text (draw your route inside the box), the answer is false, and
  the explanation already says the route starts at home and ends at school.
- `mathematics-g3-ch2-l2-d6` "Devika bought a toy engine. She draws it from far away. What should
  the drawing show?" — a hypothetical the word problem defines; nothing on screen is implied.

The other 29 were rewritten, and in the same 31 lessons every sibling card still pointing at the
absent picture was rewritten too, because a lesson that says "the picture" in its concept card and
again in its quiz cards is the same defect. 145 field edits across 33 source files in 12 books
(shared `work/`). No answers or option orders changed; where an option text changed to drop the
picture ("Check the picture and correct the child…" → "Correct the child…"; "The picture has two
dustbins." → "The street has two dustbins.") the matching `why` line was changed with it.

## What the cards say now

- **english-g3 ch4 l1** — concept title "Children at Play" (was "Look closely at the picture"),
  body ends "Some women and an old man are there too."; the worked example asks "How can we tell
  who is playing a game and who is not?"; quiz cards read "A boy is blindfolded…", "Every child is
  playing a game.", "Children play games in an open space. What can we see there?", "There are
  children and adults in the open space…"; exam context "Some children are not playing games…";
  boss "There are no women in the open space."
- **english-g3 ch10 l1** — concept body already described the street; worked problem "You want to
  check the two dustbins on the street…"; matchpairs title "Street clues"; true/false "The street
  has only one kind of animal." (also lost the "Good try!" lead); exam context "A street has things
  on both sides of it…"; explain "Explain how the street shows that it contains more than just
  people."
- **mathematics-g2 ch5 l2** — the computed fillblanks now say "A drawing has 6 vertical lines, 2
  horizontal lines, and 2 curved lines. How many straight lines are in the drawing?" (same numbers,
  same answer), and the worked example, think step ("Complete the drawing…"), match pair and d4
  follow. c1/c6/c7 templates changed in the source so a regeneration keeps the wording.
- **mathematics-g2 ch11 l2** — c4 is now a real question: "There are 10 children at the fruit
  party. Each child eats one fruit. How many fruits are eaten altogether?" (same total model,
  template and steps rewritten); explain asks "…at the fruit party?"; the exam's case passage says
  "at the fruit party" too.
- **mathematics-g4 ch2** — c1 says "Jagat's front view shows 5 branches" (prompt + generator
  template); exam case "Mini's first drawing… Which view has she drawn?" with "front view"/"back
  view" why lines; boss pairs "Tree seen from the front / Building seen from the back / from the
  top".
- **english-g5 ch9 l6 (Job Mix-Up)** — "Each Job Mix-Up shows something unusual." (hook, concept,
  checkpoint key points, a2, a5 pairs, a8 item, d1, exam passage/options/why) instead of
  "Job Mix-Up pictures…"; "Explore list" instead of "Explore pictures".
- **mathematics-g1 ch13** — d1 now names the four toy kinds from the page ("There are four kinds of
  toy: elephants, teddy bears, cars and dolls…"); boss a1 "A toy box has elephants, teddy bears,
  cars and dolls. How many different kinds of toy are there?"; concept body/key point "Have you
  noticed how many toys there are?".
- Smaller ones: mathematics-g10 ch4-l5 a9's explanation now states the three discriminant cases
  instead of "shown here"; social-science-g9 ch15-l2 d2 gives 1959 seven founders → 45,000 members
  (page facts) instead of "a photo shows … a map shows"; mathematics-g4 ch6-l3 x1/bus question and
  passage give the lengths (30 m, 6 m) instead of pointing at a picture; mathematics-g4 ch12-l4 x1
  asks for the digital label "for the time 8:00 at night"; mathematics-g5 ch12-l3 x1 "in seconds";
  english-g2 ch1-l3 x1 "If the bicycle had no wheels…"; english-g4 ch4-l3 x2 "Two girls are on
  their way to school…"; english-g5 ch5-l4 e1 "…in a drawing"; mathematics-g3 ch10-l1 a1 body
  "Children measure length in informal and formal ways."; the g1 ch3-boss star hint no longer says
  "in the picture".

## Verified

- Every one of the 145 edits read back from source (script: 145/145 new text present); rebuilt all
  12 books with `SPARKLE_SUBJECT=<key> python3 tools/assemble-pack.py` — no new `dropping invalid
  activities` / `lint dropped` from these edits, `validate-pack.mjs` All good on english-g3 and
  mathematics-g2. Two pre-existing drops show in the build logs (`mathematics-g3-ch9-l4-a6`,
  `mathematics-g5-ch15-l2-a7`); neither is in the 31 lessons and neither is in main's packs.
- Played at 390×844 on local 8137:
  - `english-g3-ch4-l1` — 27 steps, 10/10, celebrated; concept card "Children at Play" reads the
    whole scene with no picture reference (screenshot `/tmp/teach445-shots-5-concept.png`).
  - `mathematics-g2-ch11-l2` — 37 steps, 12/12, celebrated; c4 reads the fruit question.
- `lesson-audit`: lane rebuilt 1,085 (856 same-shape / 618 no-interaction / 120 long-prompt / 106
  feedback-thin, no-checkpoint 0) against main's pack 1,077 (848/618/120/106). The +8 are all
  social-science-g9 lessons this pass did not touch (ch2-l5, ch3-l6, ch5-l4, ch6-l2, ch11-l1,
  ch12-l6, ch13-l1, ch15-l5) — shared `work/social-science-g9/ch02/ship/5.json` changed 18:38 UTC,
  after the 17:38 UTC publish, so rebuilding g9 for this pass's one ch15 edit pulled that pending
  edit into the pack. Not caused by these edits; the next publish will settle it. (The brief's
  hard-coded gate line still reads 1,103 — the older number; main's live audit is 1,077.)
- `precheck-audit.py --packs`: 1 chapter (hindi-g8 ch03) on main as well as lane — pre-existing on
  main, not 0 as the brief said.
- Wider scan (not fixed this pass): 23 other no-scene lessons still contain a strict
  "in/from the picture" phrase (e.g. mathematics-g1-ch3-l4 "Count the stars in the picture.",
  english-g1-ch9-l4 "Think of the colour of leaves in the picture.", mathematics-g3-ch10-exam "The
  jar shown in the picture"). These were never in #445 and were not read; next teach pass should
  open two or three and either fix or file.

## For the integrator

- Merge `shift/teach` (1 commit: this handoff). The publish re-assembles the 12 books from the
  shared work sources and carries the rewritten cards; nothing hand-edited in any pack.
- Check live: `#/lesson/english-g3/english-g3-ch4-l1` — the concept opens "Children are playing in
  an open space… Some women and an old man are there too." and no card says "in the picture";
  `#/lesson/mathematics-g2/mathematics-g2-ch11-l2` — one fillblank asks "There are 10 children at
  the fruit party. Each child eats one fruit. How many fruits are eaten altogether?"
- Register: #445 fixed with evidence (this pass's commit).

## What is next

Queue after #445: **#468** (design 00:15 — `tools/explore-kits.mjs` 1193–1195 still generates
Title Case / unhyphenated numberwords tasks) then g8's 74 batches → #387 (#409 and #382 are
already fixed). Open teaching defects remain: #16, #22, #28, #5, #3, #14, and the 23-lesson
picture scan above.

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the
  expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a
  whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
