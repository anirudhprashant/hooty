# teach handoff — 21 Dec, pass 24 (#16: social-science-g8's tone leak 300 → 13, 38% → 1.7%; 331 of 347 targets repaired in three tone-repair passes)

*Earlier passes (pass 23 g10, #483 pass 22, #16/sst7 pass 21, #480 pass 20, #387 pass 19, #496 pass 18, #468 pass 16, #445 pass 15, #426 pass 14,
#423/#424 pass 13, #407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8
ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

Queue head **#16** — next worst book **social-science-g8**: 300 of 783 MCQs (38.3%) leaked an absolute
qualifier ("only / every / must / always / without / never" in a distractor while the key has none; 26
answerable by tone alone). Same rule as sst7 and g10: no option carries an absolute unless the absolute
is the point of the question; deleting the word is NOT a repair; each replacement is a wrong belief a
child could hold that the page rules out.

## What changed

- **Source edits: `work/social-science-g8/ch*/ship/*.json` + `ch*/deep.json`** (shared).
  **331 questions repaired across three runs** (289 + 35 + 7) of 347 source targets; 19 refused at the
  gate, 78 rejected by the second read. 299 of the 331 repaired cards are in the final pack; the other
  32 are source cards the recall cap trims or the lint drops. **16 source leaks left**
  (ch14 7, ch15 3, ch7 2, ch9 2, ch4 1, ch10 1).
  - Pass 1 (`--workers 4 --batch 5`, 347 targets): 289 repaired, 9 refused, 49 rejected.
  - Pass 2 (58 targets): 35 repaired, 5 refused, 18 rejected.
  - Pass 3 (23 targets): 7 repaired, 5 refused, 11 rejected.
- **Two permutation faults the repair introduced, fixed at source:** `ch12-l1-d4` and `ch15-l6-d3`
  each ended up with two distractors that were token permutations of each other after the rewrite.
  One distractor in each was reworded: `ch12/deep.json` q3 option 0 "Criticising rules is allowed, but
  voting for leaders is not a right."; `ch15/deep.json` q2 option 1 "Royal kitchens used these spices;
  common kitchens did not." `question-audit --book` back to 504, permutations 0.
- **No tool change this pass** (`tools/tone-repair.py` unchanged from pass 23).
- Reports: `work/qa/tone-repair-social-science-g8.json` (pass 3) plus `-pass1.json` / `-pass2.json`;
  before/after for all 331 questions.

## Numbers (pack before → pack after; g8 rebuilt from the same sources)

| Measure | before | after |
|---|---|---|
| `option-tone-audit.py --book social-science-g8` | 300 leak / 26 free / 783 MCQs (38.3%) | **13 / 1 / 783 (1.7%)** |
| `option-tone-audit.py` whole site | 4,345 leak / 344 free / 23,663 MCQs (18.4%) | **4,058 / 319 / 23,663 (17.1%)** |
| `lesson-audit.mjs --book social-science-g8` | 17 (17 same-shape / 15 no-interaction / 4 long-prompt) | **17 (same)** |
| `lesson-audit.mjs` whole site | 757 (620 no-interaction / 599 same-shape / 118 long-prompt / 20 feedback-thin) | **757 (same)** |
| `question-audit.py --book social-science-g8` | 504 (400 no-reason-given, 102 no-line, 1 page-order, 1 recall-only; 4 book-voice separate) | **504 (same); 2 permutations appeared then fixed to 0** |
| `question-audit.py` whole site | 12,177 faults / 39,400 questions | **12,177** |
| `validate-pack.mjs` | All good | All good |
| `checkpoint-match.py --check` | 3,115 / no-answer 0 / echo 0 / echo-prompt 9 / reveal-ahead 14 / restatement 1 | unchanged |
| MCQs / questions | 783 MCQs / 1,141 questions | 783 / 1,141 |

- Of the 300 old leaky cards in the pack: **287 repaired in place, 13 still leak** (and 331 were repaired
  at source; the 13 are the ones the three passes could not get past the gate or the second read).
- Rebuild receipt: 113 recall-cap trims (42 true/false, 58 valued at 1.0 or less), 2 lint drops
  (`ch4-boss-a10` repeated, `ch12-l2-d1` answer-is-the-longest), checkpoints added 89, validate all good.

## Verified / seen

- Rebuilt the book (`SPARKLE_SUBJECT=social-science-g8 python3 tools/assemble-pack.py`).
- Played `social-science-g8-ch1-l1` at 390×844 (server 8127) with `WRONG="A company finds iron ore"`:
  **29 steps, 10/11 (91%), celebrated**. Wrong pick B "Yes, because the ore already exists inside the
  mountain" → "Not quite" + "Existing in nature is not enough, because people must also be able to reach
  and use it."; later wrong pick C → "Nature does form iron ore, so the reason for refusing the label is
  cost, not the ore's origin." (a replaced `why`). Looked at `/tmp/teach_g8/wrong/wrong-14.png` and
  `wrong-15.png` (390×844): the question, all four options and the feedback sheet read clean, no clipping.
- Spot-read diffs: ch1-l1-a6 "Yes, because iron ore is always a natural resource" → "Yes, because iron
  ore becomes a resource once people know where it is"; ch1-l4-a2 "Resources are spread evenly, so trade
  is never needed." → "Resources are spread evenly across a country, so trade stays local." and "Only
  cities hold resources, so villages must buy them." → "Resources are found in similar amounts across
  regions, so countries trade little."; ch1-l3-d3 "Coal will outlast every other resource in India." →
  "India will stop using coal after fifty years."; ch7-l1-d4 "Buy land, because every stall must own its
  land." → "Buy land, because buying land is cheaper for a short period.".

## For the integrator

- Merge `shift/teach` (this handoff only; sources are in the shared `work/social-science-g8/ch*/ship/*.json`
  and `ch*/deep.json`). Publish re-assembles the book.
- Check live after publish: `option-tone-audit --book social-science-g8` reads **13** (was 300);
  whole-site `option-tone-audit` **4,058**; `question-audit --book social-science-g8` **504**;
  `lesson-audit` whole site **757**; `ch12-l1-d4` and `ch15-l6-d3` carry the two reworded options;
  play a repaired card and read the new why line.
- Register: **#16 stays open** — 4,058 leaks across 41 books; next worst **class6-sst 279 (45%)**,
  social-science-g9 277 (37%), science-g7 194, class6-science 188, science-g10 184,
  the-world-around-us-g3 173, the-world-around-us-g4 173. Progress recorded on #16.

## What is next

- `tools/tone-repair.py class6-sst` (279 leak, 45%), then social-science-g9 (277, 37%), science-g7
  (194), class6-science (188), science-g10 (184), the-world-around-us-g3 (173), the-world-around-us-g4
  (173). Three passes clear ~90-95% of a book's targets (g10 471/495, g8 331/347).
- **#22** next in the teach queue (english-g10 51 answer-is-longest-option), then #5/#28/#511.
- Small follow-up still open from pass 23: widen `BANNED_WHY` to `the chapter` and rewrite the 17 g10
  accepted whys that say "the chapter says …" (41 in the whole corpus).

## Rules that cost money

- One book per pass; the tool is idempotent and resumable (`--chapter N`).
- `--workers 4 --batch 5`; a whole chapter in one call burns the 16k ceiling and truncates mid-JSON.
- After each pass, rebuild and run `option-tone-audit` before deciding whether a further pass is worth
  it: pass 2 caught 35 of 58, pass 3 only 7 of 23 (diminishing returns).

## Terry drop 2026-12-21-teach-class6-science - 2026-12-21T15:31:46Z (tree only: work/ is gitignored; no commit)
files: work/science/ch11/explore.json
# teach pilot — 2026-12-21-teach-class6-science (defect 564)

- Changed: `work/science/ch11/explore.json`, lesson 6 (`science-ch11-l6-play`, watercycle) only; one file.
- Before: task 1 said "Move to the evaporation step" but fired at `step == 2` (condensation); task 2 said clouds at `step == 3` (precipitation); task 3 at `step == 4` claimed rain and return together.
- After: `when` values unchanged (2/3/4, the slider starts at step 1 evaporation); wording now matches the step shown — 2: water forms clouds, 3: water falls as rain, 4: water returns to the sea.
- Measured: engine `sliderText` maps step 1-4 to evaporation/condensation/precipitation/collection (`public/engine/core/explorables.js` watercycle, slider 1-4 default 1); all three tasks now name the state their `when` selects.
- Cross-checked live pack: `science-ch8-l2-play` and `science-ch8-l5-play` already use step==2 clouds / step==3 rain / step==4 sea; this card now follows the same pattern.
- Looked at: no screenshot — text-only task wording, no visual change; the card drawing is untouched.
- Left: defect 564 stays open until Ella verifies on the live site after publish; teach queue head #16 (class6-sst tone leaks) untouched by this pilot.

## Terry drop 2026-12-22-teach-class6-sst - 2026-12-21T23:30:57Z (commit f23073f5)
files: work/sst6/ch14/ship/1.json, work/sst6/ch14/ship/2.json, work/sst6/ch14/ship/4.json, work/sst6/ch14/ship/5.json, work/sst6/ch14/deep.json
# teach — 2026-12-22-teach-class6-sst (#16 tone leak, ch14 only)
- Queue head #16 (class6-sst next book, 279 leaks in PLAYBOOK; live pack scan today: 288/659 MCQs, ch14: 12). One pass = one chapter: ch14, the smallest leaking chapter that still ships (ch01 is hand-assembled).
- Changed 5 files: work/sst6/ch14/ship/1.json, ship/2.json, ship/4.json, ship/5.json, deep.json. 14 questions repaired (4 ship + 10 deep incl. 2 extras); answers, prompts and option counts unchanged.
- Before: distractors carried only/every/must/without while the key had none, e.g. ch14-l4-a2 "Only milking their cows / Only selling… / Only building a factory" and deep 3.1 "only selling/repairing/power work is a service".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Collecting milk for middlemen to process", "The stall, because selling is a service" (leaves out the other two services); why lines rewritten to match the new option text.
- Also fixed two why lines in touched deep questions that described the wrong option (3.0 fruit-vendor, 4.2 stop-making-products).
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch14 ship+deep sources: 14 leaking MCQs of 46 before, 0 after. JSON parses; no duplicate options; no key longest-by-far; ship why keys = distractor set.
- Looked at: lesson concept text for ch14 l1–l5 (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01–ch13 of class6-sst still leak (live ch09 34, ch10 29, ch11 27 worst); next teach pass can take another chapter the same way.


## Terry drop 2026-12-22-teach-class6-sst-2 - 2026-12-22T05:36:52Z (commit 418194ed)
files: work/sst6/ch06/ship/2.json, work/sst6/ch06/ship/5.json, work/sst6/ch06/deep.json
# teach — 2026-12-22-teach-class6-sst-2 (#16 tone leak, ch06 only)
- Queue head #16 (class6-sst); live pack scan today: 267/622 MCQs leak, ch14 now 0 after the 01:45 drop, ch06 next smallest shipping chapter at 12/44 (ch01 is hand-assembled).
- Changed 3 files: work/sst6/ch06/ship/2.json, ship/5.json, deep.json. 12 questions repaired (2 ship + 10 deep incl. 4 case extras); answers, prompts, key text and option counts unchanged.
- Before: distractors carried only/every/without while the key had none, e.g. ch6-l5-a2 "Rivers were used only for fishing / only for boats" and deep 5 "traders used land and rivers only".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Rivers gave people fish, and the soil stayed poor", "Harappan traders used land and river routes, leaving the sea unused"; why lines rewritten to match.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch06 ship+deep sources: 12 leaking MCQs of 50 before, 0 after.
- Also measured: JSON parses; no duplicate options; no key longest-by-far; ship why keys = distractor set; prompts/answers/key text byte-identical to source.
- Looked at: lesson concept text for ch06 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01-ch05 and ch07-ch13 of class6-sst still leak (live ch09 34, ch10 27, ch13 26 worst); next teach pass can take another chapter the same way.


## Terry drop 2026-12-22-teach-class6-sst-3 - 2026-12-22T11:31:16Z (commit a9f7c5c4)
files: work/sst6/ch02/ship/1.json, work/sst6/ch02/ship/3.json, work/sst6/ch02/ship/4.json, work/sst6/ch02/deep.json
# teach — 2026-12-22-teach-class6-sst-3 (#16 tone leak, ch02 only)
- Queue head #16 (class6-sst); live pack scan today: 264/659 MCQs leak, ch14 and ch06 now 0 after today's drops, ch02 next (16 live, tied smallest with ch05; ch01 is hand-assembled). One pass = one chapter.
- Changed 4 files: work/sst6/ch02/ship/1.json, ship/3.json, ship/4.json, deep.json. 16 questions repaired (4 ship + 12 deep incl. 5 case extras); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/never while the key had none, e.g. "The Northern Hemisphere contains only oceans and no continents", "Always as one continent / Always as two continents".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "The Northern Hemisphere is covered by oceans, with continents in the south", "Usually as one continent, Eurasia" / "Split into two by all counting methods"; why lines rewritten to match the new option text.
- Also fixed misaligned why lines in touched deep questions (1-case q0 brown/blue, 6 q3 blame/wait, 6 q3 clean-while-dumping) that described a different option.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch02 ship+deep sources: 16 leaking MCQs of 50 before, 0 after. JSON parses; no duplicate options; no key longest-by-far among touched questions except pre-existing deep 5-case; ship why keys = distractor set.
- Looked at: lesson concept text for ch02 l1–l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01, ch03–ch05 and ch07–ch13 of class6-sst still leak (live ch09 34, ch10 29, ch11 27 worst; ch05 next smallest at 16); next teach pass can take another chapter the same way.


## Terry drop 2026-12-23-teach-class6-sst - 2026-12-22T23:31:18Z (commit 1ef9e229)
files: work/sst6/ch05/deep.json, work/sst6/ch05/ship/1.json, work/sst6/ch05/ship/3.json, work/sst6/ch05/ship/4.json, work/sst6/ch05/ship/6.json, work/sst6/ch05/ship/boss.json
# teach — 2026-12-23-teach-class6-sst (#16 tone leak, ch05 only)
- Queue head #16 (class6-sst); live pack scan today: 239/622 MCQs leak, ch02/ch06/ch14 now 0, ch05 next smallest (15/36 live). One pass = one chapter.
- Changed 6 files: work/sst6/ch05/deep.json, ship/1.json, ship/3.json, ship/4.json, ship/6.json, ship/boss.json. 17 questions repaired (11 deep incl. 3 case extras, 6 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Only old texts", "It lists only one region in all India", "Bharata always meant the whole region".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Old texts, inscriptions and maps showing modern India's borders", "It lists regional names from a single part of India", "Bharata meant the whole region from the start"; why lines rewritten to match the new option text.
- Also fixed misaligned why lines in touched deep questions (Mahābhārata regions, Haryana/Assam, Reena case, Bhārata north/south, Xuanzang) that described a different option.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch05 ship+deep sources: 17 leaking MCQs of 40 before, 0 after. JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.28; ship why keys = distractor set.
- Looked at: lesson concept text for ch05 l1–l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01, ch03–ch04 and ch07–ch13 of class6-sst still leak (live ch09 34, ch10 27, ch13 26 worst; ch01 next smallest at 5, hand-assembled); next teach pass can take another chapter the same way.


## Terry drop 2026-12-23-teach-class6-sst-2 - 2026-12-23T05:38:18Z (commit f9e80fd1)
files: work/sst6/ch04/deep.json, work/sst6/ch04/ship/2.json, work/sst6/ch04/ship/4.json
# teach — 2026-12-23-teach-class6-sst-2 (#16 tone leak, ch04 only)
- Queue head #16 (class6-sst); live pack scan today: 233 leaking MCQs, ch02/ch06/ch14 at 0, ch05 at 1, ch04 next smallest shipping chapter at 20/43 live (ch01 hand-assembled, 5). One pass = one chapter.
- Changed 3 files: work/sst6/ch04/deep.json, ship/2.json, ship/4.json. 20 questions repaired (17 deep incl. 8 case extras, 3 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Use only the photograph because pictures give every detail", "All societies used only the Gregorian calendar", "Add the dates only".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Use the photograph and skip the diary, since pictures show the celebration", "Cultures shared a single measuring system for time", "Add the dates, then add one"; why lines rewritten to match the new option text.
- Also realigned misaligned why lines in touched deep questions (family celebration, dug-up place, historian/experts, missing piece, cave paintings) that described a different option, and removed a "the chapter says" why.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch04 ship+deep sources: 20 leaking MCQs of 45 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.07; ship why keys = distractor set; prompts/answers/key text identical for all 45 questions.
- Looked at: lesson concept text for ch04 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01, ch03, ch07-ch13 of class6-sst still leak (live ch09 34, ch10 29, ch11 27 worst; ch03/ch07 next smallest at 21); next teach pass can take another chapter the same way.


## Terry drop 2026-12-23-teach-class6-sst-3 - 2026-12-23T11:31:26Z (commit 2a8b03b1)
files: work/sst6/ch03/deep.json, work/sst6/ch03/ship/1.json, work/sst6/ch03/ship/3.json, work/sst6/ch03/ship/4.json, work/sst6/ch03/ship/6.json
# teach — 2026-12-23-teach-class6-sst-3 (#16 tone leak, ch03 only)
- Queue head #16 (class6-sst); live pack scan today: 216 leaking MCQs book-wide, ch02/ch06/ch14 at 0, ch04 at 3, ch05 at 1, ch03 next at 21/56 (ch01 hand-assembled, 5). One pass = one chapter.
- Changed 5 files: work/sst6/ch03/deep.json, ship/1.json, ship/3.json, ship/4.json, ship/6.json. 21 questions repaired (14 deep incl. 2 case extras, 7 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "People can adapt only to the plain", "The Ganga is the only river on the map", "Plateaus never have soil, because they are made of rock".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "People adapted to the plain, leaving the other two empty", "The Ganga flows into these smaller rivers", "Plateaus have bare rock instead of soil"; why lines rewritten to match the new option text.
- Also realigned swapped why lines in deep lesson 1 q2 (plateau-height why sat on the below-hills option).
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch03 ship+deep sources: 21 leaking MCQs of 56 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.31; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch03 l1-l6 and the deep case passage (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01, ch07-ch13 of class6-sst still leak (live ch09 34, ch10 29, ch11 27 worst; ch07 next smallest at 21); next teach pass can take another chapter the same way.


## Terry drop 2026-12-24-teach-class6-sst - 2026-12-23T23:30:56Z (commit c8d05a2d)
files: work/sst6/ch07/deep.json, work/sst6/ch07/ship/1.json, work/sst6/ch07/ship/2.json, work/sst6/ch07/ship/3.json, work/sst6/ch07/ship/boss.json
# teach — 2026-12-24-teach-class6-sst (#16 tone leak, ch07 only)
- Queue head #16 (class6-sst); live pack scan today: 188 leaking MCQs book-wide, ch02/ch06/ch14 at 0, ch07 next at 20/47 live (ch01 hand-assembled, 5). One pass = one chapter.
- Changed 5 files: work/sst6/ch07/deep.json, ship/1.json, ship/2.json, ship/3.json, ship/boss.json. 21 questions repaired (15 deep incl. 6 case extras, 6 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "People wrote new versions every year", "Only the Bharatas had rulers", "Trust one side without hearing the other".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "People wrote fresh versions of the hymns as time passed", "One ruler governed the janas together", "Trust one side and set the other side aside"; why lines rewritten to match the new option text.
- Also realigned misaligned why lines in touched deep questions (unity game, bird/ātman, Sangha map, ahimsa play, anekāntavāda, 2011 tribes, chief/property) that described a different option.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch07 ship+deep sources: 21 leaking MCQs of 53 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.23; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch07 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01 and ch08-ch13 of class6-sst still leak (live ch09 34, ch10 27, ch13 26 worst; ch12 next smallest at 22); next teach pass can take another chapter the same way.


## Terry drop 2026-12-24-teach-class6-sst-2 - 2026-12-24T05:30:47Z (commit c9edb221)
files: work/sst6/ch12/deep.json, work/sst6/ch12/ship/1.json, work/sst6/ch12/ship/4.json, work/sst6/ch12/ship/6.json, work/sst6/ch12/ship/boss.json
# teach — 2026-12-24-teach-class6-sst-2 (#16 tone leak, ch12 only)
- Queue head #16 (class6-sst); live pack scan today: 175 leaking MCQs book-wide, ch12 next smallest leaking chapter at 22/51 live (ch01 hand-assembled, 5). One pass = one chapter.
- Changed 5 files: work/sst6/ch12/deep.json, ship/1.json, ship/4.json, ship/6.json, ship/boss.json. 23 questions repaired (7 ship, 12 deep, 4 case extras); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without while the key had none, e.g. "Only rural areas need complex governance", "Every State must use exactly the same method", "They only came because they knew every person inside".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Rural areas need more complex governance than urban areas", "States use exactly the same method for ward work", "They came because they knew the people inside the house"; why lines rewritten to match.
- Also realigned swapped why lines in deep 1-case q0 (Union Government / information-after-decisions) and positional why lines in deep 1 q0.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch12 ship+deep+case sources: 23 leaking MCQs of 57 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.30; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch12 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01, ch08-ch11 and ch13 of class6-sst still leak (live ch09 34, ch10 29, ch11 27, ch13 27, ch08 26); next teach pass can take ch08 the same way.


## Terry drop 2026-12-24-teach-class6-sst-3 - 2026-12-24T11:31:14Z (commit ff9adc8a)
files: work/plain/class6-sst.json, work/sst6/ch08/deep.json, work/sst6/ch08/ship/1.json, work/sst6/ch08/ship/2.json, work/sst6/ch08/ship/3.json, work/sst6/ch08/ship/4.json, work/sst6/ch08/ship/5.json, work/sst6/ch08/ship/boss.json
# teach — 2026-12-24-teach-class6-sst-3 (#16 tone leak, ch08 only)
- Queue head #16 (class6-sst); live pack scan today: 155 leaking MCQs book-wide, ch08 next at 26 live (ch01 hand-assembled, 5). One pass = one chapter; scan included work/plain/class6-sst.json as the PLAYBOOK note directs.
- Changed 8 files: work/sst6/ch08/deep.json, ship/1.json, ship/2.json, ship/3.json, ship/4.json, ship/5.json, ship/boss.json, work/plain/class6-sst.json. 30 questions repaired (19 deep incl. 7 case extras, 10 ship, 1 plain override card); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Every place in India has the same food, dress and language", "Only whole grains in every dish", plain "Hearing only one language".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Places in India share the same food, dress and language", "Whole grains as the base of dishes", "Hearing a language you already know"; why lines rewritten to match the new option text.
- Also realigned misaligned why lines in touched deep questions (2 q0 new-ingredient/region, 2 case q2 shared-ingredients) that described a different option.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch08 ship+deep sources: 29 leaking MCQs of 43 before, 0 after; live ch8 reads 26 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio 1.55 (pre-existing ch8-l5-a9, unchanged); ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical; plain file has exactly one card changed.
- Looked at: lesson concept text for ch08 l1-l5 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01 and ch09-ch11, ch13 of class6-sst still leak (live ch09 34, ch10 29, ch11 27, ch13 27; ch12 has 2 left from work/plain); next teach pass can take ch11 or ch13 the same way.


## Terry drop 2026-12-25-teach-class6-sst - 2026-12-24T23:31:08Z (commit 83eec59e)
files: work/plain/class6-sst.json, work/sst6/ch11/deep.json, work/sst6/ch11/ship/1.json, work/sst6/ch11/ship/6.json, work/sst6/ch11/ship/boss.json
# teach — 2026-12-25-teach-class6-sst (#16 tone leak, ch11 only)
- Queue head #16 (class6-sst); live pack scan today: 129 leaking MCQs book-wide, ch11 next smallest remaining chapter at 24/47 live (ch01 hand-assembled, 5). One pass = one chapter.
- Changed 5 files: work/sst6/ch11/deep.json, ship/1.json, ship/6.json, ship/boss.json, work/plain/class6-sst.json. 28 questions repaired (20 deep incl. 6 case extras, 7 ship, 1 plain override card ch11-l2-a8); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without while the key had none, e.g. "They matter only when villages become towns", "It is a council that only keeps records", plain "Secretaries leave meetings without being called".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "They matter when villages grow into towns", "It is a council that keeps records", "Secretaries stop calling meetings"; why lines rewritten to match the new option text.
- Also realigned misaligned why lines in touched deep questions (water case, Patwari case, Tarangfal, Hiware Bazar drought, State A/B, Samiti plans) that described a different option.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch11 ship+deep sources: 27 leaking MCQs of 52 before, 0 after; live ch11 reads 24 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio 1.31; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical; plain file has exactly one card changed.
- Looked at: lesson concept text for ch11 l1–l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01 and ch09, ch10, ch13 of class6-sst still leak (live ch09 34, ch10 27, ch13 26; ch12 has 2 left from work/plain, ch03/ch04/ch05 a few); next teach pass can take ch13 the same way.


## Terry drop 2026-12-25-teach-class6-sst-2 - 2026-12-25T05:31:03Z (commit 0f284608)
files: work/sst6/ch13/deep.json, work/sst6/ch13/ship/2.json, work/sst6/ch13/ship/3.json, work/sst6/ch13/ship/4.json, work/sst6/ch13/ship/5.json, work/sst6/ch13/ship/6.json, work/sst6/ch13/ship/boss.json
# teach — 2026-12-25-teach-class6-sst-2 (#16 tone leak, ch13 only)
- Queue head #16 (class6-sst; ch11 done last pass); live pack scan today: 104 leaking MCQs book-wide, ch13 next smallest remaining chapter at 27/55 live (ch01 hand-assembled, 5). One pass = one chapter.
- Changed 7 files: work/sst6/ch13/deep.json, ship/2.json, ship/3.json, ship/4.json, ship/5.json, ship/6.json, ship/boss.json. 28 questions repaired (21 deep incl. 5 case extras, 7 ship); prompts, answers, key text and option counts unchanged. work/plain/class6-sst.json scanned: 0 leaking cards, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Money must change hands for this to be an exchange", "They always involve a fee", "Only children" / "Only city officials".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Cash payment is what makes this an exchange", "They involve a fee for advice", "Children" / "City officials"; why lines rewritten to match the new option text.
- Also realigned misaligned why lines in touched deep questions (Geeta salary, fee case, Rohan, Anu/Geeta, highway, Rajesh value, langar/prasād, road sweeping) that described a different option; one true-statement distractor (gurudwaras serve food to visitors) made clearly wrong as a paid service.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch13 ship+deep sources: 28 leaking MCQs of 59 before, 0 after; live ch13 reads 27 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.29; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch13 l1–l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01, ch09 and ch10 of class6-sst still leak (live ch09 34, ch10 29; ch11/ch12 have 2 each left, ch03/ch04/ch05 a few); next teach pass can take ch10 the same way.


## Terry drop 2026-12-25-teach-class6-sst-3 - 2026-12-25T11:34:04Z (commit e2f95208)
files: work/sst6/ch10/deep.json, work/sst6/ch10/ship/1.json, work/sst6/ch10/ship/3.json, work/sst6/ch10/ship/4.json, work/sst6/ch10/ship/5.json, work/sst6/ch10/ship/boss.json
# teach — 2026-12-25-teach-class6-sst-3 (#16 tone leak, ch10 only)
- Queue head #16 (class6-sst; ch13 done last pass); live pack scan today: 78 leaking MCQs book-wide, ch10 next remaining chapter at 29/54 live (ch01 hand-assembled, 5). One pass = one chapter.
- Changed 6 files: work/sst6/ch10/deep.json, ship/1.json, ship/3.json, ship/4.json, ship/5.json, ship/boss.json. 29 questions repaired (22 deep incl. 4 case extras, 7 ship); prompts, answers, key text and option counts unchanged. work/plain/class6-sst.json scanned: no ch10 MCQ override, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Obey only laws", "Only making punishment rules", "Because only elected representatives vote in elections."
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Obey laws made for roads", "Making punishment rules for offenders", "Because elected representatives cast the votes in elections."; why lines rewritten to match.
- Also realigned misaligned why lines in touched deep questions (citizens' say, cybercrime court, colony levels, Governor/President, Kalam example) that described a different option.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch10 ship+deep sources: 29 leaking MCQs of 58 before, 0 after; live ch10 reads 29/54 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.32; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch10 l1–l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — ch01 and ch09 of class6-sst still leak (live ch09 34, ch01 5; ch03/ch04/ch05/ch11/ch12/ch13 a few each); next teach pass can take ch09 the same way.


## Terry drop 2026-12-26-teach-class6-sst - 2026-12-25T23:30:33Z (commit 0accce1a)
files: work/plain/class6-sst.json, work/sst6/ch09/deep.json, work/sst6/ch09/ship/1.json, work/sst6/ch09/ship/2.json, work/sst6/ch09/ship/5.json, work/sst6/ch09/ship/6.json
# teach — 2026-12-26-teach-class6-sst (#16 tone leak, ch09 only)
- Queue head #16 (class6-sst; ch10 done last pass); live pack scan today: 54 leaking MCQs book-wide, ch09 the last big chapter at 34/57 live (ch01 hand-assembled, 5). One pass = one chapter.
- Changed 6 files: work/sst6/ch09/deep.json, ship/1.json, ship/2.json, ship/5.json, ship/6.json, work/plain/class6-sst.json. 36 questions repaired (6 ship, 30 deep incl. 9 case extras, 1 plain override card ch9-l2-a2); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "English has a separate word for every relative", "They depended only on themselves", "Communities must stay apart".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "English has more separate family words than Indian languages", "They waited for others to support them", "A child joins one community at a time"; why lines rewritten to match the new option text.
- Also realigned misaligned why lines in touched deep questions (Shalini case, Tenzing case, Bhils/Kamal, Kamal volunteers, food-crisis case) and trimmed that case question's why list from 7 entries to the 4 aligned ones.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch09 ship+deep sources: 36 leaking MCQs of 62 before, 0 after; live ch09 reads 34/57 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.34; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical; plain file has exactly one card changed.
- Looked at: lesson concept text for ch09 l1–l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — class6-sst residuals live: ch01 5 (hand-assembled), ch04 4, ch12 3, ch10/ch11 2 each, ch03/ch05/ch08/ch13 1 each; next teach pass can sweep those residuals or move to the next book.


## Terry drop 2026-12-26-teach-class6-sst-2 - 2026-12-26T05:30:27Z (commit d43f7b43)
files: work/plain/class6-sst.json, work/sst6/ch04/ship/4.json, work/sst6/ch04/deep.json, work/sst6/ch05/deep.json, work/sst6/ch08/ship/4.json, work/sst6/ch10/ship/1.json, work/sst6/ch12/ship/4.json, work/sst6/ch13/deep.json
# teach — 2026-12-26-teach-class6-sst-2 (#16 tone leak, residual sweep)
- Queue head #16 (class6-sst; ch09 done last pass, live ch09 0); live pack scan today: 17 leaking MCQs of 620, of which 12 ship from sources (ch03 1, ch04 4, ch05 1, ch08 1, ch10 1, ch12 3, ch13 1) and 5 are ch01 hand-assembled.
- Changed 8 files: work/plain/class6-sst.json (4 cards), work/sst6/ch04/ship/4.json, work/sst6/ch04/deep.json, work/sst6/ch05/deep.json, work/sst6/ch08/ship/4.json, work/sst6/ch10/ship/1.json, work/sst6/ch12/ship/4.json, work/sst6/ch13/deep.json. 12 questions repaired; prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Every group used the same way", "They can never have any say", "Fort St. George, without nearby land".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Groups shared a single way", "They have no say about them", "Fort St. George, leaving out nearby land"; why lines/keys rewritten to match.
- Also fixed the ch13 langar deep question's true-statement distractor ("Gurudwaras serve food to every visitor") to a clearly wrong paid-service claim, with its why realigned.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over the edited ship/deep files and touched plain cards: 12 leaking questions before, 0 after; live book reads 17 before this drop.
- Also measured: JSON parses; no duplicate options; diff touches only option/why lines; plain key/longest-distractor ratios 0.74-1.02.
- Looked at: lesson concept text for each touched lesson and the deep questions' why lines (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16's class6-sst shipping residuals are swept; ch01's 5 live leaks are hand-assembled (ship sources do not match live wording) and need Ella's hand-assembly route; next teach pass can move to the next book.


## Terry drop 2026-12-26-teach-social-science-g9 - 2026-12-26T11:36:33Z (commit 3812f069)
files: work/social-science-g9/ch02/deep.json
# teach — 2026-12-26-teach-social-science-g9 (#16 tone leak, ch02 only)
- Queue head #16; class6-sst shipping leaks cleared last pass, so next book by live scan is social-science-g9 (291 leaking MCQs), ch02 its smallest chapter at 7/59 live. One pass = one chapter.
- Changed 1 file: work/social-science-g9/ch02/deep.json. 7 deep questions repaired (l1 x3, l2 x1, l6 x3); prompts, answers, key text and option counts unchanged. Ship files scanned, 0 leaks, not in drop; no work/plain file exists for this book.
- Before: distractors carried only/every/always/never while the key had none, e.g. "solid rock always slides easily", "left every piece uphill", "where events never happen".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "keep moving at the same pace over solid rock", "broke the soil and left the pieces uphill", "where events are unlikely"; why lines rewritten to match.
- Also realigned the soil-map question's three why lines, which described different options than the ones they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch02 ship+deep sources: 7 leaking MCQs of 73 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.04; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch02 l1, l2 and l6 plus the l6 matchpairs/truefalse cards (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01 and ch03-ch15 still leak (live ch13 37, ch15 28, ch01 27 worst; ch04 next smallest at 11); also PLAYBOOK asks teach for a plain.py card key, but tools/plain.py is outside teach ownership in SPEC, so that needs Ella or a spec change. Next teach pass can take ch04 the same way.


## Terry drop 2026-12-27-teach-social-science-g9 - 2026-12-27T00:20:17Z (commit cfdabe2e)
files: work/social-science-g9/ch04/deep.json, work/social-science-g9/ch04/ship/3.json, work/social-science-g9/ch04/ship/4.json, work/social-science-g9/ch04/ship/6.json
# teach — 2026-12-27-teach-social-science-g9 (#16 tone leak, ch04 only)
- Queue head #16; last pass cleared social-science-g9 ch02 and named ch04 next smallest. One pass = one chapter.
- Changed 4 files: work/social-science-g9/ch04/deep.json, ship/3.json, ship/4.json, ship/6.json. 13 questions repaired; prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/never/without while the key had none, e.g. "Study only the objects", "Treat every sign as a readable record", "gathering food and never kept animals".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Study the objects and leave the site clues aside", "Treat the signs as a readable record of Harappan life", "gathering food and kept no animals"; why lines/keys rewritten to match.
- Also realigned the ch04 l1 deep question's why lines, which described different options than the ones they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch04 ship+deep sources: 13 leaking MCQs before, 0 after.
- Also measured: JSON parses; no duplicate options; diff touches only option/why lines; prompts/answers/key text identical to base.
- Looked at: lesson concept text for ch04 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01 and ch03, ch05-ch15 still leak (live ch13 37, ch15 28, ch01 27 worst per last pass); next teach pass can take the next smallest chapter the same way.


## Terry drop 2026-12-27-teach-social-science-g9-2 - 2026-12-27T06:20:14Z (commit a2b43911)
files: work/social-science-g9/ch03/deep.json, work/social-science-g9/ch03/ship/1.json, work/social-science-g9/ch03/ship/3.json, work/social-science-g9/ch03/ship/5.json, work/social-science-g9/ch03/ship/6.json, work/social-science-g9/ch03/ship/boss.json
# teach — 2026-12-27-teach-social-science-g9-2 (#16 tone leak, ch03 only)
- Queue head #16; ch02 cleared and ch04 dropped in earlier passes (ch04 still 11 live, awaiting publish), so ch03 is next smallest remaining chapter at 14/53 live, tied with ch06. One pass = one chapter.
- Changed 6 files: work/social-science-g9/ch03/deep.json, ship/1.json, ship/3.json, ship/5.json, ship/6.json, ship/boss.json. 18 questions repaired (10 deep incl. 5 case extras, 8 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Gravity makes every gas settle at the bottom", "Every altitude must have exactly the same mix", "wind always moves towards high pressure".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Gravity sorts the gases into separate layers at the bottom", "Altitudes share exactly the same mix of gases", "wind moves towards high pressure"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in touched deep questions (gravity-stopped case, precipitation case, Punjab flood case) that described a different option.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch03 ship+deep sources: 18 leaking MCQs of 65 before, 0 after; live ch03 reads 14/53 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.26; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch03 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01 and ch05-ch15 still leak (live ch13 33, ch01 26, ch15 25 worst; ch06 next smallest at 14); next teach pass can take ch06 the same way.


## Terry drop 2026-12-27-teach-social-science-g9-3 - 2026-12-27T12:20:20Z (commit 345685c3)
files: work/social-science-g9/ch06/deep.json, work/social-science-g9/ch06/ship/1.json, work/social-science-g9/ch06/ship/2.json, work/social-science-g9/ch06/ship/4.json
# teach — 2026-12-27-teach-social-science-g9-3 (#16 tone leak, ch06 only)
- Queue head #16; ch02/ch04/ch03 cleared in earlier passes, handoff named ch06 next smallest. One pass = one chapter.
- Changed 4 files: work/social-science-g9/ch06/deep.json, ship/1.json, ship/2.json, ship/4.json. 15 questions repaired (11 deep incl. 2 case extras, 4 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "a leader makes every choice", "only elected leaders hold political power", "It protects only voting and election rights".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "a leader decides for the citizens", "elected leaders hold political power in place of the citizens", "It protects voting and election rights, and little else"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in two touched deep questions (polling-station map, residents' next step) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch06 ship+deep sources: 15 leaking MCQs of 47 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.32, unchanged from base; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch06 l1-l4 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01 and ch05, ch07-ch15 still leak (live ch13 33, ch01 26, ch15 25 worst per last pass); next teach pass can take the next smallest chapter the same way.


## Terry drop 2026-12-28-teach-social-science-g9 - 2026-12-28T00:20:21Z (commit 1880bf9b)
files: work/social-science-g9/ch05/deep.json, work/social-science-g9/ch05/ship/1.json, work/social-science-g9/ch05/ship/2.json, work/social-science-g9/ch05/ship/3.json, work/social-science-g9/ch05/ship/4.json
# teach — 2026-12-28-teach-social-science-g9 (#16 tone leak, ch05 only)
- Queue head #16; ch02/ch04/ch03/ch06 cleared in earlier passes, ch05 next smallest remaining chapter at 16/45 live (tied ch10). One pass = one chapter.
- Changed 5 files: work/social-science-g9/ch05/deep.json, ship/1.json, ship/2.json, ship/3.json, ship/4.json. 19 questions repaired (12 deep incl. 5 case extras, 7 ship); prompts, answers, key text and option counts unchanged. Boss scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "it must use formal written laws", "printed books for every village school", "every unit gained a king".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "organised by formal written laws", "printed books for village schools", "units gained kings of their own"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in touched deep questions (customary behaviour, territorial identity, Samatva, jati display, Ashoka edict, women/ascetics) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch05 ship+deep sources: 19 leaking MCQs of 48 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.19; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch05 l1-l4 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01 and ch07-ch15 still leak (live ch13 37, ch15 28, ch01 27 worst; ch10 next smallest at 16); next teach pass can take ch10 the same way.


## Terry drop 2026-12-28-teach-social-science-g9-2 - 2026-12-28T06:20:19Z (commit 5a67d6b7)
files: work/social-science-g9/ch10/deep.json, work/social-science-g9/ch10/ship/5.json, work/social-science-g9/ch10/ship/6.json, work/social-science-g9/ch10/ship/boss.json
# teach — 2026-12-28-teach-social-science-g9-2 (#16 tone leak, ch10 only)
- Queue head #16; ch02/ch03/ch04/ch05/ch06 cleared in earlier passes, handoff named ch10 next smallest. One pass = one chapter.
- Changed 4 files: work/social-science-g9/ch10/deep.json, ship/5.json, ship/6.json, ship/boss.json. 18 questions repaired (12 deep incl. 5 case extras, 6 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Only the eastern coast of India", "every earthquake becomes a cyclone", "The high seas belong only to the nearest coastal country."
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "The eastern coast of India", "an earthquake becomes a cyclone", "The high seas belong to the nearest coastal country."; why lines/keys rewritten to match.
- Also realigned misaligned why lines in touched deep questions (missed high tide, neap-tide case, continuous warnings) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch10 ship+deep sources: 18 leaking MCQs of 64 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.12; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch10 l1, l3, l4, l5 and l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01 and ch07-ch09, ch11-ch15 still leak; next teach pass can take the next smallest chapter the same way.


## Terry drop 2026-12-28-teach-social-science-g9-3 - 2026-12-28T12:20:21Z (commit 71c90d44)
files: work/social-science-g9/ch09/deep.json, work/social-science-g9/ch09/ship/1.json, work/social-science-g9/ch09/ship/5.json, work/social-science-g9/ch09/ship/6.json, work/social-science-g9/ch09/ship/boss.json
# teach — 2026-12-28-teach-social-science-g9-3 (#16 tone leak, ch09 only)
- Queue head #16; ch02-ch06 and ch10 cleared in earlier passes, ch09 next smallest remaining chapter at 18/56 live (tied ch12/ch14). One pass = one chapter.
- Changed 5 files: work/social-science-g9/ch09/deep.json, ship/1.json, ship/5.json, ship/6.json, ship/boss.json. 22 questions repaired (16 deep incl. 4 case extras, 6 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "counts only wishes", "festivals always raise demand", "Raise it without limit".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "counts wishes", "festivals raise demand", "Raise it past any limit"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in two touched deep questions (market-demand total, mango market-supply case) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch09 ship+deep sources: 22 leaking MCQs of 70 before, 0 after; live ch09 reads 18/56 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.30; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch09 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01, ch07-ch08, ch11-ch15 still leak (live ch13 37, ch15 28, ch01 27 worst; ch12/ch14 next smallest at 18); next teach pass can take ch12 the same way.


## Terry drop 2026-12-29-teach-social-science-g9 - 2026-12-29T00:20:21Z (commit a76e39ff)
files: work/social-science-g9/ch12/deep.json, work/social-science-g9/ch12/ship/1.json, work/social-science-g9/ch12/ship/boss.json
# teach — 2026-12-29-teach-social-science-g9 (#16 tone leak, ch12 only)
- Queue head #16; ch02-ch06, ch09 and ch10 cleared in earlier passes, ch12 next smallest remaining chapter at 17/52 live. One pass = one chapter.
- Changed 3 files: work/social-science-g9/ch12/deep.json, ship/1.json, ship/boss.json. 18 questions repaired (16 deep incl. 5 case extras, 2 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Abandon every tradition", "only military resistance", "worshipped without hymns".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Abandon inherited traditions", "military resistance protects communities, and cultural action does not", "worshipped apart from hymns and singing"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in three touched deep questions (town resilience, ruler facing an invader, temple record) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch12 ship+deep sources: 18 leaking MCQs of 66 before, 0 after; live ch12 reads 17/52 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.26; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch12 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01, ch07-ch08, ch11, ch13-ch15 still leak (live ch13 33, ch01 26, ch15 25 worst; ch14 next smallest at 18); next teach pass can take ch14 the same way.


## Terry drop 2026-12-29-teach-social-science-g9-2 - 2026-12-29T06:20:20Z (commit ea49e943)
files: work/social-science-g9/ch14/deep.json, work/social-science-g9/ch14/ship/1.json, work/social-science-g9/ch14/ship/2.json, work/social-science-g9/ch14/ship/3.json, work/social-science-g9/ch14/ship/5.json, work/social-science-g9/ch14/ship/6.json
# teach — 2026-12-29-teach-social-science-g9-2 (#16 tone leak, ch14 only)
- Queue head #16; ch02-ch06, ch09, ch10 and ch12 cleared in earlier passes, ch14 next smallest remaining chapter at 18/47 live. One pass = one chapter.
- Changed 6 files: work/social-science-g9/ch14/deep.json, ship/1.json, ship/2.json, ship/3.json, ship/5.json, ship/6.json. 21 questions repaired (14 deep incl. 5 case extras, 7 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Plan only later", "They can save money without income", "Every loss is covered without limits".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Put off planning, because five years is enough time", "They can save money from income they have not received", "Losses are covered, whatever they may be"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in one touched deep question (premium pool) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch14 ship+deep sources: 21 leaking MCQs of 56 before, 0 after; live ch14 reads 18/47 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.31; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch14 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01, ch07-ch08, ch11, ch13 and ch15 still leak (live ch13 37, ch15 28, ch01 27 worst; ch11 next smallest at 20); next teach pass can take ch11 the same way.


## Terry drop 2026-12-29-teach-social-science-g9-3 - 2026-12-29T12:20:21Z (commit c62f642c)
files: work/social-science-g9/ch11/deep.json, work/social-science-g9/ch11/ship/1.json, work/social-science-g9/ch11/ship/3.json, work/social-science-g9/ch11/ship/5.json, work/social-science-g9/ch11/ship/boss.json
# teach — 2026-12-29-teach-social-science-g9-3 (#16 tone leak, ch11 only)
- Queue head #16; ch02-ch06, ch09, ch10, ch12 and ch14 cleared in earlier passes, ch11 next smallest remaining chapter at 20/56 live. One pass = one chapter.
- Changed 5 files: work/social-science-g9/ch11/deep.json, ship/1.json, ship/3.json, ship/5.json, ship/boss.json. 24 questions repaired (18 deep incl. 6 case extras, 6 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Deserts must always be extremely hot", "Only plants and animals", "They always serve as barriers for wildlife".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Deserts are extremely hot places, like the Sahara", "Plants and animals", "They serve as barriers for wildlife"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in eight touched deep questions (map comparison, desert project, pond plants, ocean heat, conservation plan, sacred grove, forest rights, GI tag) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch11 ship+deep sources: 24 leaking MCQs of 65 before, 0 after; live ch11 reads 20/56 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.30; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch11 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01, ch07-ch08, ch13 and ch15 still leak (live ch13 37, ch15 28, ch01 27 worst; ch07/ch08 next smallest at 23); next teach pass can take ch07 the same way.


## Terry drop 2026-12-30-teach-social-science-g9 - 2026-12-30T00:20:21Z (commit 7fb84f00)
files: work/social-science-g9/ch07/deep.json, work/social-science-g9/ch07/ship/1.json, work/social-science-g9/ch07/ship/2.json, work/social-science-g9/ch07/ship/5.json, work/social-science-g9/ch07/ship/6.json
# teach — 2026-12-30-teach-social-science-g9 (#16 tone leak, ch07 only)
- Queue head #16; ch02-ch06, ch09-ch12 and ch14 cleared in earlier passes, ch07 next smallest remaining chapter at 23/57 live (tied ch08). One pass = one chapter.
- Changed 5 files: work/social-science-g9/ch07/deep.json, ship/1.json, ship/2.json, ship/5.json, ship/6.json. 24 questions repaired (20 deep incl. 3 case extras, 4 ship); prompts, answers, key text and option counts unchanged.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "They must travel back to vote in person", "Elections happen only once", "Political parties would decide the winners without voters casting ballots".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "They travel back to their constituency to vote in person", "Elections happen a single time", "Political parties would decide the winners in place of voters casting ballots"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in four touched deep questions (money promise, government worker, caste appeal, home-voting delay) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch07 ship+deep sources: 24 leaking MCQs of 65 before, 0 after; live ch07 reads 23/57 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.27; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch07 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01, ch08, ch13 and ch15 still leak (live ch13 37, ch15 28, ch01 27, ch08 23; ch09 has 1 live residual); next teach pass can take ch08 the same way.


## Terry drop 2026-12-30-teach-social-science-g9-2 - 2026-12-30T06:20:20Z (commit b88b1d75)
files: work/social-science-g9/ch13/deep.json, work/social-science-g9/ch13/ship/1.json, work/social-science-g9/ch13/ship/3.json, work/social-science-g9/ch13/ship/4.json, work/social-science-g9/ch13/ship/5.json, work/social-science-g9/ch13/ship/6.json, work/social-science-g9/ch13/ship/boss.json
# teach: social-science-g9 ch13 tone leak (#16)

- Queue: #16 absolute-qualifier leak, next worst chapter after ch07 (01:45 today, taken); live pack ch13 leaked 33/59 MCQs.
- Changed: 7 files (ch13/deep.json, ship/1,3,4,5,6,boss.json); ship/2 had no leak and is untouched.
- Repaired 41 questions: 66 distractors carrying only/every/must/always/without/never while the key had none.
- Each replacement is a wrong belief the lesson rules out (e.g. governance as institutions exercising political power; implementation checked at the final stage), not a deleted absolute.
- Example: "Implementation is never evaluated." -> "Implementation is left unevaluated."; "Serve only places near government offices." -> "Serve places near government offices first and foremost."
- Ship why-dict keys updated to the new option text; prompts, keys, answers and option counts unchanged.
- Measured: source scan 41 leaking of 79 option questions before, 0 after; JSON parses; why keys match options.
- Not run here: lesson-audit/validate-pack on a rebuilt pack (Ella's gate on the merged tree).
- Left: ch01 (26 live), ch08 (22), ch15 (25) and ch09 (1) still leak in the live pack; ch07 source repaired earlier today.


## Terry drop 2026-12-30-teach-social-science-g9-3 - 2026-12-30T12:20:21Z (commit a2238db7)
files: work/social-science-g9/ch08/deep.json, work/social-science-g9/ch08/ship/1.json, work/social-science-g9/ch08/ship/2.json, work/social-science-g9/ch08/ship/3.json, work/social-science-g9/ch08/ship/4.json, work/social-science-g9/ch08/ship/boss.json
# teach — 2026-12-30-teach-social-science-g9-3 (#16 tone leak, ch08 only)
- Queue head #16; ch02-ch07, ch09-ch14 cleared in earlier passes and ch13 taken at 09:45 today, so ch08 is next smallest remaining chapter at 22 live per handoff. One pass = one chapter.
- Changed 6 files: work/social-science-g9/ch08/deep.json, ship/1.json, ship/2.json, ship/3.json, ship/4.json, ship/boss.json. 25 questions repaired (15 deep incl. 5 case extras, 10 ship); prompts, answers, key text and option counts unchanged. Ship/5 scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "More barley always made more wheat possible", "Only how quickly the village reaches its decision", "A mixed economy has only planned features".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "More barley made more wheat possible as well", "How quickly the village can reach its decision", "A mixed economy has planned features in the main"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in five touched deep questions (barley/wheat change, wastage, family resources case, farm production rule, bakery target) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch08 ship+deep sources: 25 leaking MCQs of 60 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.32, unchanged from base; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch08 l1-l5 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01 and ch15 still leak (live ch01 26, ch15 25 per handoff), plus ch09's 1 live residual; next teach pass can take ch15 the same way.


## Terry drop 2026-12-31-teach-social-science-g9 - 2026-12-31T00:20:22Z (commit 901dec50)
files: work/social-science-g9/ch15/deep.json, work/social-science-g9/ch15/ship/1.json, work/social-science-g9/ch15/ship/4.json, work/social-science-g9/ch15/ship/6.json, work/social-science-g9/ch15/ship/boss.json
# teach — 2026-12-31-teach-social-science-g9 (#16 tone leak, ch15 only)
- Queue head #16; ch02-ch14 cleared in earlier passes, ch15 next remaining chapter (live ch15 25, ch01 26 per handoff). One pass = one chapter.
- Changed 5 files: work/social-science-g9/ch15/deep.json, ship/1.json, ship/4.json, ship/6.json, ship/boss.json. 30 questions repaired (23 deep incl. 9 case extras, 7 ship); prompts, answers, key text and option counts unchanged. Ship/2, ship/3 and ship/5 scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "They must fail because they lack formal qualifications", "It needs only a good business idea", "Put every rupee of profit back into trade alone".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "They will fail because they lack formal qualifications", "It needs a good business idea, and little else", "Put the profit back into trade alone, in full"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in fourteen touched deep questions (cooperative unequal sharing, profit comparison, innovation, missing factor, Oberoi learning and growth, seller's first step, price/profit plan, unwanted food, cause of loss, four areas, failure, startup map, merchant's share) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch15 ship+deep sources: 30 leaking MCQs of 71 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.27; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch15 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — social-science-g9 ch01 still leaks (live 26 per handoff), plus ch09's 1 live residual; next teach pass can take ch01 the same way, finishing the book.


## Terry drop 2026-12-31-teach-social-science-g9-2 - 2026-12-31T06:20:19Z (commit 036d42ca)
files: work/social-science-g9/ch01/deep.json, work/social-science-g9/ch01/ship/1.json, work/social-science-g9/ch01/ship/3.json, work/social-science-g9/ch01/ship/4.json, work/social-science-g9/ch01/ship/6.json, work/social-science-g9/ch01/ship/boss.json
# teach — 2026-12-31-teach-social-science-g9-2 (#16 tone leak, ch01 only)
- Queue head #16; ch02-ch15 cleared in earlier passes, ch01 is the last remaining chapter (live 26 per handoff). One pass = one chapter.
- Changed 6 files: work/social-science-g9/ch01/deep.json, ship/1.json, ship/3.json, ship/4.json, ship/6.json, ship/boss.json. 32 questions repaired (25 deep incl. 6 case extras, 7 ship); prompts, answers, key text and option counts unchanged. Ship/2 and ship/5 scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "All homes must lose power", "Nature has separate parts that never affect each other", "To study only the past".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Homes across the town lose power, because one part controls the rest", "Nature has separate parts that stay apart from each other", "To study the past on its own"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in six touched deep questions (meal connection, electricity failure, interviews unavailable, four-discipline plan, settlement investigation, folklore/revenue sources) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch01 ship+deep sources: 32 leaking MCQs of 68 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.28; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch01 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 social-science-g9 source chapters ch01-ch15 now all de-leaked; ch09's 1 live residual noted in earlier handoffs may still show until its source/publish state is checked. Next teach pass takes the next PLAYBOOK teach item.


## Terry drop 2026-12-31-teach-science-g7 - 2026-12-31T12:20:21Z (commit 7223a3b4)
files: work/science-g7/ch12/deep.json, work/science-g7/ch12/ship/3.json, work/science-g7/ch12/ship/4.json, work/science-g7/ch12/ship/boss.json
# teach — 2026-12-31-teach-science-g7 (#16 tone leak, ch12 only)
- Queue head #16; social-science-g9 ch01-ch15 source chapters cleared in earlier passes, so next book is science-g7 (203 live leaking MCQs, worst remaining), ch12 its smallest chapter at 8 live. One pass = one chapter.
- Changed 4 files: work/science-g7/ch12/deep.json, ship/3.json, ship/4.json, ship/boss.json. 8 questions repaired (4 deep incl. 3 case extras, 4 ship); prompts, answers, key text and option counts unchanged. Ship/1, ship/2, ship/5 and ship/6 scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/never while the key had none, e.g. "Distance never affects how large things look", "Stars appear only during the monsoon season", "Only a few hours".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Distance leaves apparent size unchanged, near or far", "Stars appear at sunset in the monsoon season and stay away in other months", "A few hours, because June days are short in the north"; why lines/keys rewritten to match.
- Also realigned the solar-eclipse case question's why lines, which described different options than the ones they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch12 ship+deep sources: 8 leaking MCQs of 51 before, 0 after; live ch12 reads 8 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.13; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch12 l3-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — science-g7 ch01-ch11 still leak (live ch01 36, ch06 34 worst; ch04 next smallest at 9); next teach pass can take ch04 the same way.


## Terry drop 2027-01-01-teach-science-g7 - 2027-01-01T00:20:22Z (commit d98e42cf)
files: work/science-g7/ch04/deep.json, work/science-g7/ch04/ship/1.json, work/science-g7/ch04/ship/3.json, work/science-g7/ch04/ship/6.json
# teach — 2027-01-01-teach-science-g7 (#16 tone leak, ch04 only)
- Queue head #16; science-g7 ch12 cleared last pass, ch04 was next smallest at 9 live. One pass = one chapter.
- Changed 4 files: work/science-g7/ch04/deep.json, ship/1.json, ship/3.json, ship/6.json. 11 questions repaired (7 deep incl. 3 case extras, 4 ship); prompts, answers, key text and option counts unchanged. Ship/2, ship/4, ship/5 and boss scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/without while the key had none, e.g. "It reacts with the water only and not with oxygen", "Every material conducts electricity equally well", "An alloy mixes only non-metals with others".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "It reacts with the water and leaves the oxygen in the air alone", "Materials conduct electricity equally well, metal or not", "An alloy mixes non-metals together, with no metal in it"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in two touched deep questions (dry-air gate case, alloy samples) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch04 ship+deep sources: 11 leaking MCQs of 52 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.24; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch04 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — science-g7 ch01-ch03, ch05-ch11 still leak (live ch01 36, ch06 34 worst per handoff); next teach pass can take the next smallest chapter the same way.


## Terry drop 2027-01-01-teach-science-g7-2 - 2027-01-01T06:20:20Z (commit 204da17a)
files: work/science-g7/ch11/deep.json, work/science-g7/ch11/ship/2.json, work/science-g7/ch11/ship/6.json
# teach — 2027-01-01-teach-science-g7-2 (#16 tone leak, ch11 only)
- Queue head #16; science-g7 ch12 and ch04 cleared in earlier passes, ch11 next smallest at 10 live. One pass = one chapter.
- Changed 3 files: work/science-g7/ch11/deep.json, ship/2.json, ship/6.json. 10 questions repaired (7 deep incl. 1 case extra, 3 ship); prompts, answers, key text and option counts unchanged. Ship/1, ship/3, ship/4, ship/5 and boss scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/always/without/never while the key had none, e.g. "The Moon is visible only on sunny nights", "Light always bends around corners", "Both only make far-away things look bigger".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "The Moon is visible at night, so it gives out light itself", "Light bends around corners to reach a screen", "Both make far-away things look bigger for the viewer"; why lines/keys rewritten to match.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch11 ship+deep sources: 10 leaking MCQs of 49 before, 0 after; live ch11 reads 10/45 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.17; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch11 l1, l2, l4, l5 and l6 and the deep case passage (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — science-g7 ch01-ch03, ch05-ch10 still leak (live ch01 36, ch06 34 worst; ch03/ch10 next smallest at 12); next teach pass can take ch03 the same way.


## Terry drop 2027-01-01-teach-science-g7-3 - 2027-01-01T12:20:22Z (commit 26955a70)
files: work/science-g7/ch03/deep.json, work/science-g7/ch03/ship/1.json, work/science-g7/ch03/ship/2.json, work/science-g7/ch03/ship/5.json
# teach — 2027-01-01-teach-science-g7-3 (#16 tone leak, ch03 only)
- Queue head #16; science-g7 ch12, ch04 and ch11 cleared in earlier passes, ch03 next smallest at 12 live (tied ch10). One pass = one chapter.
- Changed 4 files: work/science-g7/ch03/deep.json, ship/1.json, ship/2.json, ship/5.json. 12 questions repaired (9 deep incl. 4 case extras, 3 ship); prompts, answers, key text and option counts unchanged. Ship/3, ship/4, ship/6 and boss scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Begin the generator experiment without reading any danger signs", "Only a battery of joined cells gives energy", "Batteries are the only way to make a lamp glow".
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Begin the generator experiment and skip the danger signs nearby", "Energy comes from cells after they are joined together", "Batteries are the way lamps are made to glow at home"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in three touched deep questions (generator replacement, single-cell battery, switch position) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch03 ship+deep sources: 12 leaking MCQs of 51 before, 0 after; live ch03 reads 12/48 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.38; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch03 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — science-g7 ch01, ch02, ch05-ch10 still leak (live ch01 36, ch06 34 worst; ch10 next smallest at 12); next teach pass can take ch10 the same way.


## Terry drop 2027-01-02-teach-science-g7 - 2027-01-02T00:20:22Z (commit 969cee7f)
files: work/science-g7/ch10/deep.json, work/science-g7/ch10/ship/3.json, work/science-g7/ch10/ship/6.json
# teach — 2027-01-02-teach-science-g7 (#16 tone leak, ch10 only)
- Queue head #16; science-g7 ch12, ch04, ch11 and ch03 cleared in earlier passes, ch10 next smallest at 12 live. One pass = one chapter.
- Changed 3 files: work/science-g7/ch10/deep.json, ship/3.json, ship/6.json. 13 questions repaired (10 deep incl. 4 case extras, 3 ship); prompts, answers, key text and option counts unchanged. Ship/1, ship/2, ship/4, ship/5 and boss scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/without while the key had none, e.g. "In every green part", "It happens only in a leaf.", "Only one tube may turn milky."
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Spread across green parts", "It happens in a leaf and nowhere else in the plant.", "One tube may turn milky while the other stays clear."; why lines/keys rewritten to match.
- Also realigned misaligned why lines in two touched deep questions (Pot C moved into sunlight, germinating-seed tubes) that described different options than the ones they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch10 ship+deep sources: 13 leaking MCQs of 55 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.00; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch10 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — science-g7 ch01, ch02, ch05-ch09 still leak (live ch01 36, ch06 34 worst per handoff); next teach pass can take the next smallest chapter the same way.


## Terry drop 2027-01-02-teach-science-g7-2 - 2027-01-02T06:20:23Z (commit b3774dba)
files: work/science-g7/ch09/deep.json, work/science-g7/ch09/ship/1.json, work/science-g7/ch09/ship/2.json, work/science-g7/ch09/ship/5.json
# teach — 2027-01-02-teach-science-g7-2 (#16 tone leak, ch09 only)
- Queue head #16; science-g7 ch12, ch04, ch11, ch03 and ch10 cleared in earlier passes, ch09 next smallest at 14 live. One pass = one chapter.
- Changed 4 files: work/science-g7/ch09/deep.json, ship/1.json, ship/2.json, ship/5.json. 14 questions repaired (10 deep incl. 4 case extras, 4 ship); prompts, answers, key text and option counts unchanged. Ship/3, ship/4, ship/6 and boss scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "All animals must drink mother's milk to get their food", "Every particle passes unchanged into the alveoli.", "Skin only, because adult frogs no longer use their lungs."
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Animals get their food by drinking milk, like infants do", "The particles pass unchanged into the alveoli.", "Skin, because adult frogs stop using their lungs as they grow"; why lines/keys rewritten to match.
- Also realigned misaligned why lines in two touched deep case questions (teeth crushing, Meena's dusty road) that described different options than the ones they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch09 ship+deep sources: 14 leaking MCQs of 52 before, 0 after; live ch09 reads 14/48 before this drop.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.17; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch09 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run from here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — science-g7 ch01, ch02, ch05-ch08 still leak (live ch01 36, ch06 34 worst; ch02/ch08 next smallest at 15); next teach pass can take ch02 the same way.


## Terry drop 2027-01-02-teach-science-g7-3 - 2027-01-02T12:20:22Z (commit 863b0206)
files: work/science-g7/ch02/deep.json, work/science-g7/ch02/ship/2.json, work/science-g7/ch02/ship/5.json, work/science-g7/ch02/ship/6.json
# teach — 2027-01-02-teach-science-g7-3 (#16 tone leak, ch02 only)
- Queue head #16; science-g7 ch12, ch04, ch11, ch03, ch10 and ch09 cleared in earlier passes, ch02 next smallest at 15. One pass = one chapter.
- Changed 4 files: work/science-g7/ch02/deep.json, ship/2.json, ship/5.json, ship/6.json. 15 questions repaired (10 deep incl. 6 case extras, 5 ship); prompts, answers, key text and option counts unchanged. Ship/1, ship/3, ship/4 and boss scanned, 0 leaks, not in drop.
- Before: distractors carried only/every/must/always/without/never while the key had none, e.g. "Its two available colours identify every substance without testing.", "The sample must be basic.", "It turns every liquid into a neutral substance."
- After: each leaking distractor is a wrong belief the lesson text rules out, e.g. "Its two available colours name a substance before testing begins.", "The sample is a basic solution.", "It turns a liquid into a neutral substance when added."; why lines/keys rewritten to match.
- Also realigned misaligned why lines in four touched deep questions (rose-extract filtration x2, turmeric unchanged, lime-water test) that described a different option than the one they sat on.
- Measured: tone-leak scan (only/every/must/always/without/never in a distractor, none in key) over ch02 ship+deep sources: 15 leaking MCQs of 49 before, 0 after.
- Also measured: JSON parses; no duplicate options; worst key/longest-distractor length ratio among touched questions 1.15; ship why keys = distractor set; prompts/answers/key text and all non-option/why content identical.
- Looked at: lesson concept text for ch02 l1-l6 and the deep case passages (every replacement traces to it; no new fact, number or unit) and the full before/after diff. No screenshot — text-only option wording, no visual change.
- Not run here: lesson-audit/validate-pack/pack-counts/child-safety (need the merged tree; Ella's lane gate). Book not rebuilt locally.
- Left: #16 stays open — science-g7 ch01 and ch05-ch08 still leak (live ch01 36, ch06 34 worst; ch08 next smallest at 15 per handoff); next teach pass can take ch08 the same way.

