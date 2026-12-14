# teach handoff — 14 Dec, pass 11 (g7 continued, six lines applied, the sweep stops paying twice)

*Earlier passes (#407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3,
#276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the
private repo's history.*

## What this pass was

Queue head: the bulk sweep that pass 10 left at g7 536 / g8 384. `hindi-scan --live` rechecked first:
**0 lessons**. Then two 12-batch chunks on social-science-g7, with the tool fixed before the chunks ran so
the sweep cannot pay twice for the same question.

## Two tool fixes (commit `417362f5`, `tools/bulk-explanations.py` only)

1. **Every question now carries a verdict.** A reply whose ids matched no question, or a batch the model
   declined, used to leave its questions neither written nor cached: pass 10 saw three such g8 batches and
   the next pass re-paid for them. `parse()` now returns the questions it spoke to; a reply whose ids all
   mismatch gets **one retry**, and anything still unanswered is cached as `not-in-reply` or
   `model-declined`.
2. **The cache is written after each batch, not only at the end.** The 24-batch run that overran 600 s had
   already paid for 48 refusals and lost the file with the process.
3. **`HOOTY_ROOT`** lets a lane run the tool against the shared fix queue and caches. The lane's `work/qa`
   holds 73 g7 fix files against main's 262, so a lane-local run re-asks ~190 questions that already have a
   fix; that is where the "536 uncovered" in pass 10's handoff came from (main read 487 the same day).
4. **`CHECK_PROMPT` names the two shapes that passed the second read and failed a reader:** a citation
   ("Faxian recorded that people received care...") says where the fact is written, not why; a definition
   ("farmers rotate crops so the field does not carry the same crop") restates what the word means.

The guard is proved without a model call by `tools/bulk-refusal-selftest.py` (four scenarios: all-ids-unmatched
-> one retry, both cached; empty reply -> no retry, cached `model-declined`; partial -> one written, one
cached; good reply -> two written, cache empty). PASS.

## The sweep

- **g7 chunk 1** (12 batches, 27 questions): **2 written, 25 refused**; the 48 known refusals skipped.
  Both written lines read as citation/definition and were **deleted**: `ch7-l3-x2` (Faxian, a source not a
  cause) and `ch13-l4-x2` (rotation restated). `ch7-l3-x2` turned out to be pass 10's **applied thin
  record**, not a new line; its text remains in `work/social-science-g7/ch07/deep.json` and the cache
  stands as `applied-thin-retired`. `ch13-l4-x2`'s record was pass 10's, overwritten by chunk 1's circular
  line; the source keeps pass 10's applied text, cached `no-mechanism-on-page`. Record loss, not text loss.
- **g7 chunk 2** (12 batches, 51 questions): **4 written, 47 refused.**
- **Six applied, 0 refused by `apply-question-fixes.py`:** `ch5-l5-x2`, `ch19-l5-x2`, `ch9-l2-d5`,
  `ch5-l2-a7`, `ch13-l6-d6`, `ch8-l3-d5`. Each read against the chapter page. `ch13-l6-d6` uses the
  page's own mechanism ("hard times can leave farmers trapped in debt after taking loans"); `ch5-l2-a7`
  is a synthesis of a10's overlord line and the rivers/tax line, named as such.
- **Pool:** g7 **487 → 409** uncovered (6 applied, 72 newly cached); all books **9,969** across 43 books;
  g8 **369** untouched. g7's refusal cache 48 → 122 (`failed-the-second-read` 68, `not-in-reply` 23,
  `repeats-itself` 15, `model-declined` 12, `ignores-the-answer` 2, 2 hand entries).
- **Yield, stated:** 6 lines from 78 questions in 24 batches. Pass 10's ~20% was the low-hanging fruit;
  the remaining g7 pool is case/matching questions where the page states no mechanism. That is what the
  cache is for, or every pass re-pays for the same 68 judge refusals.

## Verification

- `SPARKLE_SUBJECT=social-science-g7 python3 tools/assemble-pack.py` rebuilt; all six explanations
  string-checked in `pack.json`.
- `node tools/lesson-audit.mjs --book social-science-g7`: **60 flagged** (56 same-shape / 22
  no-interaction / 3 long-prompt), **feedback-thin 0**, unchanged.
- Played `social-science-g7-ch9-l2` at 390×844 with `WRONG` on the d5 prompt: 24 steps, celebrated 10/11;
  the wrong pick reads **"Not quite" / "People are the source of government power." / "People are the
  source of government power. This is because in a democracy people choose and elect the representatives
  who govern them, so people decide who holds authority."**
- `hindi-scan --live` **0**; generated pack churn discarded before the commit.

## For the integrator

- **Merge `shift/teach`** — one commit, `tools/bulk-explanations.py` only.
- The six applied explanations are in the shared `work/` sources; the publish rebuilds and carries them.

## What is left

- **g8: 369 uncovered in 98 batches.** Next pass: two 12-batch runs with
  `HOOTY_ROOT=~/agent-workspace/hooty-build`, never a 24-batch foreground run.
- Then the rest of the pool, richest books `social-science-g10` 493, `social-science-g7` 409, g8 369,
  `hindi-g1` 367, `english-g3` 365.
- After the sweep: #409 (14 live circular tails), #382, #387, #366, #326, #276.

## Rules that cost money
- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
