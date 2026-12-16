# teach handoff — 16 Dec, pass 17 (g8's 74 explanation batches cleared: 19 reason lines applied)

*Earlier passes (#468 pass 16, #445 pass 15, #426 pass 14, #423/#424 pass 13, #407 pass 8, #386 pass 7,
#382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269,
#275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

The brief's queue head after #468: **g8's 74 bulk-explanation batches** on the shared tree
(`HOOTY_ROOT` main) — the 292 social-science-g8 questions left after the 15 Dec 24-batch run.
`python3 tools/bulk-explanations.py --book social-science-g8 --workers 6 --direct`:

- the first call was ended at the 590 s terminal limit after **73 of 74 batches** (the tool writes
  its cache per batch, so nothing paid for was lost); the resumed call finished the last batch
  (1 written, 2 refused).
- **20 lines** passed the writer gates and the second read; **all 20 were read against their lesson
  page** (concept body + key points + passage) before applying. **19 applied**.
- **1 rejected on the lane read — `social-science-g8-ch1-l4-a8`**: it asks "Which statement about the
  resource curse and India is correct?", but neither "resource curse" nor "resource-based industries"
  is anywhere on the ch1-l4 lesson page; the old explanation already carried that unsourced claim and
  the bulk "because" clause (industries near resources create local jobs ... costs and displacement)
  answered a different question. Fix file deleted, id added to
  `work/qa/bulk-refused-social-science-g8.json` as `rejected-on-lane-read`, new defect **#480** filed.
- **272 refused and cached** (`bulk-refused-social-science-g8.json` 73 → 345; 346 with the rejected
  read). Sampling the remaining pool shows why the second read is right: they are recall/fact cards
  ("Who made the Lucknow Pact?", "When did India become the world's most populous country?", "What
  did Ms Usha do in the class election?") whose page gives a name or a date and no cause for a
  "This is because" sentence to give. Leaving them refused is the correct outcome, not a gap.

## What changed

- `python3 tools/apply-question-fixes.py social-science-g8` → **applied 19, already in place 255,
  needs source 0, missing 0, refused 0, unfair 0**. Edits landed in the shared
  `work/social-science-g8/ch*/ship/*.json` and `deep.json` sources.
- Rebuilt social-science-g8 in the lane worktree (`SPARKLE_SUBJECT=social-science-g8 python3
  tools/assemble-pack.py`; no new drops — the one `lint dropped: ch12-l2-d1` and the 112-card recall
  trim are pre-existing, and the pack's 1,582 activities equal main's).

## Verified

- All **19 explanations byte-exact** in the rebuilt `pack.json` (the pack shuffles option
  order/answer index at build, so quality checks compare explanation text, not option arrays).
- `node tools/validate-pack.mjs public/content/packs/social-science-g8/pack.json` → **All good.**
- `node tools/lesson-audit.mjs --book social-science-g8` → **47 flagged** (47 same-shape /
  15 no-interaction / 4 long-prompt; feedback-thin 0) — equal to main.
- `python3 tools/question-audit.py --book social-science-g8` → faults **652 → 633**;
  `no-reason-given` **492 → 473** (= 19), every other category unchanged (111 no-line-on-wrong-option,
  23 permutations, 15 recall-only, 5 evidence-only, 5 not-a-reason, 1 page-order, 3 book-voice).
- Played `#/lesson/social-science-g8/social-science-g8-ch12-l1` at 390×844 with
  `WRONG="Which choice best shows both parts"`: **29 steps, 11/12, celebrated**. A wrong pick on
  "Which choice best shows both parts of citizenship?" reads the new line: "Citizenship joins legal
  membership and social responsibility. This is because citizens obey laws, pay taxes, respect others
  and help keep society safe, so duties come with legal membership." (the other WRONG pick on the
  same prompt prints its own option `why` line). Screenshot run: `/tmp/teach17`.
- Rejected `ch1-l4-a8` still shows its old explanation (the unsourced claim stays visible for the
  critic; the fix was not applied).

## For the integrator

- Merge `shift/teach` (this commit carries the handoff only; the 19 applied fixes are in the shared
  `work/social-science-g8/**` sources and the fix files in shared
  `work/qa/question-fixes/social-science-g8/`). The publish re-assembles social-science-g8 from
  those sources and carries the 19 lines.
- Check live: `#/lesson/social-science-g8/social-science-g8-ch12-l1` (a7/d5) and
  `social-science-g8-ch6-l5-d2` feedback read back from the live pack; `question-audit --book
  social-science-g8` should read no-reason-given 473.
- Register: nothing numbered to mark verified from this pass; **#480 open** (unanswerable a8 asks
  the resource curse — rewrite from the source page or drop for the question critic).

## What is next

Queue: **#409 → #382 → #387** (unchanged), then open teaching items #16, #22, #28, #5, #3, #14,
#480, and the 23-lesson picture scan from pass 15 (unread). The social-science-g8 explanation pool
now holds no sweepable question: 19 written, 345 cached refusals (plus 1 rejected read).

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the
  expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a
  whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
