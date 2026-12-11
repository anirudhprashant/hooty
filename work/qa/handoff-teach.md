# teach handoff — 12 Dec, pass 3 (#276: class6-sst's 10–11 sentence walls are split or paragraphed)

*Earlier passes (#276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

Queue item **#276**, the next band pass 2 left: cards still carrying **one 10–11 sentence paragraph**. The tool's
`--list 10` bucket counts 128–131 cards, but 9–15 of those were already paragraphed by earlier passes; measured
properly (single paragraph, 10+ sentences) the catalogue held **116**, and **18 of them were in class6-sst**. This
pass cleared class6-sst completely and named the rest by size.

## What changed

`tools/split-concepts.py` gained **18 recipes** (16 → 34), all on class6-sst. The body is read from the pack a
child sees now, so the accepted plain-English wording is baked into the source rather than reverted.

- **11 cards split into 23** — every sentence verbatim, cut at the sentence that starts the next idea, every key
  point landing on exactly one part: `ch6-l4` → *Bathing Areas and Drains* + *Wells and Reservoirs*; `ch6-l5` →
  *Farming and Food* + *Tools, Crafts and Trade*; `ch7-l1` → *Roots and Schools of Thought* + *The Four Vedas*;
  `ch9-l5` → *Halma: Serving Mother Earth* + *Kamal Parmar Helps Children*; `ch10-l1` → *Why Communities Need
  Rules* / *Governance and Government* / *Laws and Citizens*; `ch12-l2` → *Decentralised Local Government* +
  *Wards and Ward Committees*; `ch13-l4` → *Rajesh Adds ₹400 of Value* + *Economic Activities and Payment*;
  `ch14-l3` → *Repairs and Services* + *More Service Jobs*; plus `ch4-l6`, `ch5-l1`, `ch9-l2`.
- **7 one-idea cards re-paragraphed**, not split, into 3–4 paragraphs: `ch6-l6`, `ch7-l4`, `ch10-l4`,
  `ch12-l5`, `ch12-l6`, `ch13-l1`, `ch14-l4`.
- The tool asserts every cut reassembles to the original text and refuses otherwise; titles and explanations are
  written from the card's own words; the recipe's key-point indices are validated to cover the card exactly once.
- These concept cards carry no images, so no picture moved to the wrong half.

## Numbers

| Measure | before | after |
|---|---|---|
| class6-sst single-paragraph 10+ walls | 18 | **0** |
| catalogue single-paragraph 10+ walls | 116 | **98** |
| class6-sst concept cards / steps / lessons | 112 / 1,619 / 111 | **124 / 1,631 / 111** |
| `lesson-audit` (served copy and local rebuild) | 1,089 (825 / 616 / 145 / 122) | **1,089**, identical byCheck, no-checkpoint **0** |
| class6-sst's own `lesson-audit` flags | 31 (12 thin / 15 no-interaction / 19 same-shape / 1 long) | **31**, identical |
| `validate-pack` class6-sst | — | **All good** |
| `split-concepts --check` | — | **all recipes applied**, every pair adjacent, every split lesson keeps its checkpoint |
| `checkpoint-match --check` | 3,097, no-answer 0, echo 0 | **3,097, no-answer 0, echo 0** (echo-prompt 9, reveal-ahead 16, restatement 1 — advisory, unchanged) |
| `fold-concept` at 390×844 | — | **123 cards measured, 0 over the fold** at progress 0.5 |
| `figure-refs --check` | 0/0 | **0 packs, 0 sources** |
| `check-media --book class6-sst` | — | **111 pictures, 111 thumbnails, 0 problems** |
| `hindi-scan` | 0 lessons | **0 lessons** |
| `precheck-audit --packs` | 1 (pre-existing #362) | **1**, unchanged |

The brief's 1,103 is stale: the served copy and the rebuild both read **1,089** with the same byCheck, so this pass
is flat against what is live, as a concept-shape change should be. Its book's own flags are identical before/after.

## What I looked at (390×844, local server 8152)

- `class6-sst-ch6-l4` played **24 steps clean**. *Bathing Areas and Drains* (6 sentences) and *Wells and
  Reservoirs* (4) each read complete with Next whole (`/tmp/t3-ch6l4-2-concept.png`,
  `/tmp/sparkle-shots/lesson-target-ch6-l4-a1b.png`, `/tmp/fold-sst` measured 0 overflow).
- A wrong pick on the Dholavira reservoirs question reads **“At Dholavira, most large reservoirs were linked by
  underground drains. This is because this network supported water harvesting and distribution, so water could be
  shared.”** — a reason, not a restatement.
- `class6-sst-ch10-l1` played clean; the three-way split's last card *Laws and Citizens* shows its 3 sentences with
  Next fully on screen (`/tmp/sparkle-shots/lesson-target-ch10-l1-a1c.png`).

## Owned side effect: 11 checkpoints were rebuilt, 3 read weaker

The split changes which paragraph the checkpoint chooser sees, so 11 of the 18 lessons got a rebuilt checkpoint.
Eight are neutral or better (e.g. `ch14-l4` now reveals the cooperative definition instead of a tour sentence;
`ch13-l4` now reveals real content instead of a “you can now explain…” meta line). Three read weaker:

- `ch6-l4`: reveals the wells only, so the cleanliness half of the hook goes unanswered.
- `ch7-l1`: “You find that Indian culture is thousands of years old.” answers neither the culture nor the Vedas
  half well, and one tick is narration (“Now enter the world of the Vedas.”).
- `ch7-l4`: reveals the search (“He searched for the cause of human suffering…”) but not the page's teaching that
  ignorance and attachment cause suffering, which the hook asks for.

Root cause is not the split: the chooser's tie-break prefers the shorter paragraph, and a narrative passage
paragraph is usually shorter than the concept paragraph that answers. Measured catalogue-wide: **133 lessons**
where a passage paragraph wins a tie over a concept paragraph. Filed **#382**. The fix belongs in
`checkpoint_text.choose` (prefer a card with authored key points on a tie) and must be measured over those 133
before it lands; it is not a hand-patch of one pack, and this pass does not claim to have fixed it.

## What is left, honestly

- **98 single-paragraph 10+ walls catalogue-wide**, by book: class6-science 14, mathematics-g9 6, social-science-g10
  5, english-g9 5, then 4s (mathematics-g2/g6, science-g9, social-science-g7/g9, english-g1/g4/g5, hindi-g1/g2,
  the-world-around-us-g3). `python3 tools/split-concepts.py --list 10` names them; do them by book so each rebuild
  and look stays bounded.
- **Audio:** the 18 lessons' concept paragraph chunks changed, so their clips are new. The audio sync timer records
  them after the integrator's publish; until then Listen falls back to the browser voice on those cards. No new
  words were introduced.
- **Queue head for teach is #366**, not #276: `assemble-pack.py` skips sst6 chapter 1 (`if n < 2 and KEY == 'sst6':
  continue`), so fixes applied to its ship files never reach a child. I looked: `work/sst6/ch01/ship` holds all
  8 lessons + boss, but removing the skip replaces a hand-assembled chapter with the ship build, so it needs a
  diff of the rebuilt ch1 against the live one before any publish. Not a drive-by; its own pass.
- **`child-safety.py` now exits 1** with 3 hard hits, all the same sentence pair in `social-science-g8 ch02`
  (Guru Tegh Bahadur “suffering torture”). Read: legitimate history for a Class 8 chapter, not distasteful
  content; the rule needs a named-history case or the gate will always fail. Named here so verify reads it.
- **#358** (l1's two recall MCQs), **#326's fourth card**, **#337's four reveals** untouched. **#335** (hindi-g10
  ch09) still unbuilt; **#361** still the reason a new chapter ships feedback-thin.
- Next teach head after #366: #382 (checkpoint tie-break, 133 candidates), then #276's remaining books, #287,
  #310/#308, #361, #335, #321.

## For the integrator

- **Merge this branch before the next publish.** No assembler change this pass; pass 2's order fix is already on
  main. The source edits live in the shared `work/sst6/chNN/ship/*.json`, so the next publish rebuilds them; the
  rebuilt packs are **not** committed.
- After a rebuild (`python3 tools/assemble-pack.py`, sst6 is the default key),
  `python3 tools/split-concepts.py --check` asserts every recipe is applied, every pair is adjacent in the pack
  tree, and every split lesson still has its checkpoint.
- If a split card is rejected on looks, the old body is in
  `~/agent-workspace/learning-game/public/content/packs/class6-sst/pack.json`; the tool has no undo.
