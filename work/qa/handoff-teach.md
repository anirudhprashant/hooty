# teach handoff — 17 Dec, pass 18 (#496 fixed: the 3 non-answering checkpoints, and the tour-line class rule)

*Earlier passes (#468 pass 16, #445 pass 15, #426 pass 14, #423/#424 pass 13, #407 pass 8, #386 pass 7,
#382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269,
#275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

Queue head **#496** — 3 of the 4 checkpoints the verify lane read on 16 Dec revealed a sentence that did not
answer its question (`hindi-g6-ch2-l2`, `mathematics-g9-ch1-l1`, `science-g10-ch1-l1`), the #352/#326 family.
The causes were different and each is fixed at the class level plus two hook rewrites:

- **`hindi-g6-ch2-l2`** — the reading passage opens with second-person tour narration ("इस कहानी में तुम्हें
  सफलता का रास्ता दिखेगा।") which shares 2 words with the hook ("सफलता", "रास्ता") and beat the concept's
  answering line ("लगन, साधना और खेल भावना … मंत्र थे।") which shares 1. `tools/checkpoint_text.py` gained
  `is_tour()` / `SCENE_TOUR` for the passage generator's tour lines ("इस कहानी/पाठ/… में तुम्हें … दिखेगा",
  "अब तुम … पर हो", "तुम्हें अब … दिखेगी", "यहाँ तुम … पहुँचोगे", "यही सुनावट तुम्हें …", "यह समझो कि …"):
  an anchor on a tour line moves to the sentence it introduces when that sentence shares ≥1 content word
  with the question, and a reveal anchored on a real statement now skips scene/tour lines on both sides
  when it grows its neighbours (so "Imagine…" + "You look at…" no longer pad a reveal).
- **`mathematics-g9-ch1-l1`** — the hook "How did ancient people give exact places a number?" matched the
  definition sentence "It uses numbers to show exact physical positions." (2 words) over the page's own
  answer "Ancient streets ran North–South and East–West, about 10 metres apart. Merchants counted units to
  find shops." (1 word). Hook rewritten in `work/mathematics-g9/ch01/reading.json` to the page's own
  question: **"How did merchants in ancient cities find their way to a shop?"** — the reveal is now the
  streets + merchants sentences (111 chars).
- **`science-g10-ch1-l1`** — the hook asked "Why does milk left out on a summer day smell different by
  evening?"; the page never says why (NCERT ch1 only lists milk as a change situation — checked the PDF).
  Hook rewritten in `work/science-g10/ch01/reading.json` to **"What do we call a chemical change?"** — the
  reveal is "When such a chemical change happens, we say a chemical reaction has taken place."

## What changed

- `tools/checkpoint_text.py` (+35 lines): `SCENE_TOUR`, `is_tour()`, the tour-anchor shift and the
  scene/tour skip while growing; a reveal that is itself a scene/tour line is left as it was.
- `work/science-g10/ch01/reading.json` lesson 1 hook; `work/mathematics-g9/ch01/reading.json` lesson 1 hook.
- Rebuilt `science-g10`, `mathematics-g9`, `hindi-g6` in the lane worktree (`SPARKLE_SUBJECT=<b> python3
  tools/assemble-pack.py`; no new drops, activity counts 1,394 / 1,833 / 1,357 = main). `validate-pack` All
  good on all three.

## Verified

- `choose()` over all **3,103 lessons** old vs new: **17 reveals change** — the 3 named above plus 14 more
  the rule improves (class6-science ch6-l4/l5, ch12-l3; class6-sst ch1-l3; english-g6 ch5-l4; hindi-g1
  ch2-l5/ch7-l5/ch8-l4/ch8-l5/ch9-l5/ch11-l2; hindi-g2 ch18-l4; mathematics-g6 ch2-l2; science-g10
  ch12-l5 — each drops an "Imagine…"/tour opener and keeps the statement). None of the 17 loses the word
  link to its question (`checkpoint-match` conditions), echo 0.
- `python3 tools/checkpoint-match.py --check` on the lane: **3,103 / answered 2,974 words + 129 section /
  no-answer 0 / echo 0 / echo-prompt 9 / reveal-ahead 12 / restatement 1** (main: 14 reveal-ahead; the two
  that leave are mathematics-g9 source drift, not this change). First hook wording ("When a chemical change
  happens…") made `science-g10-ch1-l1` echo-prompt 10; reworded to "What do we call a chemical change?" →
  9 again.
- `node tools/lesson-audit.mjs`: lane **1,091** (893 same-shape / 618 no-interaction / 120 long-prompt /
  79 feedback-thin); main is **1,089**. The +2 same-shape are `mathematics-g9-ch3-l6` and `-ch6-l3`, from
  pending source edits in the shared `work/mathematics-g9` (ship files 18:45Z, not this pass) — the #483
  ensure mechanism; the rebuilt pack also carries 24 lessons of that pending drift (cannot be avoided when
  rebuilding mathematics-g9).
- Played at 390×844 with `REVEAL=`: `science-g10-ch1-l1` 27 steps 11/11 100% — reveal "When such a chemical
  change happens, we say a chemical reaction has taken place.", Next bottom 702 vs 844;
  `mathematics-g9-ch1-l1` 42 steps 13/14 93% — reveal "Ancient streets ran North–South and East–West, about
  10 metres apart. Merchants counted units to find shops.", Next bottom 756 vs 844; `hindi-g6-ch2-l2` 25
  steps 10/10 100% — reveal "सफलता का कोई गुरु-मंत्र नहीं है। लगन, साधना और खेल भावना सफलता के बड़े मंत्र
  माने गए हैं।", Next bottom 629 vs 844. Screenshots `/tmp/teach18-*`. Looked at the reveal PNGs: text
  whole, Next on screen (maths-g9's 3rd tick sits in the scrollable reveal panel, by design).

## For the integrator

- Merge `shift/teach` (1 commit: `tools/checkpoint_text.py` + this handoff). The two hook edits are in the
  shared `work/science-g10/ch01/reading.json` and `work/mathematics-g9/ch01/reading.json`.
- `publish.py` re-assembles every book, so the new rule reaches all 3,103 checkpoints: expect these 17
  reveals to change, no-answer staying 0, `lesson-audit` ≈ 1,091 (the +2 same-shape is the pending
  mathematics-g9 source drift, above).
- Check live: `#/lesson/mathematics-g9/mathematics-g9-ch1-l1` chk reveal = streets+merchants;
  `#/lesson/science-g10/science-g10-ch1-l1` hook = "What do we call a chemical change?";
  `#/lesson/hindi-g6/hindi-g6-ch2-l2` chk reveal = the success-mantra sentence.
- Register: **#496 fixed** (commit + evidence recorded).

## What is next

Queue: **#387 → #480 → #16 → #22** (#409 and #382 are already fixed). The tour rule covers the Hindi
passage tour lines; the English "You begin/You meet/You see" narration reveals (#352's remaining ~73) are
still open and untouched. Also open: #28 (in-lesson cards have no per-option why), #5 (maths-g9 thin
feedbacks), #3/#14/#36/#58 (Kannada/text repair).

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
