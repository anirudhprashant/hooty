# teach handoff — 13 Dec, pass 7 (#386 fixed; the bulk-reason sweep measured and held back)

*Earlier passes (#382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8
ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

Two things, in this order:

1. **The queue head: the ~1,540 missing reasons via `tools/bulk-explanations.py`.** I ran it to measure it
   before trusting it with volume. It is not ready: **12 batches, 8 minutes, 46 questions offered, 5
   written and 41 refused** on social-science-g10, and two of the five that passed its second read are
   circular, which is the exact fault #399 removed: *"Her difficulty meeting basic needs may increase…
   This is because lower incomes can decline"* and the assertion card *"…cost much to lay but little to
   run. This is because pipelines cost much to lay but little to run."* A 38% gate that passes
   restatements would inject hundreds of them, so I did **not** launch a volume run. Filed **#407**;
   the fix is to tighten `CHECK_PROMPT` (sentence 2 must not restate the answer's own content words)
   and re-measure the 5 lines already accepted before any sweep. The 15 lines the run did write were
   read one by one: **10 kept** (8 `social-science-g7`, 2 `social-science-g10`), **5 deleted** for
   circularity/restatement. The kept 10 dry-run clean: **would apply 10, needs source 0**.
2. **#386, the next queued teaching defect, closed.** 20 lessons put the hook after the concept,
   the checkpoint and the sim, so a child read "Now read on to find out" after the reading.

## #386: what changed

`tools/assemble-pack.py`, two edits:

- The **opening concept rebuilt from facts** (the `facts.json` fallback, 20 lessons) was inserted at
  position 0. It now goes after a leading hook/passage, so it cannot push the hook behind the teaching.
- A **final normalisation** moves any hook that is still not first to step 1. If that exposes two worked
  examples in a row (on three lessons the hook had been the only thing between them: mathematics-g5
  ch9-l2, g7 ch8-l3, g8 ch8-l4), `separate_worked` runs again so a graded card stands between them.

`tools/lesson-audit.mjs` gained **`hook-not-first`**: a hook that is not step 1 is a named lesson flag.
It reads **0** across 43 packs after the fix and read **20** on the old packs. Zero is the new floor.

This is a tools-only change; no chapter source and no hand-edited pack.

## Numbers

| Measure | before | after |
|---|---|---|
| hooks not first (43 packs) | **20** across 14 books | **0** |
| worked-worked runs (the audit's `worked-run`) | 0 | **0** (3 appeared when the hook moved, then `separate_worked` split them) |
| `lesson-audit` | 1,075 (827 same-shape / 617 no-interaction / 130 feedback-thin / 120 long-prompt) | **1,075, identical byCheck** |
| `hook-not-first` (new check) | would be 20 | **0** |
| packs rebuilt / validated | — | **14 packs, `validate-pack` All good each** |
| activity ids per lesson, before vs after | — | **identical sets and relative order; only the hook moved** |
| `checkpoint-match --book mathematics-g5` | 88, no-answer 0, echo 0 | **88, no-answer 0, echo 0, reveal-ahead 0, restatement 0** (echo-prompt 1, advisory) |
| `checkpoint-match --book hindi-g6` | 74, no-answer 0, echo 0 | **74, no-answer 0, echo 0, reveal-ahead 0, restatement 0** |
| `precheck-audit --packs` | 1 (pre-existing #362, hindi-g8 ch1) | **1, same** |

## What I looked at (390×844, local server 8127)

- **`mathematics-g5-ch2-l3`** (one of the 20), 24 steps, 11/11, celebrated. Step 1 is now the hook
  *"Ready to discover which chikki fraction is bigger without counting every piece?"* with *"No need to
  answer yet. Read on and you will find out."* and a whole "Let's find out" button; step 2 is the
  concept, step 3 the checkpoint. Nothing clipped.
- **`hindi-g6-ch9-l2`**, 26 steps, 10/10, celebrated. Step 1 is the hook *"सूरदास कौन थे और उनकी
  कविताएँ किस बारे में हैं?"* with *"अभी जवाब देने की ज़रूरत नहीं। आगे पढ़िए, जवाब मिल जाएगा।"* —
  matras whole, no split characters, button on screen.
- Both played through with the walker's fold probe silent; the first screen a child meets is now the
  question, not a summary of the reading.

## What is left, honestly

- **The bulk-reason sweep is blocked on #407** (the gate), not on volume. Once the check rejects a
  reason that only restates the answer, re-run the 5-card sample and then a worst book; the 1,540-card
  tail is still bare facts. Worst books: social-science-g10 779, g7 728, g8 536, g9 517, science-g8 428,
  hindi-g2 386, hindi-g1 367; catalogue total 12,758 cards the tool's selector counts as no-reason.
- **#382's short pure-setter paragraphs** (science-g6 ch3-l6, ch11-l5, sst ch12-l1, english-g2 ch2-l6)
  are still open; `_trim` will not split a paragraph under 130 characters.
- **#387** (7 keyword-only ticks), **#366** (`assemble-pack.py` skips sst6 ch1), **#326**'s four cards,
  **#276**'s 98 single-paragraph walls.

## For the integrator

- **Merge `shift/teach`** (`52b6c9d6`: `assemble-pack.py` + `lesson-audit.mjs`). Generated
  `public/content/**` was discarded after verification, as usual; **publish rebuilds every pack** and
  the hook fix applies to all 43, not only the 14 I rebuilt.
- **Apply queue:** the 10 kept bulk lines are sitting in `work/qa/question-fixes/social-science-g7`
  and `social-science-g10`; `apply-question-fixes.py --dry` says **10 would apply, 0 needs source**.
  They are explanation-only on `-x`/`-r` cards and the critic should check two live next pass.
- After publish, verify two live hooks: `mathematics-g5-ch2-l3` step 1 and `hindi-g6-ch9-l2` step 1.
- The new `hook-not-first` check must read 0; it is a per-lesson flag, not a feature. **On main's working
  packs before the publish it still reads 20** (those are the last published packs); the rebuild inside
  `publish.py` is what clears it, so compare the audit after the rebuild, not before.
- The 10 kept bulk lines are copied into **main's** `work/qa/question-fixes/` (the lane's own
  `work/qa` is not read by the applier); the dry run there says 8 + 2 would apply.

## Queue next

1. **#407** — tighten the bulk second read, re-measure the 5 accepted lines, then the 1,540 bare facts.
2. **#382's remaining short scene paragraphs**.
3. **#387** — the seven keyword-only checkpoint ticks.
4. **#366** — sst6 chapter 1's hand-assembled skip.
5. **#326**'s four cards, then **#276**'s 98 walls (class6-science 14 first).
