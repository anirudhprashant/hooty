# teach handoff — 18 Dec, pass 21 (#16: social-science-g7's absolute-qualifier leak 426 → 63, via `tools/tone-repair.py`)

*Earlier passes (#480 pass 20, #387 pass 19, #496 pass 18, #468 pass 16, #445 pass 15, #426 pass 14, #423/#424 pass 13,
#407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8
ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261; pass 12 at g8) are in the private repo's history.*

## What this pass was

Queue head **#16** — 5,124 of 24,211 MCQs site-wide leaked an absolute qualifier: a wrong option says
"only / every / must / always / without / never" while the key has none, so a child can pick by tone. Worst book
**social-science-g7**: 426 of 1,014 MCQs (42%), 29 answerable by tone alone. The rule (PLAYBOOK, 28 Nov): no option
carries an absolute unless the absolute is the point of the question; deleting the word is NOT a repair (it turns
the distractor into a true claim); each replacement is a different wrong belief a child could hold that the page
rules out.

This pass built the authoring tool for that class and emptied the worst book with it.

## What changed

- **New tool `tools/tone-repair.py`** (teach-owned). Per chapter, in batches of 5 leaked questions:
  the model reads the chapter's own pages and rewrites ONLY the flagged distractors into a different wrong belief,
  keeping the correct option, its index and every untouched option byte-identical; it writes a fresh `why` line
  for each replaced option. Mechanical gate before anything is kept: no absolute in any wrong option, no duplicate
  options, new option ≤ 1.8× the longest sibling and ≥ 3 words, a fresh 5–36-word `why` for each replaced option
  (no "not quite/try again", no "the page says/according to the page"). Then a **second read** (another call with
  the same pages) judges every new option — false per the page, believable, no sweeping qualifier, why names the
  misconception — and anything it cannot defend falls back to the original. It edits
  `work/<book>/chNN/ship/N.json` and `chNN/deep.json` only, is **idempotent** (a rerun sees only what still
  leaks), and writes before/after to `work/qa/tone-repair-<book>.json` (per-chapter copies `-ch<N>.json` kept).
- **Sources repaired:** 88 JSON files under `work/social-science-g7/` (20 chapters, ship + deep), 372 questions
  accepted of 438 source leaks found: 22 refused at the gate (23 `why` lines across them used the banned
  "the text…" source citation, 5 missing why, 2 length) and 44 rejected by the second read (26: the chapter pages
  do not rule the new distractor out / its why uses a non-page fact; 12: the new distractor was still a sweeping
  qualifier, e.g. "each morning" = every; 1 not believable). Examples:
  - `ch2-l1-a2` "Weather means only the temperature of the air." → "Weather is the weight of the air above a
    place." (why: weather is the state of the atmosphere, while the weight of air is atmospheric pressure)
  - `ch1-l1-d1` "India must belong to only one of these areas." → "India is part of Asia but sits outside the
    Indian Subcontinent." (why: that treats the Subcontinent as a separate area; it is India and its neighbours
    together)
  - `ch5-l3-a2` the three "Only …" guild lists → "Kings, soldiers and royal servants" / "Priests, scribes and
    village headmen" / "Sailors, soldiers and temple priests", each ruled out by the guild membership sentence,
    whys rewritten to match
- **One restored question re-explained:** `ch12-l1-x2` had been lint-dropped for "answer is the longest by far";
  once its distractors were rewritten it re-entered the ch12 exam, so its `explanation` (`why[answer]` in
  `work/social-science-g7/ch12/deep.json`) was rewritten to give a reason from the case passage (the household and
  seller agreed a price, so the product could become available; a market is buying and selling through
  buyer-seller agreement). That keeps `no-reason-given` flat.

## Numbers (pack vs pack)

| Measure | before | after |
|---|---|---|
| `option-tone-audit.py --book social-science-g7` | **426** leak / 29 tone-free / 1,014 MCQs (42%) | **63** / 6 / 1,015 (6.2%) |
| `option-tone-audit.py` (whole site) | 5,124 leak / 405 tone-free (21.2%) | **4,761** / 382 (19.7%) |
| `question-audit.py --book social-science-g7` | 660 faults (615 no-reason-given, 6 answer-is-longest) | **657** (615, **3**) |
| `lesson-audit.mjs` (whole site) | 1,091 (906 / 618 / 118 / 64) | 1,091 = main |
| `lesson-audit.mjs --book social-science-g7` | 60 (56 same-shape / 22 no-interaction / 3 long-prompt) | 60 = main |
| `checkpoint-match.py --check` | 3,103 / 2,974 words + 129 / no-answer 0 / echo 0 | unchanged |
| `validate-pack.mjs` | All good | All good |

- 363 distinct lesson MCQs stopped leaking (426 → 63); the other 9 accepted repairs are boss cards (8, now in the
  pack's boss lessons) and `ch12-l1-x2` (newly admitted after its lint drop cleared). The 63 left are what the
  22 gate refusals + 44 second-read rejections left behind. No new leak appeared.
- The whole-site drop is −363 net: only social-science-g7 was touched.
- `ch12-l1-x2` is the only question added (1,424 → 1,425 questions in the book); `answer-is-the-longest-option`
  6 → 3 (three repaired cards whose distractors had been far shorter).

## Verified / seen

- Rebuilt the book (`SPARKLE_SUBJECT=social-science-g7 python3 tools/assemble-pack.py`): no `dropping invalid`,
  no `lint dropped` line any more (the ch12-l1-x2 one is cleared), 116 recall-cap trims as before, 120 checkpoints.
- Played `social-science-g7-ch2-l1` at 390×844 (server 8127): **26 steps, 8/9 (89%), celebrated**. With
  `WRONG="It is raining in Chennai"` on a2: wrong pick `Weather is the weight of the air above a place.` →
  "Not quite" + "Weather is the state of the atmosphere at a time and place, while the weight of air is
  atmospheric pressure."; a second wrong pick shows its own line "Weather differs from place to place, which is
  why each city has its own forecast."
- Looked at `/tmp/g7play/wrong-13.png` (390×844): the question, all four options, the crossed-out pick C and the
  feedback sheet are whole and readable, nothing clipped.
- Spot-read the before/after diffs: options are plausible wrong beliefs (not absurd, not accidentally true) and
  every replaced option's why names the misconception; the second read caught the ones that were not
  (26 page-support failures, 12 leftover qualifiers).

## For the integrator

- Merge `shift/teach` (`tools/tone-repair.py` + this handoff). The source edits are in the shared
  `work/social-science-g7/ch*/ship/*.json` and `ch*/deep.json`; publish re-assembles the book. Packs and
  `public/content/index.json` are build artefacts, reverted, not committed.
- Check live after publish: `social-science-g7-ch2-l1` a2 options are now `Weather stays the same all year at a
  place. / Weather can change within a day at the same place. / Weather is the weight of the air above a place. /
  Weather is the same everywhere in the country.` with the new per-option line; `option-tone-audit.py --book
  social-science-g7` reads **63** (was 426); `question-audit.py --book social-science-g7` 615 no-reason-given,
  3 answer-is-longest; 1,425 questions.
- Register: **#16 stays open** (whole-site class: 4,761 leaks across the other 42 books; social-science-g7 63).
  Progress recorded on #16; next worst book **social-science-g10** (429 leaks, 36%), then social-science-g8 (301),
  social-science-g9 (285), class6-sst (279).

## What is next

- Run `tools/tone-repair.py <book>` on the next worst books (social-science-g10 429, social-science-g8 301,
  social-science-g9 285, class6-sst 279, class6-science 194, science-g7 188 …), one book per pass; the same tool
  retries the 63 left in g7 on a second run. Cost measured this pass: ~$0.15 total for the book (see
  ~/.cache/llm-usage; reasoning tokens dominate, so keep batches at 5 and workers ≤4; a whole chapter in one call
  hits the 16k ceiling and returns half a JSON — that is why the tool chunks).
- **#22** is next in the teach queue (english-g10 51 answer-is-longest-option), then #5/#28/#511.
- Tool note for the next pass: `BANNED_WHY` rejects `why` lines that say "the text …"; 23 such lines across the
  22 gate refusals came from that — the model falls back to that wording on history/ civics questions. The rule
  is right (learning-design rule 2: teach the fact, don't cite the source), but a retry that names the fact
  directly would clear several of the 63.

## Rules that cost money

- One model call at a time per chapter batch, `--batch 5 --workers 4`; a chapter's 20-odd questions in one call
  burns 16,000 completion tokens and truncates mid-JSON (measured on ch2, 215 s for half a reply).
- Play budget: this pass took ~80 min because it ran 19 chapters sequentially; the tool is resumable per chapter.
