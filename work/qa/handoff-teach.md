# teach handoff — 9 Dec, pass 1 (#261: the recall cap keeps the six cards that teach most)

*Earlier passes (#275 checkpoint reveals, #279, #266, #249/#258) are in the private repo's history.*

## What this pass was

Queue head **#261**: the deep recall cap cut ~2,620 written cards across 1,677 lessons and chose them **by
type** — `rest.sort(key=lambda a: a['type'] == 'truefalse')` put every true/false last, then the first six of
what remained were kept. A lesson's strongest misconception card could be dropped while a definition with no
per-option feedback stayed, and the log recorded only the card's name.

## What changed (`tools/assemble-pack.py`, commit `f6fe11ad`)

- **`card_value(a)`** scores a recall card on what it teaches: every wrong option explained **+2.0**, some
  **+0.75**, none 0 (`no per-option feedback` — the sheet still shows the card's explanation, so it is a gap,
  not a sin); the child writes the answer **+1.0**; the child handles the pieces (match/order) **+1.5**;
  difficulty ≥2 **+0.5**; an explanation that gives a reason rather than praise **+0.5**; an applied prompt
  (why/how/what happens) **+0.5**; a definition prompt **−0.5**.
- **`keep_best(recall)`**: the lesson's `concept-practice` cards are kept first (max 4, as before), then the set
  fills to six by value. A type the set does not have yet gets a **half-point nudge**, so a mixed practice set
  wins a tie — but a strong card never loses to a weak one for its shape (a hard "four of one type" cap was
  tried first and cut 34 cards worth more than the ones kept; it is gone). True/false is the one hard limit:
  two.
- **No wasted slots**: candidates the lint (`unfair`) or the plain-English pass (`work/plain/<pack>.json`) has
  already condemned are skipped, and a duplicate prompt is never chosen — the lint would drop it afterwards and
  leave the lesson a card short (that happened in five class6-sst lessons on the first draft).
- **Every cut names its value and reason** in `work/qa/recall-trimmed-<pack>.json`, e.g.
  `{"card": "ch1-l1-a2", "type": "mcq", "value": 0.0, "because": "no per-option feedback"}`. The build log
  prints the count, how many were true/false, and how many were valued at 1.0 or less.
- `unfair()` moved above the cap so the selection can consult it; its body is unchanged.

## Numbers

| Measure | before | after |
|---|---|---|
| cuts (cap size unchanged) | 2,620 named in the defect | **2,778 across 1,776 lessons** |
| cut cards that were true/false | 2,682 of 2,778 | **1,659** |
| true/false kept among capped sets | 686 | **1,637** |
| mcq kept | 4,691 | 3,728 |
| mcq kept with **every** wrong option explained | 717 | **718** (none lost) |
| cards worth ≥1.5 that were cut | **48** | **21** (16 had six better cards; 5 were duplicate-prompt / unfair / plain-broken) |
| lessons that lost a card | — | **0** (56,846 → 56,864 activities; 18 lessons gained one) |
| `lesson-audit` catalogue | 1,413 (1,140 / 616 / 173 / 122) | **1,103 (814 / 616 / 170 / 122)**, no-checkpoint 0 |
| `precheck-audit --packs` | 0 | 0 |
| `validate-pack`, all 43 | All good | All good |

All 43 packs rebuilt from source (`SPARKLE_SUBJECT=… tools/assemble-pack.py`, no failures; the four
`dropping invalid activities` ids are pre-existing and absent from the published packs too). Packs are build
artefacts; the integrator's publish carries them. Only `tools/**` is committed.

## What was read (390×844, local server 8137)

`english-g1-ch1-l1`: 25 steps, 9/9, celebrated. Its two kept true/false cards read "Your legs walk." and
"The mouth only eats." — the second is the misconception worth keeping. Answered a6 wrongly on purpose: first
miss `Not quite. Have another go!` with two options crossed out and **no green painted**; second miss
`Not quite` / **"The nose helps you smell and breathe."** (that card carries no per-option `why`, which is why
it scored 0.5 and why it belongs in the critic's queue).

## What is left, honestly

- **#269 is the queue head**: 236 checkpoints ask about a section because the hook's question is not answered
  by the page (`class6-sst ch2-l1` "What secrets can you discover while touring our planet from space?").
  Then **#276** (concept cards are chapter digests: eleven sentences, six ideas), then **#287** (3 reveals
  restate their question).
- **The same-shape movement is mostly a marginal set changing type.** 663 lessons crossed the audit's 70% line
  by swapping one mcq for one true/false at 7/10; the deeper gain is that the card cut is now the lesson's
  weakest, not its true/false by default. Do not read 814 as 326 lessons redesigned.
- **`english-g1-ch1-l1-a6` and its family still carry no per-option `why`**, so a wrong pick gets the fact,
  not the misconception. That belongs to the question critic, not this cap.
- **The maths cap** (bottom of the assembler: `score = 0 if interactive or has a digit`) still prefers sums
  over definitions. It now sees the idea cards the deep cap used to cut, which is why 18 lessons gained a card;
  it has not been re-tuned, and is the next place a value rule would help.

## How to check this pass

```bash
python3 tools/assemble-pack.py                                  # one book (default sst6)
for k in sst6 science english-g1; do SPARKLE_SUBJECT=$k python3 tools/assemble-pack.py; done
node tools/lesson-audit.mjs                                     # 1,103; no-checkpoint 0
python3 tools/precheck-audit.py --packs                         # 0
cat work/qa/recall-trimmed-english-g1.json                      # cuts with value + because
```

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
- The 8127 dev server belongs to the design lane; this lane played on 8137.
