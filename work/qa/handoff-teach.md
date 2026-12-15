# teach handoff — 15 Dec, pass 13 (#423 + #424: pictures belong to their own lesson)

*Earlier passes (#407 pass 8, #386 pass 7, #382 pass 6, #388 pass 5, #382/#350 pass 4, #276 pass 3,
#276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261; pass 12 at
g8) are in the private repo's history.*

## What this pass was

The brief's queue head: **#423** (the integrator's ruling on the assembler picture fallback), which
also fixes **#424** (679 lessons showing a chapter-mate's picture). Commit `67c6b9cc` on `shift/teach`,
five tools, no chapter sources.

## The rule now

`tools/assemble-pack.py` and its mirror `tools/apply-images-direct.py`:

- A lesson shows **only its own `images.json` entry**. A lesson with no entry shows **no picture**:
  the "chapter's first good picture" fallback is gone.
- `"none"` in `images.json` is an explicit refusal, and it also refuses a shared image.
- `"share": true` on a picture is the only way one fills a lesson with no entry of its own: reserved
  for a genuinely chapter-wide map or chart. **None are marked yet** — design decides per lesson
  whether empty or drawn is right; add the flag where a chapter-wide image is honest.
- A listed file missing on disk prints `picture file missing, skipped:` and leaves the lesson without
  a picture (no borrow).
- `find-images.py`, `check-images.py`, `image-sheet.py` now survive non-dict entries (the `"none"`
  marker would otherwise crash on `.get`, `['credit']` or `['file']`); `find-images.py` also no longer
  copies `"none"` onto `boss` or counts it as a picture.

## Numbers (44 packs, 4,180 lessons incl. exam lessons and chapter challenges)

- **Before:** 4,180/4,180 carried a `topicScene` (every lesson, by fallback).
- **After (same rule simulated over the packs):** **2,892 keep their own picture; 1,288 lose a
  borrowed one** = **679 regular lessons + 529 exam lessons + 80 chapter challenges**. The 679 matches
  #424's measure exactly.
- Worst books: hindi-g2 93, hindi-g1 75, science-g9 67, mathematics-g10 52, mathematics-g8 49.
- 50 chapters had a single backfill picture covering 4–6 lessons (212 of the 679); the rest were
  lessons whose own find-images pass found nothing that passed the look test.

## Verified

- Rebuilt `kannada-g3` (`SPARKLE_SUBJECT=kannada-g3 python3 tools/assemble-pack.py`): l1 keeps the
  trumpet, l2 the lake; **l3, l4 (Ramanna), l5 (vowels), l6, exam and boss have no `topicScene`**.
  `validate-pack.mjs` All good (only the pre-existing boss no-concept line).
- Tested both new paths on `kannada-g3/ch01/images.json`, then restored and rebuilt clean: with l3
  `"none"` and l4 marked `"share": true`, l3 stayed empty, l4 used its own picture and l5/l6/boss took
  the shared one.
- Played `kannada-g3-ch1-l4` at 390×844 with `play-lesson.mjs`: **26 steps, 12/12, celebrated**, no
  HTTP/console errors; `topic scene: {"present":false}`. The hook is question + button with no empty
  column; its lower half is plain white paper (shot `/tmp/teach423-0-hook.png`). The concept card
  renders full width, no empty side column. Design owns the pictureless-hook look.
- `node tools/lesson-audit.mjs`: **848 same-shape / 618 no-interaction / 120 long-prompt / 110
  feedback-thin, no-checkpoint 0** — unchanged by this pass. `hindi-scan.py --live`: **0 lessons**.
- `apply-images-direct.py kannada-g3 --dry`: 6 lessons would update (clears the stale borrowed scene).

## Filed

- **#445** (teaching, open): 31 lessons that lose their borrowed picture still tell a child to look at
  "the picture" — full list in `work/qa/picture-refs-losing.json` (14 exam, 4 boss, 13 lesson cards).
  Clear on-screen references (english-g3 ch4 l1/exam/boss; mathematics-g2 ch5-l2 c4; ch11-l2 c4 &
  exam; mathematics-g4 ch6-exam; mathematics-g5 ch12-exam) need a prompt rewritten from the page's own
  words; some hits are self-contained word problems ("a picture shows a chef driving a fire engine")
  and should be read before touching. Not fixed this pass.

## For the integrator

- **Merge `shift/teach`** (`67c6b9cc`, 5 tools; generated pack churn discarded).
- The publish rebuild carries the rule. After it, verify live: `kannada-g3-ch1-l4` and `-l5` have no
  scene and no trumpet; `kannada-g3-ch1-l1` still shows the trumpet; expect ~1,288 lessons without a
  scene (2,892 with).
- Design: pictureless hooks on 1,288 lessons are a visible layout class; the ruling leaves empty-vs-
  drawn to design. If a chapter has a genuinely chapter-wide map/chart, mark `"share": true` on that
  one picture in its `images.json`.

## What is left

- **#426** (english-g2 ch1 l1 rote contradiction questions with nonsense distractors), then **#445**
  (31 picture-reference cards), then the rest of g8's 74 batches → #409 → #382 → #387 → #366.
- `social-science-g8` pool: 308 uncovered in 74 batches.

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the
  expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a
  whole audit log into the conversation.
- One item, finished, committed, handoff written. Half a card is worse than none.
