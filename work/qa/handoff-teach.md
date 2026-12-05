# teach handoff — 6 Dec, pass 1 (#249 + #258, and the silent drops behind them)

## What this pass was

Queue: **#249** (`english-g3 ch4 l3 a4` written but never in the pack) and **#258** (`english-g1
ch5-l1-a9` dropped as invalid), the integrator's named head for this lane. Both are fixed and playable.
The pass then followed the class they belong to: **which cards a build drops without telling anyone**.
Two silent paths were found and named in `tools/assemble-pack.py`, and four more cards of the same
family in those two books were rescued.

## What changed

- **#249, `english-g3 ch4 l3 a4`.** A truefalse ("In the poem, the child slides and swings indoors."
  false) that only restated the poem, cut by the deep recall cap. It is now an mcq that asks the same
  page fact with the misconception named: *"The poem opens 'Out in the garden, I like to play.' Where
  do the child's sliding and swinging happen?"* — In the garden / Indoors at home / In a classroom,
  answer In the garden, a `why` on each wrong option ("The poem puts the child out in the garden, so
  the sliding and swinging are not indoors."). Grounded in facts 2.1 and 2.11 (pp 39-40; it was citing
  p41). The card the cap now trims from that lesson is `a2`, whose fact (bounce, throw, catch) is asked
  again by `a5` ("I ______ my ball three times"), and the build prints that id.
- **#258, `english-g1 ch5-l1-a9`.** The order card's items were `E, I, E, I, O`; `validate-pack` refuses
  duplicate items, so it could never ship. It now orders the song's own lines: *"Put the moo-moo lines
  in the order the song sings them."* with `A moo-moo here` / `A moo-moo there` / `Everywhere a
  moo-moo` (facts 1.4, 1.5, 1.7, p75).
- **Four more of the same class, same two books.** `english-g3 ch12-l3 a7` and `english-g1 ch8-l5 a9`
  had prompts byte-identical to an earlier card in the lesson and were dropped as "repeated in this
  lesson"; both now carry their own wording ("The eagle and the building: which sentence has both
  articles right?"; "Match more clothes words to their sentences."). `english-g3 ch6-l1-x2` and
  `english-g1 ch1-l4-x1/-x2` are exam case questions whose answer was 1.6-1.7x the longest distractor;
  their distractors are now the wrong belief the page names (the senses causing the water to be on the
  hands; the boy watching Meena react).
- **The visibility fix (the real point).** The deep pass's recall cap (`len(recall) > 6`) cut cards with
  no trace, and the lint printed a count per reason with no ids. Now:
  `lint dropped: <card> in <lesson> — <why>` for every lint drop, and every recall trim is written to
  `work/qa/recall-trimmed-<pack>.json` with the count plus eight ids in the build log.
  Measured across the catalogue by replaying the cap over every chapter source: **2,620 written cards
  cut in 1,677 lessons** (2,525 truefalse, 67 mcq, 15 fillblank, 10 dragorder, 3 matchpairs) — the sort
  key puts every true/false last, so the cap picks by type, not by value. Filed **#261**.
- **#262 (fixed in passing).** `tools/play-lesson.mjs` shot the TARGET card from the walker's
  remembered id; after a second miss the app swaps in a follow-up question, so the shot showed the
  follow-up while naming the target (seen as a4 -> the a6 match card). It reads
  `data-activity-id` off the stage before shooting now, and the re-run shot the named card.

## Numbers

- `lesson-audit` **1,429 unchanged** (1,140 same-shape / 617 no-interaction / **190** feedback-thin /
  122 long-prompt) against the brief's 1,437; feedback-thin 191 -> 190 (a4's two `why` lines). One
  lesson entered same-shape (`english-g3-ch12-l3`, 8 of 11 mcq) because the card a7 came back; the
  total is flat.
- `precheck-audit --packs` **0**; `person-voice --check` **0 mixed, 0 coherence**.
- `fact-coverage --book english-g3` **12 flagged / 14 unanswerable → 11 / 12**: the restored a7 asks
  about the eagle and the building, so the lesson's concept card now carries the page's own examples
  ("A sparrow builds its nest on a mango tree, and an eagle sat on a building."), which also clears the
  pre-existing a6 row. `english-g1` unchanged (3 flagged, none in our lessons).
- Both packs `validate-pack` **All good**; **0 lint drops, 0 invalid drops** on rebuild (was 5 and 1).
  Chapters and lessons unchanged (english-g1 9/66, english-g3 12/92); activities 868 -> 872 and
  1,290 -> 1,292 (a4 replaces a2 inside its lesson, so that lesson's count is net 0).
- Cards newly visible to a child: **7** (a4, ch5 a9, ch12 a7, ch8 a9, ch6 x2, ch1 x1, ch1 x2).

## What was read (390x844, played)

- `english-g3-ch4-l3-a4`: prompt and three options render, nothing clipped; two deliberate wrong picks
  each showed their own line ("The poem is about playing outside in the garden…" / "The poem puts the
  child out in the garden, so the sliding and swinging are not indoors."); lesson 23 steps, 11/12,
  celebrated.
- `english-g1-ch5-l1`: the order card reads "Put the moo-moo lines in the order the song sings them."
  with the three chips; Next **336 px above the fold**, sheet "The song sings a moo-moo here, then a
  moo-moo there, and then 'everywhere a moo-moo'."; 27 steps, 10/10, celebrated.
- `english-g1-ch8-l5-a9`: five pairs, both columns fully visible, `lungiangavastram` not cut; 22 steps,
  celebrated.

## What is left, honestly

- **#261 (queue head):** the cap names its 2,620 trims but still cuts by type. Decide 6 vs 7 vs
  keep-6-cut-by-value by reading what the extra cards ask (most are one-line true/false recall); the
  per-book file makes the list readable without rebuilding. Do not delete anything from source.
- **The `lessons/` mirrors** for `english-g1/ch05` and `english-g3/ch04` still hold the old cards
  (they are the review record, not what the assembler reads); a re-extraction path would revert these
  fixes, so note it if a chapter is ever rebuilt from `lessons/`.
- `same-shape-practice` on `english-g3-ch12-l3` (8/11 mcq) is the generator mix, **#224**.
- Next after #261: **#224** (lesson question mix), then **#223** (stale `why` keys in
  social-science-g10), then **#142** at social-science-g8.

## How to check this pass

```bash
SPARKLE_SUBJECT=english-g3 python3 tools/assemble-pack.py   # 0 lint drops, 0 invalid, trims named
SPARKLE_SUBJECT=english-g1 python3 tools/assemble-pack.py
node tools/validate-pack.mjs public/content/packs/english-g3/pack.json   # All good
node tools/validate-pack.mjs public/content/packs/english-g1/pack.json
node tools/lesson-audit.mjs --json /tmp/la.json              # 1,429
python3 tools/defects.py list | grep -E '#249|#258|#261|#262'
VW=390 VH=844 SHOTS=/tmp/x TARGET="-a4" \
  node tools/play-lesson.mjs 'http://127.0.0.1:8129/#/lesson/english-g3/english-g3-ch4-l3'
```

Tool commit **`03a139a1`** on `shift/teach`. The chapter sources, the register and this handoff go to
the private work repo with `bash tools/backup-work.sh`. Nothing pushed, nothing published; the rebuilt
`public/content/packs/*` are left dirty on purpose (build artefacts the publish regenerates).

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
- The 8127 dev server belongs to the design lane; this lane played on 8129.
