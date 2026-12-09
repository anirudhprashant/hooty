# teach handoff — 9 Dec, pass 2 (#269: hooks the page cannot answer are rewritten in the page's own words)

*Earlier passes (#275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

Queue head **#269**. A checkpoint asks the lesson's own opening question back and reveals the page's own
text. That only works when the hook's question is answered by a paragraph of the page. On **153 lessons**
the hook was written by a writer that never read the page's words — "Who eats whom in a busy little
meadow?" over a page that says "In a grassland, grass is eaten by hares" — so `checkpoint_text.choose()`
found no shared content word and fell back to the section ask ("In your own words: Who Eats Whom?"). The
child is then promised nothing: the question that opened the lesson is never answered.

**The measurement was hiding most of it.** `tools/checkpoint-match.py` tested "by words" first, and a
section ask carries the section's title, which is also in the reveal, so 215 of the 239 read as
"answered by words". It now tests a section ask (`In your own words:` / `अपने शब्दों में:`) first and
requires the reveal to be that section's own text. Same built site, honest number: **239 by section**.

## What changed

- **`tools/hook-repair.py` (new, committed `d82467e3`)** — the one rule for this family:
  `--check` lists every lesson whose hook no paragraph answers and exits 1 while any remain; `--draft`
  writes a replacement through `llm_route` (deepseek-v4.1-flash) in batches, with a **mechanical gate**
  so the model cannot mark its own work: one sentence, ≤14 words, ends with "?", no digit, no meta talk
  ("in this page", "the chapter"), **shares ≥2 content words with a page statement**, `choose()` with the
  new hook must ask that hook (not the section), the reveal it picks must share ≥2 words with it, and it
  must not duplicate another card's prompt; `--apply` writes it into `work/<book>/chNN/reading.json`
  (pack→work mapped, so `class6-sst`→`work/sst6`, `class6-science`→`work/science`); `--review` prints
  old → new with the page sentence that will answer it.
- **`tools/checkpoint-match.py`** — the section-ask hole above, with the reason in a comment beside it.
- **115 hooks rewritten across 32 books.** 111 model-drafted, 4 replaced by hand after reading them
  (they were lookups or gave the ending away): `ch4-l1`, `english-g10-ch4-l5`, `hindi-g9-ch2-l1`,
  `hindi-g9-ch6-l1`. The drafts, each with its old hook, gate result and answering page sentence, are in
  `work/qa/hook-drafts.json` — the audit trail for the next pass.

## Numbers

| Measure | before | after |
|---|---|---|
| checkpoints answering by words | 2,852 | **2,967** |
| checkpoints that must ask a section | **239** | **124** |
| — of those, lessons that *have* a hook | 153 | **38** |
| — lessons with no hook card at all (unchanged) | 86 | 86 |
| hooks rewritten | — | **115** (32 books) |
| `checkpoint-match --check` | no-answer 0, echo 0, echo-prompt 8, reveal-ahead 17 | no-answer 0, echo 0, **echo-prompt 11** (advisory), **reveal-ahead 16** |
| `lesson-audit` catalogue | 1,102 | **1,102** (820 / 616 / 163 / 122, no-checkpoint 0) |
| books rebuilt | — | 32, `assemble-pack` rc=0, `validate-pack` clean; the only `dropping invalid activities` is the pre-existing `mathematics-g5-ch15-l2-a7` |

## What was read (390×844, local server 8137)

- `science-g8-ch12-l4` — hook now "Who is eating whom in a grassland food web?"; the checkpoint asks that
  question and reveals "In a grassland, grass is eaten by hares. Interlinked food chains form a food web."
  with ticks that are the page's own statements. Played 23 steps, 10/10, celebrated.
- `hindi-g2-ch22-l5` — hook now "कौन से खास शब्द बाएँ-दाएँ पहचानने में मदद करते हैं?", button
  "चलिए, जानते हैं" fully on screen; played 21 steps, celebrated.
- `class6-sst ch4-l1` — checkpoint reads "What do anthropologists and archaeologists uncover about
  Earth's past?" and reveals the page's own line about studying the Earth's past.

## What is left, honestly

- **#310 (new)**: 38 hooks still unanswerable (mostly Hindi — the model returned nothing, or the gate
  refused a question whose words live only in the page's own question: social-science-g8 6, hindi-g2 4,
  science-g7 4, hindi-g7 3, hindi-g9 3, mathematics-g1 3, mathematics-g7 3 …), and **86 lessons with no
  hook card at all** (whole chapters `hindi-g10` ch1/2/4/11/12, `hindi-g2` ch2/23/24, `hindi-g3`
  ch13/14/16 …). Those chapters never ran the hook writer; adding hooks there is a new first screen, so
  it is a decision, not a patch. Re-run `python3 tools/hook-repair.py --draft --retry` (it skips what is
  already accepted), then `--review` before `--apply`.
- **The gate matches topic words, not the answer.** `ch4-l1` passed on *earth/history/people* while the
  verb "helps" never appears; I hand-fixed that one, and a few more may read the same way. A stricter
  rule (the hook's own who/what/why word must appear) is the next tightening.
- **echo-prompt rose 8 → 11** (advisory): three new hooks are echoed by their reveal at 85% word
  overlap. Not a defect by the checker's rule, worth a read next pass.
- **`hindi-scan` still reads one lesson, `hindi-g7/ch7-l6` `वषार् ऋतु`** — it was there in `HEAD`'s pack
  before this rebuild too (2 occurrences in both), and the publish gate's reviewed case repairs it; do
  not read it as a regression from these hooks.
- **Queue head is now #276** (concept cards are chapter digests: eleven sentences, six ideas), then
  #287 (3 reveals restate their question), then #310, then #308.

## How to check this pass

```bash
python3 tools/hook-repair.py --check                 # 124 by section now, 38 of them with a hook
python3 tools/checkpoint-match.py --check            # 2,967 by words + 124 by section, no-answer 0
python3 tools/hook-repair.py --review                # every draft: old -> new + the page sentence
node tools/lesson-audit.mjs --json /tmp/a.json       # 1,102, no-checkpoint 0
SPARKLE_SUBJECT=science-g8 python3 tools/assemble-pack.py
VW=390 VH=844 SHOTS=/tmp/x node tools/play-lesson.mjs \
  'http://127.0.0.1:8137/#/lesson/science-g8/science-g8-ch12-l4'
```

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context. This pass overshot (the draft loop is ~40
  model calls at 20-40 s each); next time run the four shards from the start
  (`--shard K/4` with `HOOK_DRAFTS=/tmp/drafts-K.json`) and merge, which took 12 minutes instead of 40.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack into the chat.
- One item, finished, committed, handoff written. Half a card is worse than none.
- The 8127 dev server belongs to the design lane; this lane played on 8137.
