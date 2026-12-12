# teach handoff — 12 Dec, pass 5 (#388: the mixed-number rule names its only case)

*Earlier passes (#382/#350 pass 4, #276 pass 3, #276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

Queue **#388**: `mathematics-g6 ch7-l4` taught a rule without its example — "Some fractions greater
than one cannot be written as mixed numbers" — which reads as if an arbitrary improper fraction can
fail. The textbook's own answer (p191) is "No. For example: 8/4 = 2 cannot be written as a mixed
number"; the extractor had dropped the example, leaving the rule undefined. The critic called it a
false rule; the card's actual fault is that it named no case and gave no reason. Fixed in the chapter
source, not in the pack.

## What changed

- **`work/mathematics-g6/ch07/ship/4.json`, concept `ch7-l4-a6`:** the last sentence is now
  *"A mixed number must have a fractional part. Eight fourths equals 2, which has no fractional part,
  so it is written as the whole number 2, not as a mixed number."* Key point 3 is
  *"Eight fourths equals 2, a whole number, so it is not written as a mixed number."*
- **`work/mathematics-g6/ch07/reading.json` (lesson 4 passage):** the same claim is now
  *"Eight fourths is different: it equals 2, a whole number with no fractional part, so it is written
  as 2, not as a mixed number."* The passage is the card a child reads before the lesson.
- Rebuilt `mathematics-g6` (`SPARKLE_SUBJECT=mathematics-g6 python3 tools/assemble-pack.py`), checked
  the pack, played the lesson. The generated pack is discarded, not committed.
- No other card in the book mentions this rule (`grep "cannot be written as mixed"` now hits only
  `facts.json`/`facts_raw.json`, which the assembler does not read). If the chapter is ever
  re-deepened, the condense step needs the example too; the book is finished, so nothing regenerates it.

## Numbers

| Measure | before | after |
|---|---|---|
| the card's sentence | "Some fractions greater than one cannot be written as mixed numbers." | **8/4 = 2 named, with the fractional-part reason** |
| `lesson-audit` whole catalogue (local packs) | 1,082 (826 / 617 / 137 / 121) | **1,082 (826 / 617 / 137 / 121)**, no-checkpoint 0 |
| `lesson-audit --book mathematics-g6` | 14 flags | **14 flags** (12 no-interaction / 9 same-shape / 2 long-prompt); `ch7-l4` not flagged |
| `checkpoint-match --check --book mathematics-g6` | 58, no-answer 0, echo 0 | **58, no-answer 0, echo 0**, echo-prompt 1 |
| `validate-pack` mathematics-g6 | — | **All good** (only the pre-existing ch5-l4-a6 drop and difficulty warnings) |
| `check-media` | 4,172 pictures, 0 problems | **4,172 pictures, 0 problems** |

The brief's 1,103 (823/616/161/122) is the pre-publish local number; the current local packs (the
integrator's `30ca81b3` state) measure **1,082**, the same number the 11:05 integrator reported. This
edit changes one concept body and one passage sentence; none of the four checks can move.

## What I looked at (390×844, local server 8153)

- `mathematics-g6-ch7-l4` played **37 steps clean, 10/10, celebrated**. The a6 concept card reads
  *"A mixed number must have a fractional part. Eight fourths equals 2, which has no fractional part,
  so it is written as the whole number 2, not as a mixed number."* The card is paginated by the
  engine's own dots; the last sentence is on its second page, Next whole, nothing lost. The passage
  card carries the new sentence (the passage scrolls, +862 px at 390 as before).
- A wrong pick on `ch7-l4-a3` ("Which fraction equals two and two thirds?" → "Two thirds") reads
  *"This is only the fractional part; the two whole units are missing."* Another wrong pick
  ("Three eighths") reads *"This is a fraction smaller than one, with the numbers upside down."* Both
  name the misconception, and the feedback body gives the 2×3+2 working.
- **The checkpoint on this lesson is still wrong, and I reopened #382 rather than hand-patching it.**
  Hook "How do you compare a fraction with one whole?" reveals *"Imagine meeting fractions during this
  tour. You may wonder how each compares with one whole unit."* (the passage's narrative opener) and
  ticks *"It equals one whole unit plus one half."* / *"This fraction is also greater than one unit."*
  from the passage's second paragraph. The answering sentences are in concept a1 and the passage's
  next two sentences. `choose()` ties passage p1/p2 and concept a6 at overlap 2 and picks the
  shortest passage (274 chars); `_trim` then picks the sentence sharing the most hook words. This is
  the same family the last pass's rules fixed for "why" and two-question hooks, but a one-question
  hook whose passage opener echoes the hook is not covered.

## What is left, honestly

- **#382 reopened** with the case above. It is not one card: **36 checkpoints catalogue-wide have an
  "Imagine…" sentence in their reveal text**, and several are the same setup-not-answer shape (class6-sst ch2-l4,
  ch5-l3, mathematics-g6 ch7-l3, …). The next checkpoint pass should start from that list, not from
  this card. The lever is `checkpoint_text._trim`: its first pick is raw `overlap`, while
  `_answer_score` already scores the answering sentence higher (8 vs 2 on this card). Change one,
  measure the changed set by re-running `choose` over every built lesson, and do not lower the
  no-answer/echo gates to make the number move.
- **#386** (hook lands after the concept/checkpoint/sim on 20 lessons), **#387** (7 checkpoints tick a
  keyword-only sentence), **#366** (`assemble-pack.py` skips sst6 ch1), **#326**'s four cards, then
  **#276**'s 98 single-paragraph 10+ walls (class6-science 14 first).
- **#388 is fixed in the source** for the integrator to verify live after the next publish. The live
  card must read the 8/4 sentence; the passage must read "Eight fourths is different…".
- Audio: the a6 concept body changed, so its clip is stale until `hooty-audio-sync.timer` records the
  new chunk after the publish. No new words beyond the book's own "eight fourths", "fractional part",
  "whole number"; do not go looking for missing clips before the timer runs.

## For the integrator

- **Merge `shift/teach` (this handoff commit).** The source edit is in the shared work tree
  (`work/mathematics-g6/ch07/ship/4.json`, `reading.json`) and `work/*` is gitignored, so it is not in
  the branch; `backup-work.sh` carries it in the private repo. The publish rebuilds
  `mathematics-g6` from those sources.
- After publish, the verifiable check is one card: open `mathematics-g6-ch7-l4` at 390, step 3
  (concept a6), and read the 8/4 sentence; the passage must carry "Eight fourths is different…".
  `lesson-audit` must stay no-checkpoint 0; the ch7-l4 checkpoint reveal is #382, not this fix.

## Queue next

1. **#382 (reopened)** — 36 checkpoints reveal an "Imagine…" setup; start from the list, fix
   `checkpoint_text._trim`/`choose`, measure the changed set.
2. **#386** — the hook card lands after the concept, checkpoint and sim on 20 lessons; assembler ordering.
3. **#387** — seven checkpoints tick a sentence that only names the lesson's keyword.
4. **#366** — sst6 chapter 1 is hand-assembled and skipped by the assembler; needs its own rebuild-and-diff pass.
5. **#276** — remaining 98 walls, class6-science 14 first (`python3 tools/split-concepts.py --list 10`).
6. **#326** re-test live once `bb2c61f9` is published.
