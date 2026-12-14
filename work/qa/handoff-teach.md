# teach handoff — 14 Dec, pass 10 (g7 swept, 22 lines applied, two fix-queue traps closed)

*Earlier passes (#407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3,
#276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the
private repo's history.*

## What this pass was

Queue head: the measured bulk sweep after #407/#414. Devanagari rechecked first — `python3 tools/hindi-scan.py
--live` reads **0 lessons**. Then social-science-g7 (695 uncovered at pass 9), with a g8 chunk at the end.

## The sweep

- **g7, three runs.** A 24-batch run (`--limit 24`) overran the 600 s window: it wrote 10 lines but died
  before the refusal cache was written, so its refusals were paid for again. Two 12-batch runs then used
  the cache: **7 written / 35 refused**, then **3 written / 13 refused**. 48 g7 refusals cached.
- **g8**: 12 batches → **3 written / 15 refused** (15 cached).
- **22 lines written, all read against the page before applying.** Six were hand-tightened because the
  generated "because" tail was circular, the exact failure the rule forbids:
  `ch10-l4-x2` ("electoral option... because the electoral system allows voting"),
  `ch7-l1-x2` ("consolidation because consolidation"),
  `ch7-l4-x1` ("alliances because Kauṭilya advised alliances"),
  `ch13-l1-x1` ("fish-rearing because agriculture includes animal husbandry"),
  `ch17-l2-x1` (Parsis: leave to escape persecution because they came to escape persecution), and
  `ch13-l4-x2` ("crop rotation because farmers rotate crops") — this last one was already applied when I
  caught it, so it is repaired in `work/social-science-g7/ch13/deep.json`
  `extras.case.questions[1].why[1]` and the fix file's before/after were rewritten to match.
- One kept but **thin, named**: `ch7-l3-x2` (Faxian's charity) restates the evidence instead of adding a
  reason. Honest, but not a line to hold up as the standard.
- **Applied:** g7 **19 applied, 242 already, 0 missing, 0 refused**; g8 **3 applied, 228 already**.
- **Pool:** all books **11,834 → 10,905** uncovered; g7 **695 → 536**; g8 **482 → 384**. Not all of that
  delta is this pass: yesterday's later g7 passes wrote files after pass 9 counted. This pass wrote the
  22 files listed above.

## Two fix-queue traps, fixed in tools (commit `48aa3d80`)

1. **`-qN` exam copies can never take a fix.** `assemble-pack.py` copies a lesson's top questions into its
   `-exam` lesson under a fresh id (`social-science-g7-ch3-l1-q1`). A fix keyed to that id never applies
   (the sources keep `-a2`), and the copy is rebuilt from the source on every publish. **46 such cards
   across 9 books.** `collect()` now skips them and prints the count; the one orphan fix file is
   quarantined to `work/qa/question-fixes-orphans/`.
2. **Applied files were refusing as "mismatch" forever.** 7 g7 files carried feedback the source already
   held, but a plain-English pass had drifted the card's option wording, so `already()` said no on every
   run. `apply_fix()` now reports `already (feedback already in place; card wording drifted since)` when the
   prompt and the feedback match, without writing.

## Verification

- Rebuilt `social-science-g7`; the new lines are in `pack.json` (`ch7-l1-x2`, `ch13-l1-x1`, `ch13-l4-x2`
  checked by string).
- Played `social-science-g7-ch18-exam` at 390×844 with `WRONG="raise complaints"`: 27 steps, no stuck
  card, wrong picks read option feedback, clean finish.
- `node tools/lesson-audit.mjs --book social-science-g7`: **60 flagged** (56 same-shape / 22
  no-interaction / 3 long-prompt, **feedback-thin 0**). Catalogue totals unchanged (no pack committed).
- `hindi-scan --live` 0; `precheck-audit --packs` unchanged (1 pre-existing).

## A leak this pass did not fix

A batch that comes back `0 written, 0 refused` (the model returned ids that matched no question) loses
those questions: they are not cached, so the next pass pays for them again. Seen 3 times in the g8 chunk
(`ch6-exam`, `ch15-exam`, `ch10-exam`). Guard to add: when a reply carries items but none match, cache the
batch's ids as refusals (or retry once) in `run_book`.

## For the integrator

- **Merge `shift/teach`** — one commit, `tools/bulk-explanations.py` + `tools/apply-question-fixes.py`
  (34 lines), plus this handoff in the private repo.
- g7 and g8 fixes are already applied to the shared sources; publish rebuilds them. Local
  `public/content/packs/social-science-g7` churn from the verification rebuild has been discarded.

## What is left

- **The sweep continues**: g7 536 uncovered (collect still lists 135 batches), g8 384. Next pass: another
  two 12-batch runs on g7 (`--limit 12`, never one 24-batch run in the foreground window), then g8.
- #409 (14 live circular tails), #382, #387, #366, #326, #276 as before.
