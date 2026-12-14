# teach handoff — 15 Dec, pass 12 (g8 sweep continued: three lines applied; the brief's queue pointer fixed)

*Earlier passes (#407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3,
#276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261; pass 11 at
g7) are in the private repo's history.*

## What this pass was

The brief's queue head (the sweep). `hindi-scan --live` rechecked first: **0 lessons**. Then two
12-batch chunks on `social-science-g8` with `HOOTY_ROOT=~/agent-workspace/hooty-build`, so the shared
fix queue and refusal cache are the ones main reads.

## The sweep

- **g8 chunk 1** (12 batches, 21 questions): **1 written, 20 refused**.
- **g8 chunk 2** (12 batches, 49 questions): **2 written, 38 refused**.
- **Three written lines, each read against its page and two tightened by hand before applying:**
  - `ch13-l3-x2`: "Population growth would become likely. This is because 2.1 is the replacement level
    fertility rate, so a rate above 2.1 means each woman has more than two children on average and the
    population is likely to grow." (the writer's first line said "fertility shows birth levels… births
    can change population characteristics", filler; replaced with the page's own facts 3.7-3.9)
  - `ch7-l6-d1`: "A factory with materials but a missing machine part may stop production. This is
    because a missing input can make production fall, and a disruption in the supply chain can stop
    the whole production process." (page facts 6.3, 6.8)
  - `ch3-l6-d1`: "Shivaji's seal carried a Sanskrit inscription instead of the usual Persian one, so
    he used an Indian language for official identity. This is because he promoted Marathi by
    commissioning the Rājya-Vyavahāra-Koṣha, a work that reduced foreign loanwords in Marathi
    diplomatic language." (page facts 6.1-6.3; dropped the writer's circular "which means Indian
    languages had an official place" tail)
- **Applied:** `apply-question-fixes.py social-science-g8`: **applied 3, already in place 231,
  needs source 0, missing 0, refused 0, unfair 0**.
- **Pool:** g8 **369 → 308 uncovered** (98 → 74 batches); 73 g8 refusals cached (27 failed-the-second-read,
  22 not-in-reply, 20 model-declined, 4 repeats-itself); all books otherwise unchanged.
- **Yield, stated:** 3 lines from 70 questions in 24 batches.

## Tool fix (commit `9b9dc0b5`, `tools/lane-brief.py` only)

The brief's queue head was a **13 Dec 21:00** paragraph even though PLAYBOOK has a new queue every
pass. Root cause: `queue_head()` matched the exact label `**Queue:**`; the integrator's labels now
read `**Queue, worst first: #423**` / `**Queue next:**` / `**Queue: design's ...**`, so the regex
matched none of them and the function fell through to the last old-format paragraph that happened to
name the lane. Every lane's brief was pinned the same way. Now it reads any bold label starting with
Queue, judges the lane on the clause that names it (and ignores "remain teach's" in another lane's
line), and `build_brief()` prints the queue sentence above the 900-char excerpt because the sentence
sits at the end of the entry where the excerpt cut it off. Checked: teach now gets
`#423 (assembler picture rule, teach) then #424, #426, #431`; design gets its own 00:57 entry; fix
gets the 23:15 line (`fix #389`). The wrapper script runs main's copy, so this takes effect after the
integrator merges `shift/teach`.

## Verification

- `SPARKLE_SUBJECT=social-science-g8 python3 tools/assemble-pack.py` rebuilt; all three explanations
  string-checked in the lane's `pack.json`.
- `node tools/lesson-audit.mjs --book social-science-g8`: **47 flagged** (same-shape 47, no-interaction
  15, long-prompt 4), **feedback-thin 0**. Catalogue full scan: **1,081 flagged** (848 same-shape /
  618 no-interaction / 120 long-prompt / 111 feedback-thin), no-checkpoint 0.
- Played `social-science-g8-ch3-l6` at 390x844 with `WRONG="official seal"`: 27 steps, celebrated
  11/12; the wrong pick reads "Not quite" / "Sanskrit appeared on Shivaji's own seal." / the new
  explanation verbatim.
- `python3 tools/hindi-scan.py --live`: **0 lessons**; generated pack churn discarded before the commit.

## For the integrator

- **Merge `shift/teach`**: `9b9dc0b5` (`tools/lane-brief.py`) plus the handoff commit.
- The three applied explanations are in the shared `work/` sources (`work/social-science-g8/ch13/deep.json`,
  `ch07/deep.json`, `ch03/deep.json`) and the fix files are in `work/qa/question-fixes/social-science-g8/`;
  the publish rebuilds and carries them.

## What is left

- **The brief's next item is #423, not the sweep:** the assembler picture rule (`images.json` explicit
  `none` for a lesson with no honest picture, `share: true` only for a genuinely chapter-wide image;
  stop the borrow-the-first-picture default). Then #424, #426.
- **g8 has 308 uncovered in 74 batches left** (two more 12-batch chunks); then the rest of the pool
  (richest: `social-science-g10` 493, `social-science-g7` 409, `hindi-g1` 367, `english-g3` 365).
- After that: #409 (14 live circular tails), #382, #387, #366, #326, #276.

## Rules that cost money
- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
