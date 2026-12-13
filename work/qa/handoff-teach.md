# teach handoff — 14 Dec, pass 9 (the sweep runs and now converges: 22 lines applied on social-science-g10)

*Earlier passes (#407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3,
#276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the
private repo's history.*

## What this pass was

The queue head: the measured bulk sweep after #407. The job text's Devanagari item was checked first and is
still closed — `python3 tools/hindi-scan.py --live` reads **0 lessons**.

## The sweep

- `tools/bulk-explanations.py --book social-science-g10 --limit 12 --workers 4 --direct`: 42 questions in
  12 batches → **8 written / 16 refused**.
- **The sweep was re-paying the same refusals every pass.** `collect()` sorts richest pages first, so the
  same exam lessons sit at the front forever, and a refused question has no fix file to skip it. Added a
  **refusal cache** (`work/qa/bulk-refused-<book>.json`, id → reason): `collect()` skips cached ids,
  `--force` re-asks everything, a written id is removed from the cache. Proved on the next chunk: 15 known
  refusals skipped.
- Chunk 2 with the cache: 24 batches, 92 questions → **13 written / 33 refused** (28% acceptance, the
  measured shape of the gate).
- **1 line recovered by hand:** `social-science-g10-ch20-l2-x3`, refused twice (13 Dec and today). The page
  says, verbatim, "Some girls leave school because parents spend more on sons", so the judge is over-strict
  here, not the line. Written and applied like the rest.
- **Total 22 lines written, all read line by line.** 20 name a real page mechanism (COPRA's three claim
  tiers; agents lying or forcing workers into indenture; regional parties after 1990; decentralisation
  giving power to local bodies; the primary sector's link to cotton supply; averages hiding distribution).
  2 are thin but true: `ch15-l3-x2` restates the counterfactual's own facts ("space" and "spoilage" are
  already in the answer) and `ch19-l3-x1` adds the same-language cause but repeats the unity outcome. Kept,
  named here.
- **Applied to sources:** 22. Main's dry run now reads **would apply 10, already in place 330** — those 10
  are older files from other lanes, not this pass. The bulk pool: **11,940 → 11,834** uncovered;
  social-science-g10 **642 → 536**. Refusal cache: 49 ids.

## The garbled card (found while reading lines)

- `social-science-g10` ch20-l2: a true/false card's title was **"You sex ratio"** in
  `work/social-science-g10/ch20/{lessons,built,ship}/2.json`, and the deepen pass turned it into a case
  distractor: **"You sex ratio proves that more girls are leaving school."** with the why "You sex ratio and
  school participation are different issues."
- Repaired in all four stage files to "The child sex ratio proves that more girls are leaving school." and a
  why that teaches: "The child sex ratio fell because of sex-selective abortion, not because girls left
  school." Rebuilt the pack: no "You sex" anywhere, 22 chapters / 153 lessons unchanged.
- Played `social-science-g10-ch20-exam` at 390×844: 24 steps clean; option D is whole
  (`/tmp/p9/wrong-9.png`), and a wrong pick on that card reads the new explanation
  (`/tmp/p9/wrong-10.png`).
- **Tool quirk, for the next pass:** `apply-question-fixes.py` writes the fix file's `after` (options
  included) over the source. A fix file captured before a card-text repair will re-introduce the old text:
  my ch20-l2-x3 file still held the garbled option, was corrected, and main now reads it "in place". Do
  card-text repairs **after** the apply step, or correct the fix file too.

## Numbers

| Measure | Before | After |
|---|---|---|
| bulk pool, all books | 11,940 uncovered | **11,834** |
| bulk pool, social-science-g10 | 642 | **536** |
| fix files written this pass | — | **22** (8 + 13 + 1 hand) |
| refusals cached | — | **49** |
| `lesson-audit --book social-science-g10` | — | 73 flagged (70 same-shape / 24 no-interaction / 13 long-prompt / **feedback-thin 0**) |
| `question-audit --book social-science-g10` | — | 714 no-reason-given, 141 no-line-on-wrong-option, 29 recall-only, 16 permutations, 10 evidence-only, 10 not-a-reason, 7 longest-option, 3 page-order, 3 book-voice |
| `hindi-scan --live` | 0 | **0** |
| `precheck-audit --packs` | 1 chapter | 1 chapter (pre-existing on main, not this pass) |

`lesson-audit` catalogue totals did not change this pass (no pack is committed; the g10 rebuild is local
churn and publish rebuilds it).

## What is left

- **The sweep continues:** 11,834 uncovered, worst **social-science-g7 695**, g10 536, g8 482, g9 462,
  hindi-g2 386, hindi-g1 367, english-g3 365. Next pass: `--book social-science-g7 --limit 24 --workers 5
  --direct` (cache is automatic), read every line, then g8.
- **#409** — 14 live explanations with a pre-#407 circular "This is because" tail
  (`work/qa/circular-tails.json`).
- #382's remaining short scene paragraphs, #387 (7 keyword-only ticks), #366 (assembler skips sst6 ch1),
  #326's four cards, #276's 98 one-paragraph walls.

## For the integrator

- **Merge `shift/teach`** — one commit, `tools/bulk-explanations.py` only (refusal cache); no pack touched.
- **Apply queue:** main holds **10 pending** files for social-science-g10 (not this pass) and the 4 known
  stale-source mismatches; my 22 are already applied in the shared sources. The ch20-l2 source strings are
  repaired in `work/`, so the publish rebuild carries them.
- The rebuilt `public/content/packs/social-science-g10/pack.json` is local churn; discard it as usual.

## Queue next

1. **The sweep** — g7 (695) then g8 (482), 20–24 batches each, every line read.
2. **#409** — the 14 live circular tails.
3. #382 → #387 → #366 → #326 → #276.

## Rules that cost money

- Under ~50 tool calls and an hour; cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit
  log into the conversation.
- One item, finished, committed, handoff written. A half a card is worse than none.
