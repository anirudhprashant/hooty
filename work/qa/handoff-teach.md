# teach handoff — 11 Dec, pass 2 (#276: the 12-sentence concept walls are split or paragraphed)

*Earlier passes (#335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

Queue head **#276**: concept cards are chapter digests. Measured against the rebuilt packs: **143 concept cards at
10+ sentences, 15 at 12+**, and **141 of the 144 long cards were one paragraph of 10–12 sentences**. `concept.js`
shows one paragraph per step, so each was a wall in a single speech bubble. This pass took the worst band (12+)
and left the 10–11 band named for the next pass.

## What changed

New **`tools/split-concepts.py`** with 16 recipes. The body is read from the pack a child sees now, not the older
source, because the seven `plain.py` packs serve the accepted plain-English rewrite; baking that text into the
chapter source keeps the simpler wording (the plain store has no key for the new text and leaves it alone).

- **13 cards split into 27 one-theme cards** — 12 two-way, `social-science-g9 ch14-l4` three-way. Examples:
  `social-science-g10 ch3-l2` → *Growth Raises Water Needs* + *Using Water Carefully*; `class6-sst ch2-l3` →
  *Rain and Cyclones* + *Tsunamis and Disaster Management*; `english-g7 ch2-l6` → *Mary's Unkind Visit* +
  *Suffixes, Say and Tell, Intonation*.
- **3 one-idea cards re-paragraphed**, not split: `class6-sst ch9-l3` (a family's jobs), `class6-sst ch11-l1`
  (rural local government), `hindi-g1 ch19-l4` (vowel words). Each is now 4 paragraphs of 1–4 sentences, so a
  child taps through 4 steps instead of scrolling one 12-sentence paragraph.
- **`english-g4 ch11-l6` lost 4 classroom-instruction sentences** (who is in group B, the dictionary, chart-making).
  They recited the textbook's own activity and taught nothing a question can ask; `fact-coverage` does not flag
  `ch11-l6`, and d5 carries its own chart context.
- Every split preserves every sentence verbatim; the tool asserts the cut reassembles to the original text and
  refuses to write otherwise. No fact is invented; titles and explanations are written from the card's own words.

Three assembler bugs the split exposed, all fixed in `tools/assemble-pack.py`:
the deep **think** card, the maths **w1** worked example, and the **explore** card each inserted after the *first*
concept card, which put a worked example or a simulation between the new pair. All three now insert after the last
concept card. `tools/checkpoint_text.py` now borrows a tick from a sibling card that carries only one key point;
`english-g4 ch11-l6` would otherwise have had no checkpoint at all (its two split cards carry one key point each).

## Numbers

| Measure | before | after |
|---|---|---|
| concept cards at 10+ sentences | 143 | **131** |
| concept cards at 12+ sentences | 15 | **3** (the three re-paragraphed, longest paragraph **4**) |
| the 16 cards in this pass | 16 walls | **27 split cards + 3 re-paragraphed** |
| `lesson-audit` catalogue | 1,104 on the served copy | **1,104**, same byCheck (**825 / 616 / 160 / 122**, no-checkpoint **0**) |
| `validate-pack` (8 rebuilt books) | — | **All good** |
| `checkpoint-match --check` | no-answer 0 | **3,097 checkpoints, no-answer 0, echo 0**; echo-prompt 9, reveal-ahead 16, restatement 1 (advisory) |
| `fold-concept` at 390×844 | — | every changed card **overflow 0** |
| `hindi-scan` | 0 lessons | **0 lessons**, 9 provenance quotes |
| `fact-coverage` | — | `english-g4 ch11-l6` **0**; `class6-sst` **0 flagged** |
| `precheck-audit --packs` | 1 (pre-existing #362) | **1**, unchanged |

The brief's 1,103 is one behind the served copy: the local rebuild and `~/agent-workspace/learning-game` both read
**1,104** with identical flags and no lesson added or removed a flag, so this pass is flat against what is live.

## What I looked at (390×844, local server 8151)

- `social-science-g10-ch3-l2` played **25 steps, 10/11**. Card 1 *Growth Raises Water Needs* reads its 6 sentences
  complete with Next whole; card 2 *Using Water Carefully* reads its 5 sentences complete with Next whole. A wrong
  pick on the groundwater question reads **“This treats heavy groundwater use as adding water, but the page says it
  lowers water levels.”** and the retry card re-teaches the new card's title and sentence. PNGs: `/tmp/sc276-1-concept.png`,
  `/tmp/sc276-a1b.png`, `/tmp/sc276/wrong-11.png`.
- `hindi-g1-ch19-l4` played **27 steps clean**; its concept card now shows a 4-sentence paragraph with Next on
  screen and matras whole (`/tmp/hi276-1-concept.png`).

## What is left, honestly

- **128 concept cards at 10–11 sentences are still one 10–11 sentence paragraph.** That is the next band:
  `python3 tools/split-concepts.py --list 10` names them worst first. Do them by book so each rebuild and look
  stays bounded.
- **Audio:** the 16 lessons' paragraph chunks changed, so their clips are new. The audio sync timer records them
  after the integrator's publish; until then Listen falls back to the browser voice on those cards. No new words.
- **#358** (l1's two recall MCQs), **#326's fourth card**, **#337's four reveals** untouched. **#335** (hindi-g10
  ch09) still unbuilt; **#361** still the reason a new chapter ships feedback-thin.
- Next teach head: **#276's 10–11 band**, then #287, #310/#308, #361, #335, #321.

## For the integrator

- **Merge this branch before the next publish.** The source edits are already visible to a rebuild, and without
  the assembler changes in this branch a worked example or a simulation can sit between a split pair.
- The source edits live in the shared `work/<book>/chNN/ship/*.json`, so the next publish rebuilds them; the
  rebuilt packs are **not** committed. After a rebuild (`SPARKLE_SUBJECT=<book> python3 tools/assemble-pack.py`),
  `python3 tools/split-concepts.py --check` asserts every recipe is applied, every pair is adjacent in the pack
  tree, and every split lesson still has its checkpoint.
- The assembler change also moves the think/worked/explore cards in any *other* lesson that already had more than
  one concept card; no text or question changes for single-concept lessons. It is the same "after the teaching"
  rule, now applied to the whole teaching block.
- If a split card is rejected on looks, the old body is still in `~/agent-workspace/learning-game/public/content/packs/<book>/pack.json`
  (the served build) and can be copied back into the ship file; the tool has no undo.
