# teach handoff — 21 Dec, pass 23 (#16: social-science-g10's tone leak 433 → 20, 36% → 1.8%; tone-repair retry clears the "the lesson says" gate refusals)

*Earlier passes (#483 pass 22, #16/sst7 pass 21, #480 pass 20, #387 pass 19, #496 pass 18, #468 pass 16, #445 pass 15, #426 pass 14,
#423/#424 pass 13, #407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8
ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

Queue head **#16** — next worst book **social-science-g10**: 433 of 1,204 MCQs (36%) leaked an absolute
qualifier ("only / every / must / always / without / never" in a distractor while the key has none; 35
answerable by tone alone). Same rule as sst7: no option carries an absolute unless the absolute is the
point of the question; deleting the word is NOT a repair; each replacement is a wrong belief a child
could hold that the page rules out.

## What changed

- **Source edits: `work/social-science-g10/ch*/ship/*.json` + `ch*/deep.json`** (101 files, shared).
  **471 questions repaired across three runs** (334 + 43 + 94), 24 source leaks left (6 gate-refused,
  18 rejected by the second read). 389 of the 471 repaired cards are in the final pack; the other 82
  are source cards the recall cap trims or the lint drops.
  - Pass 1 (`--workers 4`, 495 targets): 334 repaired, 109 refused at the gate, 52 rejected by the second read.
  - Pass 2 (161 targets, prompt tightened): 43 repaired, 102 refused — **106 of pass 1's 109 gate
    refusals were `banned phrasing`**: the model wrote "the lesson says …" in the why line.
  - Pass 3 (118 targets, **one retry**): 94 repaired, 6 refused, 18 rejected. The retry asks again for
    questions whose only gate failure is banned phrasing, naming the offending phrase.
- **`tools/tone-repair.py`** (teach-owned): the `why` instruction now explicitly bans the words
  page/text/book/lesson/chapter in a `why` line; `check()` names the matched phrase (`(the lesson)`);
  `run_job()` adds **one retry** for banned-phrasing-only refusals (`RETRY_NOTE`, same gate, same second
  read). The tool is idempotent — a rerun only sees what still leaks.
- Reports: `work/qa/tone-repair-social-science-g10.json` (pass 3) plus `-pass1.json` / `-pass2.json`
  copies; before/after for all 471 questions in them.

## Numbers (pack before → pack after; g10 rebuilt with the branch's assembler)

| Measure | before | after |
|---|---|---|
| `option-tone-audit.py --book social-science-g10` | 433 leak / 35 free / 1,204 MCQs (36%) | **20 / 2 / 1,120 (1.8%)** |
| `option-tone-audit.py` whole site | 4,790 leak / 392 free / 24,494 MCQs (19.6%) | **4,377 / 359 / 24,410 (17.9%)** |
| `lesson-audit.mjs --book social-science-g10` | 72 (70 same-shape / 24 no-interaction / 13 long-prompt) | **30** (25 / 24 / 12) — #483's recall cap, not the tone repair |
| `lesson-audit.mjs` whole site | 1,172 (1,011 / 618 / 119 / 38) | **1,130** (966 / 618 / 118 / 38) |
| `question-audit.py --book social-science-g10` | 853 (685 no-reason-given, 141 no-line, 8 feedback-not-reason, 8 recall-only, 4 evidence-only, 3 page-order, 3 permutations, 1 longest) | **808** (638, 141, 9, 8, 4, 3, 4, 1) |
| `validate-pack.mjs` | All good | All good |
| `checkpoint-match.py --check` | 3,103 / no-answer 0 / echo 0 / echo-prompt 9 / reveal-ahead 12 / restatement 1 | unchanged |
| questions / activities | 1,661 / 2,310 | 1,661 / 2,310 |

- The MCQ count fell 1,204 → 1,120 because the rebuild ran with the branch's #483 recall cap
  (`keep_best()` type cap), which swaps 84 mcq for 75 true/false + 9 fillblank in recall sets. That is
  #483, not the repair; the lesson-audit drop 72 → 30 is the same cause. Of the 433 old leaky cards:
  **389 repaired and still in the pack, 24 trimmed out by that cap, 20 still leak**.
- 17 accepted `why` lines still say "the chapter says …" (BANNED_WHY covers page/text/book/lesson but
  not chapter; whole corpus 41 of 66,646). Small follow-up: widen BANNED_WHY to `the chapter` and
  rewrite those 17.
- `ch1-l3-x2` is still lint-dropped ("answer is the longest by far"); it was already absent from the
  old pack, so no question was lost this pass.

## Verified / seen

- Rebuilt the book (`SPARKLE_SUBJECT=social-science-g10 python3 tools/assemble-pack.py`): same single
  pre-existing lint drop, 132 recall trims, 132 checkpoints; `validate-pack` All good.
- Played `social-science-g10-ch4-l3` at 390×844 (server 8127) with `WRONG="three crops of paddy"`:
  **26 steps, 11/12 (92%), celebrated**. Wrong pick A "Bihar, Jharkhand and Chhattisgarh" → "Not
  quite" + "This treats central-eastern states as the triple paddy zone, while the chapter names
  Assam, West Bengal and Odisha."; second wrong pick → "This places triple paddy cropping in
  north-western states, but the chapter names Assam, West Bengal and Odisha." Looked at
  `/tmp/teach_g10/wrong-15.png` and `wrong-16.png` (390×844): question, all four options, crossed
  pick and the feedback sheet read clean, nothing clipped.
- Spot-read diffs: ch11-l3-d3 "Each port must open and repack the goods" → "The sealed box lets the
  ship sail a shorter route"; ch1-l5-a9 "Growing the same crop … every year" → "Ploughing a steep
  hillside straight up and down the slope"; ch13-l6-d1 "The woman shows that women lead every nation."
  → "The woman shows that the nation is ruled by a queen."

## For the integrator

- Merge `shift/teach` (`tools/tone-repair.py` changes + this handoff). Source edits are in the shared
  `work/social-science-g10/ch*/ship/*.json` and `ch*/deep.json` (101 files); publish re-assembles the book.
- Check live after publish: `option-tone-audit.py --book social-science-g10` reads **20** (was 433);
  `social-science-g10-ch4-l3-a9` options are Kerala, Tamil Nadu and Karnataka / Punjab, Haryana and
  Rajasthan / Assam, West Bengal and Odisha / Bihar, Jharkhand and Chhattisgarh with the three new why
  lines; whole-site `option-tone-audit` **4,377**; `lesson-audit` whole site **768** once all 44 books
  rebuild with #483's cap (only g10 rebuilt: 1,130).
- Register: **#16 stays open** — 4,377 leaks across 41 books; next worst social-science-g8 301 (36%),
  class6-sst 289 (44%), social-science-g9 285 (36%), science-g7 196, class6-science 191, science-g10
  187. Progress recorded on #16.

## What is next

- `tools/tone-repair.py social-science-g8` (301 leak, 36%), then class6-sst (289, 44%), social-science-g9
  (285, 36%), science-g7 (196), class6-science (191), science-g10 (187), the-world-around-us-g4 (172),
  the-world-around-us-g3 (171). With the retry the tool now clears ~90% of a book's targets (g10: 471 of 495).
- **#22** next in the teach queue (english-g10 51 answer-is-longest-option), then #5/#28/#511.
- Small follow-up: widen `BANNED_WHY` to `the chapter` and rewrite the 17 accepted whys that say "the chapter says …".

## Rules that cost money

- One book per pass; the tool is idempotent and resumable (`--chapter N`). g10 cost ~$0.45 across the
  three runs (budget: $0.07 → ~$0.5 of the $3.00 day slice).
- `--workers 4 --batch 5`; a whole chapter in one call burns the 16k ceiling and truncates mid-JSON.
- A gate refusal that is only "banned phrasing" is a retry, not a dead end: 106 of 109 were that shape.
