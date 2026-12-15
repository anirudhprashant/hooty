# teach handoff — 15 Dec, pass 14 (#426: english-g2 ch1 l1's questions answer from the poem)

*Earlier passes (#423/#424 pass 13, #407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4,
#276 pass 3, #276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261;
pass 12 at g8) are in the private repo's history.*

## What this pass was

The brief's queue head: **#426** — the 09:45 verify pass read `english-g2-ch1-l1` and found a Class 2
lesson asking a 7-year-old to argue with a friend: *"Your friend says this bicycle can leave its track.
What is wrong with that idea?"* with *"The bell pushes it off the track."* / *"It only leaves the track
at night."*, and *"Why should you ring it?"* offering *"The friends can hear it and stop it."* It is a
reader-judged defect: the mechanical audits read **0 faults** on every one of these cards.

Rewritten at source, no tools and no generator:
`work/english-g2/ch01/ship/1.json` (a4, a5, a6, a7, a8) and `work/english-g2/ch01/deep.json` key `"1"`
(think step 1, all five `questions`). The only product-repo commit is this handoff; the sources live in
the shared `work/`.

## What was wrong (read as a 7-year-old)

| card | old text | fault |
|---|---|---|
| a8 | "Your friend says this bicycle can leave its track. What is wrong with that idea?" | contradiction puzzle about the idiom "always on track", not answerable from the page; options "The bell pushes it off the track." / "It only leaves the track at night." are junk |
| d2 | "You ride past the friends… Why should you ring it?" | four options all "The friends can hear it and …" (stop it / ride away / follow it / move aside); the answer is the poem line copied, the other three absurd |
| d1 | "What does the bell tell them?" | "You want a louder bell sound." (nonsense), why "A bell sound does not mean that you want more sound." |
| d3 | "Which statement fits best?" | two options are both true ("The tyres and pedals have a color."), and US "color" in a book that writes colour |
| d4, d5 | explanations | no reason connective (question-audit `no-reason-given` on both); d5 asked "What does 'pedals' describe here?" with "The black parts the bell makes while ringing." |
| a6 | "Why do your friends move aside…" | option "because the bell has stopped" (nonsense) |
| a4 | "The bicycle is ______." hint "Choose a colour." | blue (the seat) also fits the hint; "Good try!" lead |
| a7 | order: "The bell rings." / "The bell makes a sound." / "The friends move aside." | two of three steps are the same event |
| a5 | "Match each part to its description." with "The friends → Move aside" | the friends are not a bicycle part |
| t1 | step 1 "You ride and pedals…" | grammar |

The previous critic rewrites (`question-fixes/english-g2/english-g2-ch1-l1-{a2,a6,a8,d2,d3}.json`) are
what put these cards there; they are not re-touched.

## What the cards say now

Every question is answerable from the poem's own words, every distractor is a misreading a child could
actually hold, every why line names that misreading, and every explanation is two sentences: what is
true in the answer's own words, then "This is because …".

- **a8 "Always on Track"** — "The poem says, “my bicycle is always on track”. What does this mean?" →
  "It always stays on its path." Others: always fast / always slowly / can leave its path (the same
  stanza's three misreadings; the poem says sometimes fast, sometimes slow, always on track).
- **d2** — "“Trin… trin… trin…” goes the bell. What does the bell make your friends do?" → "Move aside."
  Others: stop the bicycle / ring their own bells / pedal faster.
- **d1** — "…Your friends move aside. What does the bell tell them?" → "You need room to pass." Others:
  follow you / show them your bell / stop the bicycle.
- **d3** — "The seat is blue. The tyres are black. The pedals are black. Which two parts have the same
  colour?" → "The tyres and the pedals." Others: seat+tyres / seat+pedals / seat+bell.
- **d4** — same prompt and options (they were fair); explanation now names the reason and the why lines
  quote the poem ("sometimes fast and sometimes slow… always on track").
- **d5** — "“I pedal and I ride.” What does “pedal” mean here?" → "Push the pedals with your feet."
  Others: sit on the blue seat while riding / ring the bell with your hand / move aside for your friends.
- **a6** — "Why do your friends move aside when your bell rings?" → "because the bell tells them a
  bicycle is coming"; others: want a turn / bell is very loud / bicycle is slow.
- **a4** — "I have a ______ bicycle." (the poem's own line, so the colour is unambiguous); explanation
  "My bicycle is red. This is because the poem says, “I have a red bicycle.”"
- **a7** — "You ring the bell." → "The bell goes “Trin… trin… trin…”." → "The sound makes your friends
  move aside."
- **a5** — "Match each thing to its clue." (friends are a thing in the poem, not a bicycle part).
- **t1** — step 1 "You ride and pedal, so the bicycle moves past the friends."

## Verified

- Rebuilt `SPARKLE_SUBJECT=english-g2 python3 tools/assemble-pack.py`, no `dropping invalid activities`
  / `lint dropped` lines; `node tools/validate-pack.mjs public/content/packs/english-g2/pack.json` →
  **All good** (generated pack churn discarded).
- `question-audit` faults on l1's 11 question cards: **2 → 0** (d4/d5 `no-reason-given` gone). Book
  total: no-reason-given **285 → 283**.
- `node tools/lesson-audit.mjs --book english-g2`: 25 flagged (20 same-shape / 18 no-interaction /
  2 feedback-thin) — same before and after; the audit cannot see a junk distractor.
- `node tools/lesson-audit.mjs`: **1,078 flagged (848 same-shape / 618 no-interaction / 120 long-prompt /
  107 feedback-thin), no-checkpoint 0** — unchanged.
- Played `english-g2-ch1-l1` at 390×844 (`http://127.0.0.1:8132/#/lesson/english-g2/english-g2-ch1-l1`):
  **28 steps, 11/11, celebrated, lesson played through cleanly**, no console/HTTP errors.
  With `WRONG="What does the bell make your friends do"` the sheet reads: "Not quite / The bell does not
  stop the bicycle; its sound makes your friends move aside. / The bell makes your friends move aside.
  This is because its sound tells them a bicycle is coming, so they make room." Second miss "Pedal
  faster." reads its own why line. Screenshots: `/tmp/teach426-shots/wrong-24.png`,
  `/tmp/teach426-shots-19-mcq.png` (a8 at 390: prompt and four options whole, nothing clipped).
- `hindi-scan --live`: 0 lessons.

## For the integrator

- Merge `shift/teach` (1 commit: this handoff). The publish re-assembles `english-g2` from the shared
  work sources and carries the rewritten l1 cards; nothing in the pack needs hand-editing.
- Verify live after the publish: `#/lesson/english-g2/english-g2-ch1-l1` — a8 now reads "The poem says,
  “my bicycle is always on track”. What does this mean?", d2 "“Trin… trin… trin…” goes the bell. What
  does the bell make your friends do?", d1 "…What does the bell tell them?"; 11 question cards in 16
  activities.

## Not fixed / left

- The chapter's Test practice still carries l1's case cards `x1`/`x2` ("The friends are beside the
  bicycle's route. What should you do to make them move away from the way?" options include "Look only
  at the blue seat.") — same family, read as clunky, **not touched this pass**.
- The wider english-g2 question weakness (joke distractors across ch1-l2/l3/l6 and elsewhere) is
  covered by the older open **#298/#299/#300**; this pass fixed only #426's lesson.
- **Next in the queue: #445** (31 picture-reference cards), then g8's 74 batches → #409 → #382 → #387
  → #366. `social-science-g8` pool: 308 uncovered in 74 batches.
- Note: `tools/lane-brief.py`'s hard-coded teach gate line still says "1,103 (823/616/161/122)"; the
  live audit is 1,078 (848/618/120/107). Not touched this pass.

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the
  expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a
  whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
