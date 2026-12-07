# teach handoff — 6 Dec, pass 2 (#266: the checkpoint reveals an answer to the question it asks)

*Previous pass (#249 / #258, commit `03a139a1`) is kept below under "Pass 1".*

## What this pass was

Queue head was **#266**, filed by the integrator from the verify lane: a checkpoint card asks the
lesson's hook question and then reveals a passage about something else. The named case was
`class6-sst ch1-l6` — "Why might clocks look different as you travel around the world?" answered with
India's latitude range, which the next fill-blank then blanks out. The cause was structural, not one bad
card: `assemble-pack.py` revealed whatever the **last concept card** happened to say, in every lesson in
every book.

## What changed

- **`tools/checkpoint_text.py` (new; one rule, two callers).** Scores every paragraph of the lesson's own
  page text — concept bodies *and* the reading passage — against the question by content-word overlap
  (light English stemming, a Devanagari/Kannada function-word list, whitespace tokens because an Indic
  matra is a combining mark and a "letters only" split shreds the word). It reveals the paragraph that
  answers the question. When **nothing on the page answers the hook**, asking it would test an answer the
  page never gives, so the card asks the child to explain the section the page *does* teach
  (`In your own words: <section title>` / `अपने शब्दों में: …`) and reveals that section. Nothing is
  invented: every character is the page's own.
- **The reveal fits a phone.** The chosen paragraph is trimmed to the best-scoring sentence plus its
  neighbours up to ~130 characters, and the tick points are now *distinct* sentences of the same section
  (they used to repeat the reveal word for word). `class6-sst ch1-l6` went from **+299 px** of page
  overflow at the checkpoint to **+100 px**, ticks and Next on screen at 390.
- **Built as a pack-level pass, after the plain-English rewrite.** The old per-chapter block could never
  reach `class6-sst` chapter 1 (hand-assembled; the assembler skips it), which is exactly where the defect
  was named. `refresh_checkpoints()` walks the finished pack, so every lesson in every book gets the card.
  Running after `plain.apply` also stops the reveal quoting pre-rewrite wording that no longer matches the
  page it copies. Every checkpoint is ours (ids end `-chk`), so this is idempotent.
- **`tools/checkpoint-match.py` (new): the measurement.** Per checkpoint it reports `no-answer` (question
  and reveal share no content word, and the reveal is not a named section's own text) and `reveal-ahead`
  (the reveal carries the exact text a later graded card asks for). `--check` exits 1 while `no-answer`
  remains; `--json` / `--sample` / `--book` for triage. It measures the built pack, so the generator alone
  cannot satisfy it.

Before/after, `checkpoint-match.py`:

| | before | after (4 books rebuilt) |
|---|---|---|
| checkpoints scanned | 3,091 | 3,091 |
| no-answer | **251** | **209** (0 in every rebuilt book) |
| reveal-ahead | 58 | 50 |

Per book rebuilt — `class6-sst` 12 no-answer / 4 reveal-ahead → **0 / 0**; `hindi-g1` 8 → **0**;
`mathematics-g5` 10 → **0**; `science-g10` 12 / 5 → **0 / 1** (the one left reveals its own answer to a
later card on the same idea: feedback then practice, not an unrelated blank). The catalogue number falls
when the integrator's publish rebuilds all 43 books.

## Numbers (gates)

- `node tools/lesson-audit.mjs` **1,429 flat** — 1,140 same-shape / 617 no-interaction / 190 feedback-thin
  / 122 long-prompt; **no-checkpoint 0**. `class6-sst` measured on HEAD's pack and on the rebuilt one:
  33 / 15 / 13 / 1 both times.
- `precheck-audit --packs` **0**; `person-voice --check` **0 mixed, 0 coherence** (73 rewritten, 0 left).
- `validate-pack`: `class6-sst` **All good**; `mathematics-g5` drops `ch15-l2-a7`, which is **absent from
  HEAD's pack too** — pre-existing, not this pass.
- Checkpoints per rebuilt book: sst6 84, hindi-g1 95, mathematics-g5 88, science-g10 77.

## What was read (390x844, played)

`class6-sst-ch1-l6` played to the celebration, 14 steps, 6/6. Step 10 now reads *"Why might clocks look
different as you travel around the world?"*; the reveal reads *"Now, begin at Greenwich with the clock
showing noon. Moving east, you add one hour for every 15 degrees."*; the ticks are *"A full turn covers
360 degrees, or 15 degrees each hour."* and *"It runs 5 hours 30 minutes ahead of Greenwich Mean Time."*
Both ticks and Next are on screen without scrolling (overflow +100 px, was +299).

## What is left, honestly

- **236 checkpoints now ask about a named section** because their hook asks something the page never
  answers (fluffy hooks like "What secrets can you discover while touring our planet from space?"). The
  hook is the root defect: it should be a question the page answers. Filed as **#269** (sources:
  `work/<book>/chNN/reading.json`).
- **`reveal-ahead` is advisory.** When the reveal answers the question, a later card testing that same
  fact is feedback-then-practice; only an unrelated blank given away is a defect. Keep the count visible.
- **The `lessons/` mirrors** still hold the old cards; a chapter rebuild from them would revert this.
- Queue next: **#261** (the deep recall cap's 2,620 named trims), then **#269**, then **#224**.

## How to check this pass

```bash
SPARKLE_SUBJECT=sst6 python3 tools/assemble-pack.py      # checkpoints: added 76, 0 invalid drops
python3 tools/checkpoint-match.py --book class6-sst      # 0 no-answer, 0 reveal-ahead
python3 tools/checkpoint-match.py --json /tmp/c.json     # catalogue: 209 / 50 until the publish rebuilds all
node tools/validate-pack.mjs public/content/packs/class6-sst/pack.json
VW=390 VH=844 SHOTS=/tmp/x TARGET=chk \
  node tools/play-lesson.mjs 'http://127.0.0.1:8127/#/lesson/class6-sst/ch1-l6'
```

Tool commit **`3b663c55`** on `shift/teach`. Sources, register and this handoff go to the private work
repo with `bash tools/backup-work.sh`. Nothing pushed, nothing published; the rebuilt
`public/content/packs/*` are left dirty on purpose (build artefacts the publish regenerates).

---

# Pass 1 — 6 Dec, #249 + #258, and the silent drops behind them

Queue: **#249** (`english-g3 ch4 l3 a4` written but never in the pack) and **#258** (`english-g1
ch5-l1-a9` dropped as invalid). Both fixed and playable; the pass then followed the class they belong to:
**which cards a build drops without telling anyone**. Two silent paths were named in
`tools/assemble-pack.py`, and four more cards of the same family were rescued.

- **#249, `english-g3 ch4 l3 a4`.** A truefalse ("In the poem, the child slides and swings indoors.")
  that only restated the poem, cut by the deep recall cap. Now an mcq: *"The poem opens 'Out in the
  garden, I like to play.' Where do the child's sliding and swinging happen?"* — In the garden / Indoors at
  home / In a classroom, a `why` on each wrong option (facts 2.1/2.11, pp 39-40). The card the cap now
  trims from that lesson is `a2`, whose fact (bounce, throw, catch) is asked again by `a5`.
- **#258, `english-g1 ch5-l1-a9`.** Its order items were `E, I, E, I, O` and `validate-pack` refuses
  duplicates, so it could never ship. It now orders the song's own lines: `A moo-moo here` / `A moo-moo
  there` / `Everywhere a moo-moo` (facts 1.4/1.5/1.7, p75).
- **Four more of that class.** `english-g3 ch12-l3 a7` and `english-g1 ch8-l5 a9` had prompts byte-
  identical to an earlier card (reworded); `english-g3 ch6-l1-x2` and `english-g1 ch1-l4-x1/-x2` are exam
  case cards whose answer was 1.6-1.7x the longest distractor, now carrying the wrong belief the page
  names.
- **The visibility fix.** The deep pass's recall cap (`len(recall) > 6`) cut cards with no trace and the
  lint printed a count with no ids. Now `lint dropped: <card> in <lesson> — <why>`, and every recall trim
  is written to `work/qa/recall-trimmed-<pack>.json`. Measured: **2,620 written cards cut in 1,677 lessons**
  (2,525 truefalse, chosen by type because the sort puts true/false last). Filed **#261**.
- **#262.** `play-lesson.mjs` shot the TARGET card from the walker's remembered id; it now reads
  `data-activity-id` off the stage first.

Numbers: `lesson-audit` 1,429 (1,140 / 617 / 190 / 122); `precheck-audit --packs` 0; `person-voice --check`
0; `fact-coverage --book english-g3` 12/14 → 11/12; both packs `validate-pack All good`; 0 lint / 0 invalid
drops (was 5 and 1); 7 cards newly visible. Read at 390: the a4 with both `why` lines (23 steps, 11/12),
the moo-moo order card with Next 336 px above the fold, a five-pair match card fully visible. Commit
`03a139a1`.

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
- The 8127 dev server belongs to the design lane; this lane played on 8129.
