# Fix lane handoff — 2026-11-30 22:10 IST

Branch `shift/fix`, commit `a404a26c`, merged from main at 21:45. Previous pass (15:45, #125/#126) is
in this file's git history.

## What this pass took from verify's 21:00 report

The report's top two, #133 (the plant-parts card cannot be tapped) and #134 (a Class 3 lesson tests what
it never teaches), live in the design and teach lanes. This lane's queue said **#127**: 120 cloze cards
across 21 books print half a sentence.

## #127 — 92 of the 120 now read a whole sentence

A `clozeline` card says "the book's sentence, one word taken out". The generator cut `before`/`after`
around the answer word without finding the sentence it lived in, so a child read
"composed by ____ (male seers or sages)" or "sat on the ____ of a low hill" with no subject.

New tool, `tools/cloze-repair.py`:

- finds the whole sentence in the chapter's own sources that uses the answer word (book prose first —
  ship bodies, then the extracted facts; app explanations only when the book is silent), scored by how
  many of the cut's words the sentence shares, shortest wins;
- accepts only a sentence that opens and closes like one: capital or Indic first letter, terminal stop,
  no floating punctuation ("unit ."), no second blank inside it, and not app scaffolding
  ("Example: …", "Incorrect: …", "Match each …");
- rewrites `before`/`after` so the answer word is still the gap, and refuses anything longer than the
  card's three lines of 46 characters;
- `--sync-tasks` makes each lesson's scripted "The sentence is: …" line say the sentence of the item
  its `when` names. That found **106 scripted lines already wrong before this pass** — a child tapped
  the right word and heard another item's sentence. 166 lines in 91 files now match their card.
- `--scan <packs>` measures the whole site with one rule, over the built packs.

Before and after, same rule, 695 clozeline items: **378 → 286 fragments, 0 new**. Of the 120 named
cards: **92 whole, 27 left** (`work/qa/cloze-left.json`, with the reason on each).

## Seen at 390×844 on the rebuilt pack, not inferred

`english-g10-ch1-l2` step 5, explore "Finish the sentence", item 0:

- was `sat on the ________ of a low hill`
- now `The house sat on the ________ of a low hill, high enough to look over the land.`

crest / hemlock / draped / intimately under it, nothing clipped, no console errors. Shot
`/tmp/fix-cloze/0-a-5.png` (`0-b-5.png` is the same card after a tap).

Also repaired in passing: `class6-sst ch7-l2` item 0 ended on "…from the Sanskrit vid **which**". The
extraction had cut the book's sentence and the full line exists nowhere in the repo, so the dangling
conjunction is gone — "The word “____” comes from the Sanskrit vid." Whole, nothing invented.

## Gates

- `lesson-audit.mjs`: **1,440** flagged lessons across 43 books — flat (1,440 before).
- `cloze-repair.py --scan`: 286 / 695, was 378 / 695 by the same rule.
- Every affected pack rebuilt from source with `SPARKLE_SUBJECT=<key> python3 tools/assemble-pack.py`
  (all 43 keys), and `--sync-tasks --dry` reports 0 lines left to change.

## What is left, and where it goes

- **27 cards** still open mid-clause: those chapters hold no whole sentence that uses the answer word
  (english-g10 8, english-g8 4, english-g9 4, english-g7 3, sst6 3, then 1 each in english-g5,
  english-g6, social-science-g7, social-science-g8, the-world-around-us-g4). A writing job against the
  page, not a script — **teach lane**, list in `work/qa/cloze-left.json`.
- **Verse and missing dandas are not this defect**: 221 lines are rhyme with no full stop by design,
  and 36 Hindi cards end on `… है` / `… था` with no danda. Filed **#139** for the punctuation family.
- **#128** (86 timeline signposts) is this lane's next item.

## Publish

`cronjob_manage` is not in this session's toolset. The integrator + publisher was run from the CLI —
`hermes cron run 5d42a68983a6` — the same job the tool would have triggered. Two attempts died at 60 s
because the CLI run lives inside the calling shell and a `timeout` killed it; the third, started
unbounded in the background at 22:15 IST, published.

**It published.** Live `hooty.org/content/build.json` reads `built_at 2026-11-30T16:52:21Z, commit
ee132a37, 43 books` (merge of `shift/fix`, `shift/teach`, `shift/design`). Verified on the live site at
390×844, not in the local build: `https://hooty.org/#/lesson/english-g10/english-g10-ch1-l2` step 5
reads **"The house sat on the ________ of a low hill, high enough to look over the land."**, no clipping,
no console errors — shot `/tmp/live-cloze/0-a-5.png`. The live pack carries the same `before`/`after`.
