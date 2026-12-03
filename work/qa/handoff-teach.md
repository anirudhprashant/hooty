# teach handoff — 3 Dec, pass 2 (#200: the questions `unfair()` was throwing away)

## What this pass was

Queue head: **#200** — `unfair()` in `tools/assemble-pack.py` runs over every activity and silently
discards what it rejects, and a rejected graded question never reaches a child. The old count was 51
chapter-challenge questions, of which 2 had been repaired by hand. Nothing measured the rest.

## What changed

- **Two of the rules were wrong, and the wrong rules were deleting good questions.**
  - `logical` matched inside **chronological**: six sound "put these in chronological order" cards were
    binned for saying exactly the right thing. Now `\blogical\b`.
  - The answer-leak test was a substring test: **`ports` is not given away by `airports`**, and
    social-science-g7 ch19's transport question was killed for it. Now a word-boundary test.
  - Both are one-line changes in `assemble-pack.py`; they apply to the whole catalogue, not just Hindi.
- **`tools/unfair-audit.py`** (new, commit `ee85dbe4`). It lifts `unfair()` out of the assembler with
  `ast`, so the measure cannot drift from the thing that does the dropping. `--json` saves the list,
  `--boss-only` narrows to the chapter challenge, `--show` prints prompt/options/answer, `--apply`
  writes a patch file into every copy of an activity and **re-runs the rule on each patched card**, so a
  repair that does not actually pass prints `STILL UNFAIR` instead of counting as done.
- **44 chapter-challenge questions repaired** in the sources (`work/qa/unfair-fixes.json`):
  - **21 "answer is the longest by far"** — the answer gave itself away by size. Fixed per card, never by
    rule: distractors lengthened into real wrong beliefs where that was honest (science ch9 winnowing now
    offers "Away from the wind, so the husk stays on the tray"), or a bloated answer trimmed to its head
    phrase where the `explanation` already carried the rest (hindi-g10 ch7 "वर्ग-संघर्ष के विरुद्ध चेतना").
    **No fact changed, no answer index moved, no `why` key broken.**
  - **12 "prompt contains the answer"** — the prompt spelled the word it was asking for. Rewritten to keep
    the book's sentence without the giveaway ("The number 73 can be made from seven tens and ___ ones",
    "Roads connect with railway stations, airports and sea ___").
  - **10 "no blank"** — a fillblank with no blank in it, which is an unanswerable card. Given its blank
    ("105 has ___ prime factors, counting repeats"). mathematics-g7 ch14's was a figure reference ("the
    meeting point below XY is called B"): rewritten as the property it tests — every point on the
    perpendicular bisector is at an equal distance from X and Y — with the explanation matching.
  - **1 "no single true order"** — science ch2's "put these in a logical order" where two items are
    parallel, not sequential. Prompt made concrete: "Arrange these from the seed itself to the features of
    the plant it grows into." The other six the rule had flagged were the `chronological` false positives
    and came back untouched.
- **A wrong fact shown to a child, found by playing the card**: hindi-g10 ch6's photo caption said
  "उत्तराखंड में **कौसानी**, वह गाँव जहाँ मंगलेश डबराल का जन्म 1948 में हुआ था" while the chapter and every
  question say **कौफल्पानी**. Caption and alt rewritten to a Uttarakhand hills scene with the birthplace the
  prose actually gives; `grep कौसानी` in the rebuilt pack is 0. Also fixed the fact behind ch8 that had
  stored "तुलसी की माला की एक बड़ी-सी माला" (माला twice) — now the book's own "माथे पर राम-नामी तिलक और
  गले में तुलसी की बड़ी-सी माला रहती थी।"
- **The fillblank that repeated its own answer** (hindi-g10 ch8-boss-a4) is now "भगत के गले में तुलसी की
  बड़ी-सी ______ रहती थी।" → माला, with the explanation quoting the page.

## Numbers

- Source measure: **367 → 279** rows rejected (51 → 44 distinct chapter-challenge questions before repair,
  **0 after**). In the **built** packs: **0 boss rows still rejected** across the 22 rebuilt books.
- `node tools/validate-pack.mjs` → **All good** on all 22 rebuilt packs; `assemble-pack.py` printed no
  `dropping invalid` for any of them.
- `node tools/lesson-audit.mjs` → **1,431** lessons flagged (was 1,437): same-shape 1,137→1,134,
  no-interaction 617→616, feedback-thin 200→198, long-prompt 123→122. Nothing went up.
- Pack counts: **43 books / 546 chapters; lessons identical to HEAD on every rebuilt book**, activities
  +1 to +6 per book (the restored questions), nothing removed.

## What was read (390×844, played, not inferred)

- `hindi-g10-ch6-boss` with `WRONG="जन्म"`: four options of comparable length — कौफल्पानी गाँव में /
  दिल्ली में / भोपाल में / देहरादून शहर में — and a wrong pick answers *"कवि का जन्म उत्तराखंड के कौफल्पानी
  गाँव में हुआ था। पढ़ाई तो देहरादून में हुई, पर जन्म गाँव में हुआ।"* That separates the birthplace from the
  place of study, which is the confusion the old length clue created.
- `mathematics-g7-ch14-boss`: "Every point on the perpendicular bisector of XY is at an ______ distance from
  X and Y" renders, accepts the answer, lesson plays through cleanly to the celebration.
- **The boss cards overflow the phone**: play-lesson reports `+113px` on the mcq and `+285/+491px` on the
  order cards at 390×844. Filed as **#213** for the design lane; not caused by this pass (the same overflow
  appears on order cards I never touched).

## What is left, honestly

1. **#211 (new)** — the same rule still drops **143 distinct graded lesson questions** outside the chapter
   challenge, across 32 books: 95 answer-longest, 22 no blank, 19 prompt-has-answer, 7 no-single-order.
   `tools/unfair-audit.py --json` lists them and the same `--apply` rail repairs them; it is about three
   times this pass's size, so it is the next pass's item.
2. **#192** — 1,338 Class 1-3 third-person strings (269 are app commentary) still the biggest teach job.
3. **#201** — hindi-scan's word layer cannot see a word-internal matra reorder. Instance repaired; the
   checker is the fix lane's file.
4. **#202** — the pretest is order-dependent in the engine; `precheck-audit.py --check` is the content guard.
5. **#206** — 124 explanation-only hindi-g2 fixes still waiting to be applied.
6. Three pre-existing validator drops (mathematics-g5 ch15-l2-a7, g6 ch5-l4-a6, g7 ch11-l3-a6) are still
   printed by the assembler. Not touched this pass, not caused by it.

## How to check this pass

```bash
python3 tools/unfair-audit.py --boss-only          # 0 distinct after repair (44 rows incl. mirrors)
python3 tools/unfair-audit.py --json /tmp/u.json   # 279 rows left, all lesson cards (#211)
SPARKLE_SUBJECT=hindi-g10 python3 tools/assemble-pack.py   # no 'dropping invalid'
node tools/lesson-audit.mjs                        # 1,431 (1,134/616/198/122)
VW=390 VH=844 SHOTS=/tmp/x WRONG="जन्म" node tools/play-lesson.mjs \
  'http://127.0.0.1:8127/#/lesson/hindi-g10/hindi-g10-ch6-boss'
```

Tool commit `ee85dbe4` on `shift/teach`; sources, register and this file go to the private work repo with
`bash tools/backup-work.sh`. Nothing pushed, nothing published, nothing merged into main. The rebuilt
`public/content/packs/*` and `public/content/index.json` are left dirty in the worktree on purpose — they
are build artefacts the integrator's publish regenerates.
