# teach handoff — 17 Dec, pass 20 (#480 fixed: the resource curse and India are now taught on the lesson page)

*Earlier passes (#387 pass 19, #496 pass 18, #468 pass 16, #445 pass 15, #426 pass 14, #423/#424 pass 13, #407 pass 8,
#386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8 ch03,
#326, #313, #269, #275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

Queue head **#480** — `social-science-g8-ch1-l4-a8` asked about the "resource curse" and India while the lesson page
carried only facts 4.1–4.9. The facts were in `work/social-science-g8/ch01/facts.json` (4.10, 4.11, 4.12, pages 10–11:
the textbook's "The 'Paradox of Plenty'" section and the "Nature does not pay attention to political boundaries"
sentence), but the lesson's concept card stopped at Wootz steel, so a child could not answer a8, a9 or the deep
think/tests from what they read. This was a missing teaching card, not a bad question: the page was missing a third
of its own material.

## What changed (2 source files + rebuilt pack)

- `work/social-science-g8/ch01/ship/4.json`:
  - new concept card **`ch1-l4-a7` "The Paradox of Plenty"** (body 466 chars, src pp. 10–11), in the page's own
    words: "Nature does not pay attention to political boundaries. This leads to tensions about sharing natural
    resources across states and countries. Having abundant natural resources does not guarantee prosperity:
    economists call this the natural resource curse, or the paradox of plenty. Having plenty of natural resources
    does not automatically mean that a country is rich. India has generally avoided this curse by investing in the
    development of resource-based industries." Three `keyPoints` from the same page (boundaries / plenty is not
    automatic riches / India's resource-based industries).
  - **`a8` rewritten** into a fair MCQ: "Which statement about the natural resource curse is correct?" — correct
    option "Plenty of natural resources does not automatically mean that a country is rich."; distractors
    "always makes a country rich", "always makes a country poor" and "Every region rich in natural resources
    experiences slower growth" (the page's *some* → *every* trap); all three wrong options carry a `why` line and
    the explanation gives the reason (economies may fail to develop industries that convert the resources into
    products of higher value).
  - new **`a10` matchpairs** "Match each idea about natural resources with what it means." — 4 pairs
    (political boundaries / natural resource curse / paradox of plenty / India), card-level explanation in the
    page's words. Matchpairs, not mcq, so the lesson's mcq share does not cross the audit's >70% flag (see below).
- `work/social-science-g8/ch01/reading.json` (lesson 4 hook): "Why can **unevenly spread** natural resources make
  some communities flourish while others face difficult choices?" — the new card a7 shares "natural resources"
  with the hook, so `checkpoint_text.choose` would otherwise reveal a7's "This leads to tensions about sharing
  natural resources…" sentence for a question about flourishing vs difficult choices. With "unevenly spread" the
  a1 paragraph scores 4 against a7's 2 and the reveal stays the a1 sentence.
- Rebuilt `social-science-g8` (`SPARKLE_SUBJECT=social-science-g8 python3 tools/assemble-pack.py`); the pack is a
  build artefact and is not committed. Diff vs main: only `ch1-l4` and `ch1-boss` — boss-a9's anchor now points at
  a7 instead of an unrelated ch1-l2 card; every other lesson is byte-identical.

## Verified

- `validate-pack.mjs`: **All good**; no dropped activities in the build output.
- `lesson-audit.mjs`: lane **1,091** (904 same-shape / 618 no-interaction / 119 long-prompt / 66 feedback-thin,
  no-checkpoint 0) = main 1,091 (measured against the pre-change pack in the same worktree). `--book
  social-science-g8`: **47 flagged = main 47**; ch1-l4 is 7 of 10 questions mcq = 70%, not flagged.
- `checkpoint-match.py --check`: **3,103 / 2,974 words + 129 section / no-answer 0 / echo 0 / echo-prompt 9 /
  reveal-ahead 12 / restatement 1** — unchanged from main.
- `question-audit.py --book social-science-g8`: **453 no-reason-given (was 454)**, all other fault counts
  unchanged — a8's explanation now gives a reason.
- Played `social-science-g8-ch1-l4` at 390×844: 22 steps, 10/10, 100%, celebrated (clean again after the
  keyPoints edit). With `REVEAL="unevenly spread"`: checkpoint reveals "Natural resources are spread unevenly
  across the planet and within countries." + the 3 a1 ticks, Next bottom 756 vs 844. With `WRONG="Which statement
  about the natural resource curse"` on a8: pick "Every region rich in natural resources experiences slower
  growth." → `Not quite` / "The page says some regions rich in natural resources can experience slower growth,
  not that every one does."; retry "Plenty … always makes a country poor." → "The page says slower growth can
  happen in some resource-rich regions, but it does not say plenty always makes a country poor."; the follow-up
  is the page's truefalse "Plenty of natural resources automatically makes a country rich." (boss-a9) — a
  different question on the same concept.
- Looked at the 390×844 PNGs: a7 "The Paradox of Plenty" — title, body, Remember points and Next visible (the
  bubble scrolls with a fade exactly as a1's 454-char body does; a7 is 466); a10 match card — all four pairs
  readable, no clipping; a8 wrong-answer sheet — why line and "Try again" visible.
- Recall cap: a10 (matchpairs, value 2.5) + the improved a8 (3.0) leaves keep_best with six written cards
  (a8, a6, a10, a5, a2, a4); **a9 (truefalse) is trimmed** (as a3 already was). The political-boundary fact is
  still taught on a7, matched by a10's first pair, and tested by deep d3.

## For the integrator

- Merge `shift/teach` (handoff commit only). The two source edits are in shared
  `work/social-science-g8/ch01/ship/4.json` and `work/social-science-g8/ch01/reading.json`; publish re-assembles
  the book.
- Check live: `social-science-g8-ch1-l4` shows two concept cards (a1 "Resources Shape Our World", a7 "The Paradox
  of Plenty"), the checkpoint reveals the uneven-spread sentence, a8 asks "Which statement about the natural
  resource curse is correct?", a10 matchpairs appears, and boss-a9's anchor is `ch1-l4-a7`.
- Register: **#480 fixed** (commit + evidence recorded).

## What is next

Queue: **#16 → #22**. Also open: #511 (310 instruction-style checkpoint ticks, needs a read), #28 (in-lesson
cards have no per-option why), #5 (maths-g9 thin feedbacks), #3/#14/#36/#58 (Kannada/text repair), #352's
remaining English narration reveals. Observation: `fact-coverage.py --book social-science-g8` reports 41 flagged
lessons / 57 unanswerable and **did not include ch1-l4** — a8's claim shared enough words with a1 to pass its
word-overlap cover test. That class (question tests a fact the concept body never reaches) is likely larger than
the tool shows.

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
