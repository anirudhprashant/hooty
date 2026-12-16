# teach handoff — 16 Dec, pass 16 (#468: numberwords tasks say thirty-six, not "Thirty Six")

*Earlier passes (#445 pass 15, #426 pass 14, #423/#424 pass 13, #407 pass 8, #386 pass 7, #382 pass 6,
#388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269,
#275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

The brief's queue head: **#468** — `tools/explore-kits.mjs`'s numberwords kit still generated the
#466 wording, Title Case and unhyphenated: `Show thirty six. How many tens and ones?` /
`Thirty Six is 3 tens and 6 ones.`, `Show twenty five.` / `Twenty Five is 2 tens and 5 ones.`. A
`--refresh=numberwords` regeneration would have put that text back on the 8 cards that use the kit
(6 in mathematics-g1 ch08 l1–l6, 2 in mathematics-g3 ch01 l3–l4), after the widget (design, #466) and
the g1 lessons (#467, fix) had already gone lowercase/hyphenated.

## What changed

- **`tools/explore-kits.mjs` numberwords tasks** — the wording now matches the widget and the
  chapter: `Show twenty-five.` → `Twenty-five is 2 tens and 5 ones.`. The first task (`when: 'n == 36'`)
  was also dead code: the widget opens at n = 36, so auto-explore's `reachable()` (false at the start)
  dropped it from every card. Replaced it with `Show forty-eight. How many tens and ones?` → `Forty-eight
  is 4 tens and 8 ones.` (past the opening 36, tests the tricky "forty" spelling). A comment beside it
  states the lowercase/hyphen rule so the next editor does not put Title Case back.
- **Refreshed the 8 cards from the kit** (`node tools/auto-explore.mjs mathematics-g1 --ch=8 --refresh=numberwords`,
  same for mathematics-g3 `--ch=1`): each of the 8 cards now carries all four tasks — `Show forty-eight…`,
  `Show fifty: five full rows.`, `Show twenty-five.`, `Fill every row: show one hundred.` — all
  lowercase, hyphenated. No other book or chapter in work/ carries a numberwords card.
- **Rebuilt** mathematics-g1 and mathematics-g3 with `SPARKLE_SUBJECT=… python3 tools/assemble-pack.py`
  (from the shared work sources; nothing hand-edited in a pack).

## Verified

- Kit's 4 tasks: `reachable()` true for all four, none true at start (node check against the lane's
  `explorables.js` / `reach.mjs`).
- Rebuilt packs carry 8 numberwords cards (g3 2, g1 6), all with the four tasks; Title Case two-word
  number-name scan **0** in both packs. (The only other catalogue hits for that pattern are hyphenated
  names of works — "Mijbil's First Twenty-Four Hours", "Twelve-Hour and Twenty-Four-Hour Times", a
  Wikimedia image title — correct as they are.) No "twenty five" without its hyphen left in any
  numberwords card.
- `validate-pack.mjs` **All good** on both `pack.json`; no new `dropping invalid activities` / `lint
  dropped` from these edits (`mathematics-g3-ch9-l4-a6` is the known pre-existing drop from pass 15).
- `lesson-audit --book` on both: lane **equals main** — mathematics-g3 22 flags (16 same-shape / 16
  no-interaction / 4 long-prompt), mathematics-g1 16 (13 same-shape / 16 no-interaction); no-checkpoint 0.
- Played at 390×844 on local 8141:
  - `mathematics-g3-ch1-l3` — 23 steps, 10/10, celebrated; explore card screenshot
    `/tmp/teach468/g3l3-4-explore.png`: numeral 36, "thirty-six", "3 tens and 6 ones", task 1 of 4
    "Show forty-eight. How many tens and ones?", Next on screen, nothing clipped.
  - `mathematics-g1-ch8-l1` — 46 steps, 12/13, celebrated (one slip retried); explore card shows the
    same four tasks.
- Stale critic fixes: `python3 tools/apply-question-fixes.py mathematics-g1 --dry` → would apply 0,
  already in place 123, refused 5 (the five ch8 fix files written against the pre-#467 Title Case
  text now read "does not hold the text the critic saw; refusing to overwrite"; the sixth,
  ch8-l6-a7, is already in place). They cannot re-introduce the old wording.

## For the integrator

- Merge `shift/teach` (this commit: `tools/explore-kits.mjs` + handoff). The publish re-assembles
  mathematics-g1 and mathematics-g3 from the shared work sources and carries the refreshed explore
  cards; nothing hand-edited in any pack.
- Check live: `#/lesson/mathematics-g3/mathematics-g3-ch1-l3` explore card — readout "thirty-six",
  first task "Show forty-eight. How many tens and ones?", then lines "Forty-eight is 4 tens and 8
  ones." and "Twenty-five is 2 tens and 5 ones."; `#/lesson/mathematics-g1/mathematics-g1-ch8-l1`
  same four tasks.
- Register: #468 fixed with evidence.

## What is next

Queue after #468: **g8's 74 batches** (the remaining social-science-g8 bulk-explanation batches,
`tools/bulk-explanations.py`, read every line) → #409 → #382 → #387. Open teaching defects remain
#16, #22, #28, #5, #3, #14, and the 23-lesson picture scan from pass 15 (unread).

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the
  expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a
  whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
