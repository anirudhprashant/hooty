# teach handoff — 5 Dec, pass 2 (#240 the reader-avatar cards, and #248)

## What this pass was

Queue: **#240** (the 336 Class 1-3 strings that still talk about "a child") and **#248** the integrator
named as teach's first item (`mathematics-g8-ch2-l6-d4` listed its own answer in the stem). Both are
finished and measured; the rest of #240 is closed as by-design with reasons, not left vague.

## What changed

- **#240, the reader-avatar cards.** The cards where the child IS the solver had been held only because
  the card also mentioned other children ("children" is a cast word, so the whole card was held).
  `mathematics-g1 ch1 l5 c4/c8/c9/c10` (the train position problems) and `mathematics-g2 ch9 l6 c2` now
  say **you** in the prompt, the hint, the steps and the generated template:
  "In the train, 2 children are before you. What position are you in?" and
  "There are 2 children before you. Counting them and you gives position 3." ("Adding the child
  themself gives position 4" is gone). Answers and `gen` formulas untouched (`b+1`, `n-a-1`, `b+a+1`).
- Two smaller incoherences of the same family: `mathematics-g2 ch2 l4 a5` asked about "the child who is
  guessing" and hinted "This covers **your** eyes" (now "This covers the eyes"), and `english-g3 ch4
  l3 a4` answered a question about the poem's child as "you" (now "In the poem, the child goes out into
  the garden to play"). That card **never ships** — see #249.
- **`tools/person-voice.py --check` now refuses a card whose prompt is third person while its
  explanation, hint or steps say "you"** (a card that swaps the person mid-answer loses a young reader).
  It found exactly 5 cards; all are fixed. Tested both ways: a synthetic third-person-prompt card with a
  "you" explanation is flagged, the clean version is not.
- **#248.** `mathematics-g8-ch2-l6-d4` said "The text gives 10⁵, 10⁷, 10⁹, and 10⁶. Which power is not
  among its names?" — the answer was printed in the stem, so a child answered by scanning, not by
  reading. It now asks the pattern: "The Lalitavistara … names odd powers of ten up to 10⁵³. Which of
  these powers of ten would appear in its list?" (10¹¹ / 10⁶ / 10¹⁴ / 10²⁰, answer 10¹¹, a why line per
  option). The lesson's concept card now teaches the fact in the book's words ("names odd powers of ten
  up to 10⁵³"); `fact-coverage --book mathematics-g8` no longer flags ch2-l6.

## Numbers

- Child-referencing strings in the seven Class 1-3 packs **336 → 309** (per book: english-g1 13,
  english-g2 106, english-g3 55, mathematics-g1 78→54, mathematics-g2 39→37, mathematics-g3 38,
  the-world-around-us-g3 6). 27 strings in 6 cards; 3 more converted by the tool (`english-g3 ch04
  ship/2`, `ch07 deep`).
- `person-voice --reader --dry` **0 rewritten** (idempotent, exit 0); `person-voice --check`
  **0 mixed or ungrammatical, 0 coherence faults**.
- `lesson-audit` **1,429** — unchanged (1,139 same-shape / 617 no-interaction / **191** feedback-thin /
  122 long-prompt). The brief's gate was 1,437; nothing rose. `precheck-audit --packs` **0**.
- Four books rebuilt (`mathematics-g1`, `mathematics-g2`, `english-g3`, `mathematics-g8`),
  `validate-pack` **All good** on each; no `dropping invalid` line on any of them.
- `fact-coverage --book mathematics-g8` lost its ch2-l6 row; three older rows remain (ch3-l1-a8,
  ch3-l3-a5, ch6-l4-a2) — pre-existing, not touched.

## What was read (390×844, played)

- `mathematics-g1-ch1-l5-c4`: "In the train, 2 children are before you. What position are you in?",
  answered 3, sheet reads "There are 2 children before you. Counting them and you gives position 3.
  The answer is 3." Nothing clipped. Lesson played 44 steps, celebrated.
- `mathematics-g2-ch9-l6-c2`: "You follow 4 right directions and 2 straight directions. Then danger is
  said. How many directions have you followed?" — the prompt no longer repeats the game's rule twice.
  The card's fold probe improved but is not clean: **143 → 47 px over at the question, 313 → 217 at the
  answer**; the same lesson's worked card is +218 and its checkpoint +167. Those are not this pass's
  edits, so they are filed as **#250** (design lane) with the measured px.
- `mathematics-g8-ch2-l6` at 390: the concept card reads "… The Lalitavistara, a Buddhist treatise from
  the first century BCE, names odd powers of ten up to 10⁵³. The text also connects these ideas with the
  Chola dynasty period." The new d4 renders as written; lesson 36 steps, 11/13 (the walker's own guesses
  miss two), celebrated.

## What is left, honestly

- **#240 is closed as by-design for the tail.** The remaining 309 strings are a story child, a poem's
  child, "A child says '…'. Why is this claim wrong?" misconception foils, quoted book text, glossary
  definitions and picture captions ("A child sorts colourful wooden blocks") that describe the image,
  not the reader. Converting those would rename the person a question is about. The tool's guards and
  the new coherence check keep them honest; `--reader --dry` stays 0.
- **#249 filed:** `english-g3 ch4 l3 a4` is written but never reaches a child. The rebuilt pack
  `english-g3-ch4-l3` has a1,a2,a3,a5,a6,a7,a9; the assembler's lint reported 2 drops for the book
  (`answer is the longest by far` 1, `repeated in this lesson` 1) and names no card, so a written
  question is silently missing. Needs the lint to print the card id.
- **#250 filed:** the fold overflow above, which belongs to the design lane's card height.

## How to check this pass

```bash
python3 tools/person-voice.py --reader --dry     # 0 rewritten, exit 0
python3 tools/person-voice.py --check            # 0 mixed, 0 coherence faults
node tools/lesson-audit.mjs --json /tmp/la.json  # 1,429
python3 tools/fact-coverage.py --book mathematics-g8   # no ch2-l6 row
VW=390 VH=844 SHOTS=/tmp/x TARGET="-d4" \
  node tools/play-lesson.mjs 'http://127.0.0.1:8129/#/lesson/mathematics-g8/mathematics-g8-ch2-l6'
```

Tool commit **`ef21a920`** on `shift/teach`; the chapter sources, the register and this handoff go to
the private work repo with `bash tools/backup-work.sh`. Nothing pushed, nothing published. The rebuilt
`public/content/packs/*` are left dirty on purpose — build artefacts the publish regenerates.

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
- The 8127 dev server belongs to the design lane; this lane played on 8129.
