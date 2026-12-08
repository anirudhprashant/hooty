# teach handoff — 8 Dec, pass 2 (#275: a checkpoint no longer hands the question back)

*Previous pass (#279, commit `1f14f63a`) is kept below under "Pass 1".*

## What this pass was

Queue head **#275**: 25 checkpoints revealed the question back instead of answering it. The live case was
`science-g7-ch1-l3`, where the child wrote an answer and the "good answer" they compared against was
*"Materials have properties we can examine. Why are some fruits sour, and what happens when a haldi stain is
washed?"* — the hook itself. The picker scores every paragraph of the page against the hook, and a page that
opens a section by asking the hook scores highest on the sentence that asks it; the reveal was then trimmed
around that sentence, so the question came back as the answer.

## What changed

`tools/checkpoint_text.py` — the one rule both the assembler and the checker import:

- **`answers_only()` / `_is_ask()` / `_split()`**: a reveal is built from the page's *statements* only. A
  sentence ending in `?` is dropped from the reveal, whether it is the hook verbatim or the page's own
  neighbouring question ("Which is larger?"). A paragraph that is nothing but questions cannot be the reveal.
- **Scoring is unchanged** (paragraph vs. hook, whole text, same tie-break), so the catalogue is not
  reshuffled: only cards whose chosen paragraph contained a question move.
- **The section ask now covers the "answer shares no word with the question" case.** When the chosen
  section's statements carry not one content word of the hook (the dam card: "A dam is like a giant wall
  that blocks a river's flow" answers "Where does the tap water come from?"), the card asks
  `In your own words: <section>` and reveals that section — the honest reading — instead of pretending the
  hook was answered.
- **`after_ask()`**: in that case the reveal leads with the sentence the page gives *after* it asks the
  question, because that is where the answer lives even when it shares no word with the question
  (`science-g10-ch7-l1` now reveals "At its most basic, reproduction makes copies of the blueprints of body
  design", not "You eat, breathe and remove waste to stay alive").

`tools/checkpoint-match.py` — two new measured kinds, so this cannot come back silently:

- **`echo`** (hard failure): the reveal's last sentence is a question.
- **`echo-prompt`** (advisory): a reveal sentence reproduces 85%+ of the question's content words with at
  most one new idea. Advisory, not a failure, because a focused answer must re-use the question's words
  ("फूल और फल मिलकर एक मीठा बनाते हैं" answers "एक फूल और एक फल मिलकर क्या बनाते हैं?"); the 8 cards it
  prints today all read as genuine answers, and making it fail would be a checker that cries wolf.

## Numbers

| Measure | before | after |
|---|---|---|
| checkpoints whose reveal ends in a question (`echo`) | **9** | **0** |
| `echo-prompt` (advisory) | 8 | 8 (unchanged, read as answers) |
| `checkpoint-match --check` failures (no-answer + echo) | 9 | **0** |
| answered by shared words / by section | 3,068 / 23 | 3,067 / 24 |
| checkpoint cards whose text changed | — | **21, across 12 books** |
| of those: old reveal contained a question / new reveal contains one | 19 / — | — / **0** |
| prompts switched to the section ask | — | 4 (`science-g7-ch1-l3`, `science-g10-ch7-l1`, `-ch8-l5`, `mathematics-g6-ch9-l6`) |
| new reveal length (min / median / max) | — | 53 / 108 / 129 chars (130 cap holds) |
| `lesson-audit` catalogue | 1,418 (1,140 / 616 / 179 / 122) | 1,418 identical, `no-checkpoint` 0 |
| `validate-pack` on all 12 changed books | All good | All good |
| `precheck-audit --packs` | 0 | 0 |

All 43 packs rebuilt from source (`SPARKLE_SUBJECT=… tools/assemble-pack.py`, no failures, `none: 0`, no new
`dropping invalid activities`). Packs are build artefacts, so the integrator's publish carries the 21 changed
cards; only `tools/**` is committed.

## What was read (390x844, driven by hand)

`science-g7-ch1-l3` on a local server on 8137: typed an answer into the checkpoint, pressed "Show a good
answer", read the reveal — *"Heating can speed up some changes. Batteries, lamps and wires help us
investigate materials."* over four distinct tick points, **Next fully on screen** (`/tmp/chksg7/1-revealed.png`),
and the lesson played 25 steps to the celebration 12/12. The card reports +110 px of document under the fold;
the screenshot shows reveal, ticks and Next all on the phone, so that is page scroll, not a clipped control.

The 21 changed cards were each read old-vs-new. Examples: `hindi-g6-ch3-l5` now reveals *"जल और धर मिलकर जलधर
बनाते हैं। इसका शाब्दिक अर्थ है जल को धारण करने वाला।"* instead of opening with *"जलधर शब्द का रहस्य सुनोगे?"*;
`the-world-around-us-g5-ch2-l4` reveals the dam and the reservoir instead of "Have you ever wondered where tap
water comes from?"; `english-g10-ch8-l5` drops the Buddha's quoted question and keeps the answer beside it.

## What is left, honestly

- **`mathematics-g6-ch7-l6` is still thin**: the chosen paragraph's only statement is "Imagine meeting
  fractional pieces on a maths journey." The real material is in later paragraphs that share no word with the
  hook. Needs the picker to prefer an answering paragraph over a posing one — a rule, not a hand edit.
- **`class6-sst-ch11-l2`** reveals "Imagine you live in a village and want decisions to begin very near your
  home." — a scene-setter, because "The Gram Sabha chooses its members" does not outscore it. Same family.
- **`echo-prompt` is advisory on purpose** — read the 8 cards before turning it into a failure.
- **Queue next: #261** (the deep recall cap's 2,620 named trims), then #269, then #276.

## How to check this pass

```bash
python3 tools/checkpoint_text.py                       # self-test prints a real reveal
python3 tools/checkpoint-match.py --check              # 3,091 checkpoints, no-answer 0, echo 0, exit 0
for k in science-g7 science-g10 hindi-g6 mathematics-g6; do SPARKLE_SUBJECT=$k python3 tools/assemble-pack.py; done
node tools/lesson-audit.mjs                            # 1,418, no-checkpoint 0
node /tmp/chk_shot.mjs 'http://127.0.0.1:8137/#/lesson/science-g7/science-g7-ch1-l3' /tmp/chksg7
```

# teach handoff — 8 Dec, pass 1 (#279: 15 questions the page never states)

*Previous pass (#266, commit `3b663c55`) is kept below under "Pass 2 — checkpoints".*

## What this pass was

Queue head **#279**, filed by the fix lane: `distractor-why.py` could not write an honest line for 15
questions in `the-world-around-us-g3`, because the wrong options were absurdities no child could hold
("A small hut", "Only for water to drink", "Making more waste", "Only leopard spots"). A why line for a
joke distractor invents a misconception nobody has. Reading all 15 against their pages showed three
faults, not one: six cards were fine except that nobody had written the lines yet; seven offered
distractors from a different idea than the page's own (trees and plants beside animals, the hair cleaner
beside the tooth twig, the orange-cleaner recipe beside watching animals); two asked the wrong thing
("Which actions are described for leaves in the text?", "Which group shows the nature examples in the
text?" — corpus voice, and "A butterfly sips nectar, a bird nests in a bush" gave its own answer away).

## What changed

- **14 questions rewritten in the chapter source** (`work/the-world-around-us-g3/chNN/ship/*.json` and
  the `lessons/` mirror, so a chapter rebuild cannot revert them), every answer and every why line
  resting on a named fact from that lesson's page. Each card now carries a `why` on every wrong option
  and an explanation in the shape learning-design asks for: the fact in the page's words, then
  "This is because…" for the reason.
  - `ch1-l4-a6` distractor set rebuilt: trees, plants and grandparents are what the page *cares for*;
    parrots, cats and goats are the *animals* it names.
  - `ch2-l1-a9` options rebuilt so each maps to a real page line (the group's size, the mela being far,
    Dadiji's own question about the bottles).
  - `ch4-l1-a7` now asks what you do with a leaf, not what "the text" describes.
  - `ch5-l5-a8` replaced: the old stem handed over "food and homes"; it now asks what the butterfly did
    at the end, and the distractors are the real misconceptions (going back into the cocoon, eating on).
  - `ch7-l1-a2` is now "What can raindrops be like?", with "Heavy or light" as the discriminator — the
    old version had two true options, because rain is heavy or light and raindrops are big or small.
  - `ch8-l1-a7`, `ch8-l5-a9`, `ch9-l2-a9`, `ch9-l3-a9`, `ch11-l2-a9`, `ch11-l3-a8`, `ch12-l1-a8`,
    `ch12-l6-a3`: absurd distractors swapped for the page's neighbouring ideas (kiln / mould / pot,
    the three plant parts, the orange-cleaner steps, burning plastic, roadside waste).
  - `ch2-l3-a8`: answer text brought back to the page's own words ("Both are helping her get on the bus").
- **One card deleted, not rewritten: `ch2-l3-a9`.** Rewriting it exposed that the deep card
  `the-world-around-us-g3-ch2-l3-d5` already asks the same two facts (five full and four half tickets)
  in almost the same words. Two near-identical cards in one child's lesson is worse than one, so a9
  went; d5 keeps the arithmetic and its own four options.
- **`tools/rewrite-g3-held-questions.py`** applies the 14 and writes
  `work/qa/g3-unanswerable-fixes.json`: before/after per card, the fact ids each answer rests on, and
  the deletion with its reason. Re-running it is idempotent and does not resurrect a9.

## Numbers

| Measure | before | after |
|---|---|---|
| g3 whole MCQs with a wrong option and no line (live pack vs rebuilt pack) | **14** | **0** |
| `question-audit` `faults()` on these cards | 14 of 15 flagged | **0** |
| book `no-reason-given` | 413 | **400** |
| book `recall-only` | 11 | **10** |
| lesson-audit catalogue (43 books) | 1,140 / 616 / 186 / 122 = 1,425 | identical |
| activities in the book | 1,135 | 1,135 |

`no-checkpoint` 0. `precheck-audit --packs` 0. `fact-coverage --book` 66 lessons / 0 flagged / 0
unanswerable. `child-safety --book` 0 hard, 0 soft. `validate-pack` All good. All 14 rewritten cards are
in the rebuilt `pack.json`; the pack is a build artefact, so the integrator's publish carries them.

## What was read (390x844, played, answered wrongly on purpose)

- `ch2-l1` step 22, pick "He says the mela is very near their home" → *"The mela is a little far from
  home, so he does not say this; he promises to look after her."* 29 steps, celebrated.
- `ch2-l3` step 18, pick "The conductor is checking Dadiji's ticket." → *"The conductor is holding the
  door for her, and Rohit's father buys the tickets."* 28 steps, celebrated.
- `ch7-l1` step 3, pick "Clean or dirty" → *"You check whether collected rainwater looks clean or
  dirty. That is about the water you gather, not the size of the drops."* 28 steps, celebrated.
- `ch12-l6`, pick "Burning the waste in the room" → *"Burning plastic releases harmful gases, so it
  makes the air worse instead of cleaning the room."* 26 steps, celebrated.
- Screenshots in `/tmp/g3play` and `/tmp/g3a9`. The answered `ch2-l1` card still reports +225 px of
  document below the fold *behind* the feedback sheet — the same number for four different feedback
  texts, and the screenshot shows the sheet with "Try a different question" and "Later" fully on
  screen. That is **#255's** family (design's fix is on `shift/design`, unpublished), not this card's
  text.

## What is left, honestly

- **400 `no-reason-given` remain in this book** — other cards, the fix lane's empty-why sweep, not these
  14. Nothing here claims the book's feedback is finished.
- **#261:** the recall cap still trims 65 written cards in this book. a9 is now a deliberate deletion
  rather than a silent trim, which is why that count moved 66 → 65.
- **Queue next: #275** (25 checkpoints reveal the question back instead of answering it), then **#261**
  (the cap's 2,620 named trims), then **#269** (hooks that ask what the page never answers), then #276.

## How to check this pass

```bash
python3 tools/rewrite-g3-held-questions.py                       # 14 rewritten, none missing
SPARKLE_SUBJECT=the-world-around-us-g3 python3 tools/assemble-pack.py
node tools/validate-pack.mjs public/content/packs/the-world-around-us-g3/pack.json
python3 tools/question-audit.py --book the-world-around-us-g3    # no no-line-on-wrong-option line
VW=390 VH=844 WRONG="Which detail best shows" TARGET=a9 \
  node tools/play-lesson.mjs 'http://127.0.0.1:8147/#/lesson/the-world-around-us-g3/the-world-around-us-g3-ch2-l1'
```


---

## Pass 2 — 6 Dec (#266) (#266: the checkpoint reveals an answer to the question it asks)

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
