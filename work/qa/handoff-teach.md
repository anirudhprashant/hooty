# teach handoff — 13 Dec, pass 8 (#407 closed: the bulk-reason gate refuses circular reasons)

*Earlier passes (#386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band,
#335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

The queue head after pass 7: tighten `tools/bulk-explanations.py`'s second read (#407) before trusting it
with volume. I checked the job's named Devanagari item first: `hindi-scan.py --live` reads **0 lessons** and
`hindi-g5-ch1-l3` carries “वहाँ दूसरी दुनिया के लिए” whole, so that item is already closed.

## #407: what changed (`cf1a586d`, two tools)

- **Writer prompt**: a reason is not the answer said again; skip a question whose page gives no mechanism;
  for an assertion-reason choice, say what actually happens instead of quoting A or R.
- **`CHECK_PROMPT` rule 1**: sentence 2 must add a cause, mechanism or consequence **not already in the
  right answer, the question or sentence 1** — with the two shipped circular lines as named failures — plus
  rule 5 for A/R cards and “when unsure, fail it”.
- **`acceptable()`**: refuses the exact “X. This is because X.” copy (token equality across the connective)
  and any four-word phrase repeated verbatim. The old any-word-three-times rule is replaced: read line by
  line, it was killing good reasons that must name the answer's key noun in both sentences (7 of 8 refusals
  in the first sample named a real mechanism).
- **`needs_reason()`**: `-rN` assertion-reason cards (**506** across the catalogue) are no longer offered;
  their “right answer” is a verdict on A and R, so the two-sentence shape comes out quoting them. They stay
  for #171/#397's own pass.
- **New `tools/bulk-gate-selftest.py`** pins all of it without a model call.

## Numbers

| Measure | before | after |
|---|---|---|
| `bulk-gate-selftest.py` | — | **PASS**: 3/3 mechanism lines accepted, exact copy refused, honest line accepted, A/R skipped, ordinary card offered |
| the two 13 Dec offenders | both passed the second read | **both refused** (“repeats question and answer”; “word-for-word circular reason”) |
| fresh sample, social-science-g10 (14 questions, 2 batches) | 3 written / 8 refused under the first edit | **5 written / 6 refused**; 4 of the 5 name a page mechanism |
| refusal reasons in that sample | 7 of 8 were `repeats-itself` | **all 6 `failed-the-second-read`** |
| the 5 fixes in main's queue | — | `apply-question-fixes.py social-science-g10 --dry` → **would apply 5, needs source 0** |
| assertion-reason cards offered | 506 | **0** |
| `hindi-scan --live` | 0 | **0** |
| `lesson-audit` (43 books) | 1,074 | **1,074** (no pack changed this pass) |

## What I read

- **All 8 refusals of the first sample, line by line.** Six named a mechanism a child can use (“If their
  goods fail to match international market quality… exports bring foreign exchange”), so the 3-count was
  the wrong bar and was replaced; the judge now makes that call.
- **All 5 lines the tightened gate wrote, line by line.** Kept all five. Four name a mechanism from the
  page (unpaid longer hours, political power protecting from discrimination, matching quality for export
  trade, the one-crore ceiling defining the class). `ch20-l1-x3` is borderline but adds the stereotype
  basis and the unrecognised-work fact, better than the line it replaces.
- **The judge is strict, not perfect.** In this sample it refused two plausible lines (parents spending
  more on sons; aluminium smelting needing regular power) and passed the borderline x3. That is judge
  variance to watch, not a gate to loosen.

## What is left

- **The volume sweep is unblocked but unproven at scale.** `--book social-science-g10 --limit 2` is the
  measured shape; a whole book is ~70 batches. The pool is **12,610 uncovered cards** across 43 books (the
  tool's selector), worst social-science-g10 777, g7 720, g8 536, g9 517, science-g8 427, hindi-g2 386.
- **14 live explanations still carry a pre-#407 circular tail** where the “This is because” clause adds no
  content word (`social-science-g10-ch22-l4-a6`, `hindi-g2-ch13-l4-a2`, `english-g2-ch5-l4-a7`, …); the
  full list is `work/qa/circular-tails.json`, filed as **#409**.
- #382's short pure-setter paragraphs (science-g6 ch3-l6, ch11-l5, sst ch12-l1, english-g2 ch2-l6), #387
  (7 keyword-only ticks), #366 (assembler skips sst6 ch1), #326's four cards, #276's 98 one-paragraph walls.

## For the integrator

- Merge `shift/teach` (`cf1a586d`: `tools/bulk-explanations.py` + `tools/bulk-gate-selftest.py`). Tools
  only; no source and no pack touched.
- **Apply queue:** 5 new files in `work/qa/question-fixes/social-science-g10/` (already copied into main):
  `ch20-l1-x1`, `ch20-l1-x3`, `ch20-l3-x2`, `ch6-l1-x1`, `ch6-l2-x1`; dry run says **would apply 5, needs
  source 0**. The critic should check two of them live next pass.
- The tightened gate refuses 7 of the 10 bulk lines that shipped on 13 Dec. That is the new bar working,
  not a regression; do not file those as defects.
- After applying, those five cards lose their `no-reason-given` flag, so `question-audit` should drop by 5.

## Queue next

1. **The sweep** — start with social-science-g10, 10–20 batches, read every line, then the other worst books.
2. **#409** — the 14 live circular tails (`work/qa/circular-tails.json`).
3. **#382's remaining short scene paragraphs**.
4. **#387** — the seven keyword-only checkpoint ticks.
5. **#366** — sst6 chapter 1's hand-assembled skip, then **#326**'s four cards and **#276**'s walls.
