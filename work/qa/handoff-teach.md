# teach handoff — 13 Dec, pass 6 (#382: a checkpoint never reveals scenery as the answer)

*Earlier passes (#388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8 ch03,
#326, #313, #269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

**#382**, reopened by the last pass: `mathematics-g6 ch7-l4`'s checkpoint asked "How do you compare a
fraction with one whole?" and revealed *"Imagine meeting fractions during this tour. You may wonder how
each compares with one whole unit."* — the passage's narrative opener. It shares the hook's words word
for word, so the old checker passed it. 33 checkpoints catalogue-wide revealed a sentence containing
"Imagine"; a dozen of them were pure scene-setting, not answers.

The last pass's note named the lever: `_trim`'s first pick was raw `overlap`, and ties went to the
earliest sentence. I measured that lever first (see "What I rejected"). Raw `_answer_score` as the
first pick moved **395** reveals, including good ones to off-topic ones ("Materials are the things used
to make objects" answering a question about rain). Too blunt.

## What changed

`tools/checkpoint_text.py`, one rule: **a scene-setter cannot answer a question.** A sentence that
invites the child to imagine/wonder/picture announces the topic; it states nothing the page can be
asked to prove. `is_scene()` covers the imperative invitation (Imagine / Now imagine / Suppose /
Picture / Let us / Let's, plus Hindi कल्पना, सोचिए, मान लीजिए and Kannada ಮನಸ್ಸಿನಲ್ಲಿ) and the
second-person version ("You may wonder how each compares…", "You open your atlas and wonder…"). A
statement about the text ("The speaker imagines joining the hawker") is not an invitation and stays.

Used in four places, each a no-op unless it fires:

1. **`choose`** skips a candidate paragraph whose statements are *all* scene-setters — a pure-setup
   paragraph cannot win a tie on topic words any more.
2. **`_trim`** re-picks the best non-scene sentence when the overlap pick is a scene-setter, keeping
   the question's words as the anchor (this is the math ch7-l4 case).
3. **`_answer_score`** returns −9 for a scene, so `_best_idx` never trades a statement for an invitation.
4. **`_finish`** never tops the tick list up with a scene-setter: ticking one teaches that announcing
   the topic is part of the answer.

This is a tools-only change; no chapter source and no pack was edited.

## Numbers

| Measure | before | after |
|---|---|---|
| checkpoints re-ran through `choose()` (all packs) | 3,097 | 3,097 |
| reveals changed | — | **16** (0.5%) |
| reveals containing "Imagine" | 33 | **18** (15 that were only scenery now carry a statement) |
| point lists changed | — | **28** (the scene sentence became the next real statement) |
| `checkpoint-match` on the re-run set | no-answer 0, echo 0, echo-prompt 9, restatement 1 | **identical: no-answer 0, echo 0, echo-prompt 9, restatement 1** |
| `checkpoint-match --check --book mathematics-g6` (rebuilt) | 58, no-answer 0, echo 0 | **58, no-answer 0, echo 0**, echo-prompt 1, reveal-ahead 0 |
| `checkpoint-match --check --book class6-sst` (rebuilt) | 84, no-answer 0, echo 0 | **84, no-answer 0, echo 0**, echo-prompt 1, reveal-ahead 0 |
| `lesson-audit --book mathematics-g6` | 14 flags (12 no-interaction / 9 same-shape / 2 long-prompt) | **14 flags, identical** |
| `validate-pack` mathematics-g6 / class6-sst | All good | **All good** (pre-existing boss/difficulty warnings only) |
| reveal-ahead among the 16 changed cards | — | **0** |

The 16 changed cards: math-g6 ch6-l1, ch7-l4, ch7-l6; class6-sst ch2-l4, ch3-l1, ch5-l6, ch6-l2,
ch8-l1, ch11-l2, ch12-l3; science-g6 ch1-l4, ch10-l2, ch12-l3; english-g2 ch1-l6, english-g3 ch7-l1,
mathematics-g1 ch8-l6. Each moved from a scene-setter to a statement from the same page.

## What I looked at (390×844, local server 8127)

- **`mathematics-g6-ch7-l4`**, 37 steps, 10/10, celebrated. The checkpoint now reads
  *"If the numerator is smaller than the denominator, the fraction is smaller than one unit."* with
  ticks *"Smaller numerators show fractions smaller than one unit."* / *"If the numerator is larger
  than the denominator, the fraction is greater than one unit."* — together the reveal and ticks answer
  both halves of "compare with one whole". Next bottom 679/844, nothing clipped.
- **`class6-sst-ch11-l2`**, played clean. The checkpoint now reads *"The Gram Panchayat is the level
  closest to village people. The Gram Sabha chooses its members."* with three ticks (Panchayat closest,
  Sabha chooses, Secretary/Patwari records). Next bottom 732/844, all three ticks readable.
- Both PNGs read as a child would at phone size; the reveal panel and the tick list fit.

## What is left, honestly

- **Short pure-setter paragraphs still keep their opener.** `_trim` only splits a paragraph over 130
  characters, so a reveal like `science-g6 ch3-l6` ("Imagine you begin a school lesson… You look at
  its foods and wonder what your body needs.") stays whole: its only non-scene sentence shares no word
  with the hook. The same shape remains on a handful of cards (science-g6 ch3-l1, ch11-l5, sst ch12-l1,
  english-g2 ch2-l6). The next lever is to let a short paragraph shed a scene sentence when the card's
  own statement is available — carefully, because "Imagine a wire… The wire feels a push" needs its
  scene for the pronoun. Do not widen `is_scene` to "contains wonder" without re-running the 3,097.
- **The 16 moved cards are visible changes** and should be re-read on the live site after publish.
- Then **#386** (hook after the concept/checkpoint/sim on 20 lessons), **#387** (7 keyword-only ticks),
  **#366** (`assemble-pack.py` skips sst6 ch1), **#326**'s four cards, **#276**'s 98 single-paragraph
  walls (class6-science 14 first).

## For the integrator

- **Merge `shift/teach`** (the rule commit plus this handoff). No chapter source changed, so nothing
  extra is needed from the private repo this pass.
- The publish rebuilds every pack from source, so **every checkpoint is regenerated with the new rule**;
  the 16 changes above are what will move. After publish, verify two live cards:
  `mathematics-g6-ch7-l4` (reveal must read the numerator/denominator sentence) and
  `class6-sst-ch11-l2` (Gram Panchayat).
- `lesson-audit` totals cannot move on this change (it measures no-checkpoint, not reveal text); the
  no-checkpoint 0 must stay.

## Queue next

1. **#382's remaining short scene paragraphs** — the cards named above; decide the short-paragraph rule.
2. **#386** — the hook card lands after the concept, checkpoint and sim on 20 lessons; assembler ordering.
3. **#387** — seven checkpoints tick a sentence that only names the lesson's keyword.
4. **#366** — sst6 chapter 1 is hand-assembled and skipped by the assembler; needs its own rebuild-and-diff pass.
5. **#276** — remaining 98 walls, class6-science 14 first (`python3 tools/split-concepts.py --list 10`).
6. **#326** re-test live once its rule is published.
