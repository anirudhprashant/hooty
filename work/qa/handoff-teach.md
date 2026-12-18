# teach handoff — 18 Dec, pass 22 (#483: the recall cap keeps a mixed set — same-shape 1,064 → 597, 449 lessons fixed)

*Earlier passes (#16 pass 21, #480 pass 20, #387 pass 19, #496 pass 18, #468 pass 16, #445 pass 15, #426 pass 14, #423/#424 pass 13,
#407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8
ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

Queue head **#483** — the recall cap (`keep_best()` in `tools/assemble-pack.py`) started preferring mcq once the
distractor-why sweep filled their `why` lines: a fully explained mcq is worth +2.0 in `card_value`, above every
true/false, so the six kept recall cards became 3 mcq of 6 and — with the deep block (5-6 mcq, not cap-controlled)
in front of them — the lesson's practice set read 8-9 of 11-12 mcq, over the 70% `same-shape-practice` line.

## What changed

- **`tools/assemble-pack.py`, `keep_best()`** (teach-owned), commit `2ff26c70`. A per-type ceiling:
  `type_cap = max(2, cap // 3)` → 2 of the six recall slots while another kind is still in the pool. Applied
  while filling the six (`roomy = [i for i in pool if types.get(t) < type_cap]; if roomy: pool = roomy`); the
  ceiling is skipped only when nothing else is left to fill a slot, so a set still reaches six. The true/false
  hard limit of two stays and the half-point new-type nudge stays inside the ceiling. No new card was written;
  a different (often weaker-valued) card from the lesson's own recall pool takes the slot.
- **No source edits.** The source questions are unchanged; the change is which six of the lesson's own recall
  cards survive the cap. Packs and `public/content/index.json` rebuilt for measurement then reverted (build artefacts).

## Numbers (same sources, all 44 books rebuilt, old vs new `keep_best`)

| Measure | old | new |
|---|---|---|
| `lesson-audit.mjs` flags (whole site) | 1,217 (1,064 same-shape / 618 no-interaction / 119 long-prompt / 33 feedback-thin) | **768** (597 / 618 / 118 / 33) |
| same-shape-practice | 1,064 (539 non-exam + 525 exam) | **597** (74 non-exam + 523 exam) |
| lessons fixed / newly flagged | — | **449 fixed, 0 new** |
| `question-audit.py` faults | 14,110 (no-reason-given 10,414; no-line 1,707) | **13,435** (9,860; 1,683) |
| `option-tone-audit.py` | 4,812 leak / 24,702 MCQs | **4,665** / 23,567 |
| lessons / chapters / books | 3,632 / 548 / 44 | 3,632 / 548 / 44 (unchanged) |
| `validate-pack.mjs` | All good | All good |
| `quality-gate.py` (against live baseline) | — | 39,280 questions, no class worse |
| `pack-counts.py --check` | — | 44 books, 3,632 lessons, none smaller |
| `checkpoint-match.py --check` | 3,103 / no-answer 0 / echo 0 / reveal-ahead 14 | unchanged |

- Published live before this pass (build `397f6556`, 17 Dec 23:44Z): lesson flags **1,172** (same-shape **1,011**),
  question faults 14,365. The old-code rebuild on today's sources reads 1,217 — the gap is source edits since
  that publish (critic passes), not this change.
- **What is left:** the 74 non-exam same-shape lessons are pool-limited: the lesson's own ship set has no further
  non-mcq card to swap in (e.g. `class6-science science-ch1-l1`: recall candidates are 3 mcq, 2 tf, 1 fillblank,
  and the fillblank is lint-dropped; `social-science-g7 9`, `social-science-g9 7`, `english-g9 5` top the rest).
  Fixing them needs a new non-mcq card written at source, not an assembler change.
- The 523 exam lessons are all-mcq by construction ("Test practice") and stay flagged — a separate question for
  the audit's owner, not this cap.

## Verified / seen

- Rebuilt **all 44 books** twice from the same sources (old `keep_best`, then new) and ran `lesson-audit.mjs`
  (`--json` both): 1,217 → 768; set comparison: 449 fixed, 0 newly flagged. Then rebuilt all 44 with the new code
  and re-ran `question-audit`, `option-tone-audit`, `quality-gate` (copied main's baseline temporarily, removed),
  `pack-counts --check` (same), `checkpoint-match --check` (unchanged), `validate-pack` (All good).
- Played `science-g10-ch8-l2` at 390×844 (server 8127): **24 steps, 12/12 (100%), celebrated**; recall set is now
  `fillblank a4, mcq a5, matchpairs a7, truefalse a6, mcq a8, truefalse a9` (2 mcq + 2 tf + 1 fillblank + 1 match;
  was 3 mcq/1 tf), deep a1.. — 8 of 12 mcq (66.7%, was 9 of 12).
  With `WRONG="A child has all the basic human features"` on a5: wrong pick → "Not quite" +
  "Both parents contribute traits; heredity is not one-sided." + the heredity explanation; sheet whole.
- Looked at `/tmp/teach483/wrong-13.png` (390×844): question, all four options, crossed-out pick and the feedback
  sheet read cleanly, nothing clipped.
- `py_compile` clean; the diff is 16 insertions / 5 deletions in `keep_best()` only.

## For the integrator

- Merge `shift/teach` (`2ff26c70`: `tools/assemble-pack.py` + this handoff). No source JSON changed; publish
  re-assembles every book with the new cap and the 768 should appear in the ledger.
- Check live after publish: `lesson-audit.mjs` whole site reads **768 flags / 597 same-shape** (was 1,172 / 1,011);
  `science-g10-ch8-l2` recall is a4 fillblank, a5 mcq, a7 matchpairs, a6 truefalse, a8 mcq, a9 truefalse (a2 mcq
  is trimmed; total 8 of 12 mcq); `social-science-g10` same-shape 49 → ~4 (`lesson-audit --book`).
- Register: **#483 fixed** (`2ff26c70`, evidence in the register). #16 stays open (next book social-science-g10
  409 leak), #22 next.

## What is next

- **#16 next book**: `tools/tone-repair.py social-science-g10` (409 leak, 37% — worst book left), then
  social-science-g8 287, class6-sst 279, social-science-g9 271. #22 (english-g10 51 answer-is-longest) after.
- The 74 pool-limited same-shape lessons need one new non-mcq card each at source (a tf/fillblank/matchpairs
  that the page supports) before the cap can pick them — worth a small item once the bigger classes are down.
- Exam lessons' same-shape flag (523) belongs to the audit's owner: an -exam is all mcq on purpose.

## Rules that cost money

- Under ~50 tool calls: this pass came in around 45, most of them one-time measurements; the rebuild loop for
  all 44 books is ~75 s and deterministic (`SPARKLE_SUBJECT=<key> python3 tools/assemble-pack.py`), so measure
  the whole catalogue by rebuilding, not by sampling.
- Old-vs-new comparison needs the same source state: stash the one file, rebuild, audit, pop, rebuild, audit —
  never compare against the last published pack while other lanes share `work/`.
