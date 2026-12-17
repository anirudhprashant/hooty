# Fix lane handoff — 2026-12-17 22:45 IST pass

Branch `shift/fix`, merged main at start (`1b950433`). Worked all three new verify defects from the
22:00 report: **#522** and **#524** (same lesson, `science-g8` ch1-l3) then **#523**
(`the-world-around-us-g3` ch1-l1). Both books rebuilt, seen on screen at 390x844.

## #522 — science-g8 ch1-l3 concept card now teaches storms, and the card fits whole

**Before.** `science-g8` / `science-g8-ch1-l3` d2 asks "A storm reaches a town and farm. A child says
only farming is affected. What is wrong?" (answer: "The storm can also affect daily life and
safety.") but the concept card stopped at "A stronger difference can create strong winds." —
facts 3.3 (storms) and 3.11 (boiling) were not in the body. The single-paragraph 410-char body was
already cut by the phone bubble.

**Changed.** `work/science-g8/ch01/ship/3.json` concept `ch1-l3-a1` (shared source):
- body now split into four paragraphs the engine steps through one at a time:
  1. "A small pressure difference can create a gentle breeze, and a stronger one can create strong
     winds. Storms and cyclones affect daily life, agriculture and safety."
  2. "Everything around us is made of tiny particles. These particles cannot move much in solids,
     but can move freely in gases."
  3. "Elements are pure substances. Compounds contain two or more elements bonded together.
     Mixtures are combinations that can be separated physically."
  4. "Studying particles helps us understand why water boils at a certain temperature."
- keyPoints trimmed to three short lines so the Remember page fits (pressure, storms, boiling).

**After (rebuilt `science-g8` pack).** `science-g8-ch1-l3-a1` 6 concept pages; measured at 390x844:
every page `is-cut` false and bubble scrollHeight = clientHeight (226/226, 164/164, 195/195,
134/134, Remember 282/282, note 134/134); Next bottom −143..−291 vs the 844 fold. Lesson plays
24 steps, 10/10, celebrated. The d2 answer's fact is now the first thing the card says.

## #524 — a8 dragorder items are now a real, taught sequence

**Before.** a8 items were "Learn that everything is made of tiny particles." / "Study those
particles." / "Understand why water boils at a certain temperature." in that order (a tap-through
when the shuffle lands in order) and the boiling link was never in the lesson.

**Changed.** `work/science-g8/ch01/ship/3.json` `ch1-l3-a8`: items
"Learn that everything is made of tiny particles." → "Find out that particles move freely in
gases." → "Understand why water boils at a certain temperature."; explanation matches the steps.
All three facts are now stated in the card above (pages 2 and 4).

**After.** Played the order card at 390x844: prompt + chips whole, Next bottom −344/−357 vs fold;
lesson celebrated.

## #523 — the-world-around-us-g3 ch1-l1 d2 no longer asks a fair-test template about a story

**Before.** d2: "Bela and her brothers enjoy chhupan-chhupai outside. Which way fairly checks
this?" (skill `fair test`, tags `['deep','fair test']`) — "checks this" had no referent.

**Changed.** `work/the-world-around-us-g3/ch01/deep.json` lesson 1 question 2 (shared source):
- prompt → "Bela, Banku Bhaiya and little Bishu play chhupan-chhupai outside. What does this tell
  us about the three of them?"
- options → "They enjoy playing together." (correct) / "They do not like the garden." / "They are
  too tired to play." / "They only play with visitors."
- per-option why lines written for all four; skill → `explain` (tags `deep`,`explain`).

**After (rebuilt `the-world-around-us-g3` pack).** `the-world-around-us-g3-ch1-l1-d2` reads the new
prompt + four options whole at 390x844 (nothing clipped); lesson plays 27 steps, 10/10, celebrated;
no "fairly checks" / "fair test" left on the card.

## Proved

- `node tools/validate-pack.mjs` on both rebuilt packs: **All good**.
- `python3 tools/checkpoint-match.py --check`: 3,103 / no-answer 0 / echo 0 / echo-prompt 9 /
  reveal-ahead 12 / restatement 1 — unchanged.
- `node tools/lesson-audit.mjs`: **1,091** flagged — unchanged.
- `play-lesson.mjs` at 390x844 on local server (port 8148): `science-g8/ch1-l3` 24 steps 10/10
  celebrated; `the-world-around-us-g3/ch1-l1` 27 steps 10/10 celebrated; TARGET shots for
  `science-g8-ch1-l3-a1`, `-d2`, `-a8` and `the-world-around-us-g3-ch1-l1-d2` read on screen.
- Pack diffs are only these two lessons (+ `index.json` v-hashes, assembler's normal output).

## Left

- Nothing open from the 22:00 verify report; #522, #523, #524 fixed.
- Queue next for fix: teach **#16 → #22** as the brief says; design weekly wall **20 Dec**; critics
  rotate; critic-maths skip `computed` cards (#513).
- Disk 92% (16 G free).

## Publish

Triggered via `hermes cron run 5d42a68983a6`.
