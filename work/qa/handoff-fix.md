# Fix lane handoff — 2026-12-18 03:50 IST pass

Branch `shift/fix`, merged main at start (`14359a3c`). Worked both new verify defects from the
03:00 report: **#526** and **#527**, both in `mathematics-g9` ch2-l1. Book rebuilt, seen on screen
at 390x844.

## #526 — bus-fare worked card w2 no longer calls x a "journey length"

**Before.** `mathematics-g9-ch2-l1-w2` (generated from `ch2-l1-c10`) said in step 1 and its
`gen.steps` template: "The journey length is represented by x, and x is 3." on a bus-fare
problem with no distance in it.

**Changed.** `work/mathematics-g9/ch02/ship/1.json` `ch2-l1-c10`: step 1 / explanation sentence
→ "The fare formula is 4x + 3 rupees, and x is 3."; `gen.steps[0]` →
"The fare formula is 4x + 3 rupees, and x is {x}." (steps 2 and 3, answer 75, unchanged).

**After.** Rebuilt `mathematics-g9` pack: w2 renders at 390x844 as
"The fare formula is 4x + 3 rupees, and x is 5." / "First, one passenger's fare is 23 rupees." /
"Then multiply by the number of passengers, 5, to get 115 rupees." (4·5+3=23, ×5=115 ✓), Next −256
vs fold. No "journey length" left in the file (the other journey-length card, ch2-l4, is a real
distance problem and stays).

## #527 — ch2-l1 checkpoint reveal now answers its question

**Before.** Checkpoint asked "How can we discover what makes an algebraic expression linear?" and
revealed "This chapter studies algebraic expressions of a special kind called linear polynomials.
Raju's total is 4x + 5y + 3." — the head of a one-paragraph concept body, stopping before the
degree-1 definition.

**Changed.** `work/mathematics-g9/ch02/ship/1.json` concept `ch2-l1-a1` body split into two
paragraphs (the engine shows one per page at this point in the book): page 1 keeps the Raju's-total
sentences; page 2 is "An expression with one variable and its powers is a univariate polynomial.
An algebraic expression is linear when its polynomial has degree 1." Facts 1.10 / 1.11, no new
claim. `checkpoint_text.choose()` now picks page 2 and reveals the answering sentence.

**After (rebuilt pack).** `mathematics-g9-ch2-l1-chk` answer = "An algebraic expression is linear
when its polynomial has degree 1.", points unchanged (Raju's terms / variables & coefficients /
"Univariate means one variable and its powers. Degree 1 means linear."), Next bottom 706 vs 844.
Concept card measured page by page at 390x844: 4 dots, pages 1–3 `is-cut` false with bubble
scroll = client (287/287, 195/195, 313/313), Next −112..−230; page 4 is the unchanged closing note.
Lesson plays 49 steps, 17/17, celebrated.

## Proved

- `node tools/validate-pack.mjs public/content/packs/mathematics-g9/pack.json`: **All good**.
- `python3 tools/checkpoint-match.py --check`: 3,103 / no-answer 0 / echo 0 / echo-prompt 9 /
  reveal-ahead 12 / restatement 1 — unchanged.
- `node tools/lesson-audit.mjs`: **1,091** flagged — unchanged.
- `play-lesson.mjs` at 390x844 on local server (port 8148): `mathematics-g9/ch2-l1` 49 steps
  (48 in a second run), 17/17 celebrated, no dead end/console error; TARGET shots for `-a1`,
  `-w2`, reveal read on screen; concept pages read page by page with a DOM probe.
- Pack diff is only ch2-l1 (concept body, checkpoint answer, c10/w2 step 1) + `index.json`
  entry (assembler's normal output; publisher restores `v`).

## Left

- Nothing open from the 03:00 verify report; #526, #527 fixed.
- Queue next for fix: teach **#16 → #22** as the brief says; design weekly wall **20 Dec**; critics
  rotate; critic-maths skip `computed` cards (#513).
- Disk 92% (16 G free).

## Publish

Triggered via `hermes cron run 5d42a68983a6` (run 2461ddab). The first direct trigger at 22:29 was
killed by a foreground timeout and left a stale lock; the retry waited for bulk-sweep-runner (held
the publish lock until 22:52, its 40-minute deadline), then the integrator merged `shift/fix`
(`5a7598f8`) and ran the build. **Publish refused at 22:54 by the whole-build quality gate** —
coverage 39261 vs 39279 and no-reason-given 263.2 / evidence-only 7.8 per 1,000, caused by the other
22:33 merges/sweeps, not ch2-l1. The integrator pass rebuilt class6-sst/hindi-g3 (coverage back to
39,280) but the rate faults remain (no-reason-given 262.6 vs 261.1, evidence-only 7.8 vs 7.2) and
the run ended `failed` at 23:15 without publishing. Wrote `work/qa/PUBLISH_NOW` in the build tree
with the reason. **Not live yet** — `#526`/`#527` are on main (`4ff14da7` → `5a7598f8`), waiting for
the next publish pass (integrator scheduled 05:00 IST / 23:30 UTC).

## Terry drop 2026-12-22-fix-science-g7 - 2026-12-21T23:30:57Z (commit f23073f5)
files: work/science-g7/ch01/ship/4.json
# Fix #571 — science-g7 ch1-l4 checkpoint now answers its question
Changed one card only: `ch1-l4-a6` ("Time and Change") in `work/science-g7/ch01/ship/4.json`.
Before: hook/checkpoint asked "How do shadows help us understand how living things grow and change over time?"
Before reveal (live pack, measured): "A wall clock or wristwatch tells us the time and how it passes. Early humans used the Sun’s shadows to tell the time."
The page never linked shadows to growth, and could imply shadows cause growth.
After: a6 body ends "Shadows do not make living things grow; they mark time passing, and living things grow and change over time."
Measured with the repo's own `checkpoint_text.choose()` on the lesson's concept cards and reading.json hook:
before answer matched the live pack exactly; after answer is the new 108-character sentence (overlap 6 with the hook).
No other activity changed (JSON diff: only ch1-l4-a6; activity count unchanged); no fact beyond the page's own time/growth sentences.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #568-#570, #572 (same checkpoint family, other lessons), #573/#565/#567 design, #566 english-g1.


## Terry drop 2026-12-22-fix-the-world-around-us-g3 - 2026-12-22T12:20:27Z (commit 626b39e9)
files: work/the-world-around-us-g3/ch02/ship/1.json
# Fix #568 — the-world-around-us-g3 ch2-l1 checkpoint now answers its question
Changed one card only: `ch2-l1-a1` ("Getting Ready for the Mela") in `work/the-world-around-us-g3/ch02/ship/1.json`.
Before: hook/checkpoint asked "Will Dadiji come along to the mela with everyone?"
Before reveal (live pack, measured): "The mela has finally come to town. Nita and Radha are getting ready to visit it, and everyone feels excited."
That opener never says whether Dadiji comes; the answering sentence sat last in the same paragraph.
After: the card's last sentence reads "Dadiji says her legs hurt, but she agrees to come along to the mela with everyone after asking about water bottles."
Measured with the repo's own `checkpoint_text.choose()` on the lesson activities and reading.json hook:
before answer matched the live pack exactly; after answer is the new 115-character sentence (word overlap 5 with the hook, next-best sentence 2).
No other activity changed (JSON diff: only ch2-l1-a1; activity count unchanged at 7); no fact beyond the page's own invite/agree sentences.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #569, #570, #572 (same checkpoint family, other lessons), #573/#565/#567 design, #566 english-g1.


## Terry drop 2026-12-22-fix-mathematics-g6 - 2026-12-22T15:31:25Z (commit 15bc738e)
files: work/mathematics-g6/ch01/reading.json, work/mathematics-g6/ch01/ship/2.json
# Fix #578 — mathematics-g6 ch1-l2 no longer teaches counting numbers begin with 0
Changed one lesson only (`ch1-l2`, "1.2 Patterns in Numbers"), the three places the defect names, in two files.
Passage (`work/mathematics-g6/ch01/reading.json`, lesson 2): "The counting numbers begin with 0 and continue in order."
→ "The counting numbers begin with 1 and continue in order; whole numbers begin with 0."
Concept card `ch1-l2-a1` (`work/mathematics-g6/ch01/ship/2.json`): body "Counting numbers start with 0…"
→ "Counting numbers start with 1 and continue in order; whole numbers start with 0."; key point corrected the same way.
Measured: false "counting numbers begin/start with 0" claims in the two files: 3 before, 0 after.
Checkpoint re-measured with the repo's own `checkpoint_text.choose()` (passage + concept cards, lesson hook):
before points included "The counting numbers begin with 0 and continue in order." (matches live pack);
after points are ['The even-number sequence begins 2, 4, 6, 8 and continues with larger even numbers.', 'You now see many patterns, and number theory helps you study them.']; the answer sentence is unchanged.
JSON diff scope: reading.json only lesson '2' differs; ship/2.json only `ch1-l2-a1` differs, activity count unchanged.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #579 (same lesson's checkpoint reveal states no rule), #580, #572, #569, #570, #566, design #573/#565/#567.


## Terry drop 2026-12-22-fix-science-g10 - 2026-12-22T23:31:15Z (commit 60ef93aa)
files: work/science-g10/ch01/explore.json
# Fix #582 — science-g10 ch1-l3 explore tasks now follow the paging order
Changed one card only: lesson "3" in `work/science-g10/ch01/explore.json` ("Watch the atoms rearrange"); no other lesson entry differs.
Before: tasks were combination (`pick == 0`), decomposition (`pick == 2`), displacement (`pick == 3`), but the reaction widget opens at `pick = 1` (calcium oxide + water, also a combination), so task 1 asked for what was already shown and stayed unticked; paging next moved away from it.
After: the same three task objects, reordered decomposition (`pick == 2`), displacement (`pick == 3`), combination (`pick == 0`) — the order a child pages through from the opening card. No wording, `when`, or `then` text changed; task count unchanged at 3.
Measured by simulating explore.js task logic (start `pick = 1`, `check()` on move only, first undone task only): before, next/next/prev/prev ticked 0/3; after, next/next/prev/prev/prev ticks 1/3 at pick 2, 2/3 at pick 3, 3/3 at pick 0.
Root cause left for design: `public/engine/core/explorables.js` starts reaction at pick 1 and `explore.js` never runs `check()` on open, so any task matching the opening state cannot tick until the child moves away and back.
Same auto task set sits in lessons 1, 4 and 5 of this chapter (not named by #582, untouched here); they have the same opening mismatch.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #583 (same lesson's checkpoint reveal), #579, #572, #569, #570, #566, design #573/#565/#567.


## Terry drop 2026-12-23-fix-hindi-g6 - 2026-12-22T23:31:17Z (commit 1ef9e229)
files: work/hindi-g6/ch02/facts_raw.json, work/hindi-g6/ch02/facts.json, work/hindi-g6/ch02/draft/l2.json, work/hindi-g6/ch02/lessons/2.json, work/hindi-g6/ch02/reading.json, work/hindi-g6/ch02/ship/2.json
# Fix #584 — hindi-g6 ch2-l2 now names ध्यानचंद, not मल्हार
Changed one lesson only (`ch2-l2`, "गोल" memoir lesson) across its six source files: `facts_raw.json`, `facts.json`, `draft/l2.json`, `lessons/2.json`, `reading.json` (lesson "2" only), `ship/2.json`.
Before: title "मल्हार का जीवन और करियर", hook "क्या तुम जानना चाहोगे कि मल्हार ने अपनी सफलता का रास्ता कैसे बनाया?", passage "मल्हार की यात्रा", concept tag/title, checkpoint and cards a2/a5/a6/a8/a9 all called the player मल्हार — the book's name from the page footer; ध्यानचंद appeared only in the statue image alt/caption.
After: every one of those mentions reads ध्यानचंद ("ध्यानचंद का जीवन और करियर", "ध्यानचंद की यात्रा", "सन् 1936 में ध्यानचंद को किस टीम का कप्तान बनाया गया?"); no other wording, answer, or activity changed.
Measured: live pack lesson `hindi-g6-ch2-l2` carries 11× मल्हार and 2× ध्यानचंद (image alt/caption only); the six edited sources had 30 मल्हार mentions between them (1+1+8+8+3+9) and now have 0, each replaced by ध्यानचंद.
JSON diff scope: reading.json only key "2" differs; facts.json only lesson l2; facts_raw.json only lessons[1] with glossary identical; ship/draft/lessons activity count stays 9, differing ids a1, a2, a5, a6, a8, a9 plus the lesson title.
Hindi checks: `hindi-scan.py` over a simulated fixed pack (live pack, name swapped inside this lesson only) prints "nothing to fix, total: 0 lessons" (rc 0). `text-gate.py --self-test` fails rc 1 on the unmodified main copies too (word matcher leaves दसूरी/दनिया unchanged) — pre-existing, untouched by this pass; the gate itself was not edited.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #585 (twu-g3 Onam task), #586 (mathematics-g4 checkpoint), #579, #572, #569, #570, #580, #566, #581, #583, design #573/#565/#567.


## Terry drop 2026-12-23-fix-the-world-around-us-g3 - 2026-12-23T12:20:29Z (commit abb09a25)
files: work/the-world-around-us-g3/ch03/explore.json
# Fix #585 — the-world-around-us-g3 ch3-l3 Onam task now ticks in September too
Changed one card only: lesson "3" in `work/the-world-around-us-g3/ch03/explore.json` ("Festivals through the year", widget `festivals`); no other lesson entry differs.
Before: task 2 "Find the month of Onam." had `when: month == 8`, but the widget draws Onam at month 8 and again at month 9 (`explorables.js`: `f.month === m || (f.name === 'Onam' && m === 9)`), so September said "September: Onam is celebrated." while the task stayed unticked.
After: task 2 is `when: month == 8 or month == 9` — the same two months the card shows Onam, and the months its own done text already names ("in the monsoon months of August and September"). No say/then/takeaway wording changed.
Measured with the repo's own `evaluate()` from `public/engine/core/gen.js` over months 1-12: before, task 2 ticks at month 8 only while the widget shows Onam at 8 and 9; after, it ticks at 8 and 9, matching the widget exactly.
Played the task sequence the way `explore.js` check() does (first undone task only): months 3,9,12 went done/open/open before and done/done/done after; months 3,8,12 still complete done/done/done.
Live pack re-measured: `the-world-around-us-g3-ch3-l3-play` still carries `month == 8` for task 2, so the defect is live as filed; #585 is open and ranked 2 in verify-2026-12-23-0300.md, behind #584 (now verified).
JSON diff scope: only lesson "3" differs, only task 2's `when`; task count stays 3.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #586 (mathematics-g4 checkpoint), #587 (kannada-g1 feedback), #579, #572, #569, #570, #580, #566, #581, #583, design #573/#565/#567.


## Terry drop 2026-12-23-fix-science-g7 - 2026-12-23T15:31:12Z (commit ce7b8d3e)
files: work/science-g7/ch02/deep.json
# Fix #588 — science-g7 ch2-l1 deep cards no longer ask a child to taste or touch a substance
Changed one lesson only: questions 3 and 4 (live `science-g7-ch2-l1-d3`/`-d4`) in `work/science-g7/ch02/deep.json`, lesson "1"; no other lesson or question differs.
Before: d3 asked "A child touches a basic substance. What feeling is most likely?" (answer: slippery, with a "taste sour" distractor); d4 asked "An unknown liquid tastes sour. What should most likely happen to blue litmus?" — reasoning from tasting/touching an unknown.
After d3: "Baking soda solution is in Group B. What should red litmus paper do in it?" — answer "The paper should turn blue." (facts 1.6, 1.9; skill apply kept).
After d4: "Amla juice is in Group A. What should blue litmus paper do in it?" — answer "The paper should probably turn red." (facts 1.5, 1.8; skill predict kept).
Each distractor's `why` now names its own mistake (the old d3 rough/sour reasons were also swapped); answer positions unchanged (d3 index 0, d4 index 2).
Measured: unsafe phrases in lesson 1 questions — "tastes sour", "touches a basic", "taste sour", "feel slippery", "unknown liquid", "child touches" — 6 hits before across d3/d4, 0 after.
Live pack re-measured: `science-g7-ch2-l1-d3`/`-d4` still carry the taste/touch prompts exactly as filed; #588 is open and ranked 1 in verify-2026-12-23-1900.md.
JSON diff scope: only lesson "1" questions[2] and questions[3] differ; question count stays 4, lessons 2-6 byte-identical in content.
Left as the book's own description, not a prompt: concept `ch2-l1-a1c` still says "Sour things tend to be acidic; bases feel slippery." (facts 1.11/1.12) — no card now asks a child to do either.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding), #590 (hindi-g8 wordlab), #586, #587, #579, #572, #569, #570, #580, #566, #581, #583, design #573/#565/#567.


## Terry drop 2026-12-23-fix-science-g8 - 2026-12-23T23:30:53Z (commit 835c212b)
files: work/science-g8/ch06/ship/1.json
# Fix #591 — science-g8 ch6-l1 checkpoint now answers its deeper-pipe hook
Changed one card only: `ch6-l1-a1` ("Understanding Pressure") in `work/science-g8/ch06/ship/1.json`; no other activity differs, count stays 9.
Before: hook/checkpoint asked "What happens to water pressure as a pipe gets deeper?" and revealed "Pressure is the force acting on each unit of surface area. A small area gives higher pressure. A larger area lowers it."
The taller-column fact (book fact 1.10, p.84) was taught nowhere on the card, though deep d3/d4 test it.
After: a1 body ends "As a pipe gets deeper, the taller water column above produces more water pressure at the bottom.", with a matching key point and p.84 source.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before answer matched the live pack exactly; after answer is the new 96-character sentence (hook overlap 5, next-best old sentence 1), points now include the taller-column line.
Live pack re-measured: `science-g8-ch6-l1-chk` still carries the area-pressure reveal, so the defect is live as filed; #591 is open and ranked 1 in verify-2026-12-23-2200.md.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #592 (pressure explore "1 square centimetres", engine text — design lane), #589, #590, #586, #579, #572, #569, #570, #580, #566, #581, #583, design #565/#567/#573.


## Terry drop 2026-12-24-fix-mathematics-g9 - 2026-12-23T23:30:56Z (commit c8d05a2d)
files: work/mathematics-g9/ch01/deep.json
# Fix #593 — mathematics-g9 ch1-l3 d2 feedback no longer says "Right:" to a wrong pick
Changed one card only: lesson "3" question 2 (`mathematics-g9-ch1-l3-d2`) in `work/mathematics-g9/ch01/deep.json`; no other question, option, answer or lesson differs.
Before: the wrong option "Yes, because the x-axis has no vertical distance." had why "Right: points on the x-axis have different x-coordinates." — it praised the pick, then contradicted it.
After: that why reads "This confuses no vertical distance with the same x-coordinate: on the x-axis y stays 0, but x changes from point to point."
Measured across the whole deep.json: whys starting "Right:" attached to a non-answer option went 1 before (this one, lesson 3 q2 option 3) to 0 after; the three genuine "Right:" whys sit on answer options and are untouched.
Live pack re-measured: `mathematics-g9-ch1-l3-d2` still keys "No, because the x-coordinate changes along the x-axis." and still shows the "Right:" why for the "Yes..." option, so the defect is live as filed; #593 is open and ranked 1 in verify-2026-12-24-0300.md.
JSON diff scope: only lesson "3" questions[1] differs, only why[2] within it; question count and answer index (0 in source) unchanged.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #594 (science-g9 fair-test key), #591/#592 (science-g8; #591 drop already in hooty-lanes), #579, #572, #569, #570, #580, #566, #581, #583, #586, #589, #590, design #565/#567/#573.


## Terry drop 2026-12-24-fix-hindi-g10 - 2026-12-24T15:30:59Z (commit a5e31442)
files: work/hindi-g10/ch03/ship/1.json
# Fix #596 — hindi-g10 ch3-l1 checkpoint now answers its yes/no hook
Changed one card only: `ch3-l1-a1` ("जयशंकर प्रसाद: एक परिचय") in `work/hindi-g10/ch03/ship/1.json`; no other activity differs, count stays 9.
Before: hook asked "क्या आठवीं तक पढ़े एक बच्चे ने इतिहास बदल सकता है?" and revealed birth/schooling: "जयशंकर प्रसाद का जन्म सन् 1889 में वाराणसी में हुआ था। वे काशी के क्वींस कॉलेज में पढ़ने गए, पर आठवीं के बाद आगे नहीं पढ़ पाए।"
After: a1 body carries "हाँ, आठवीं तक पढ़ा बच्चा इतिहास बदल सकता है: प्रसाद ने घर पर संस्कृत, हिंदी और फारसी पढ़ी, छायावाद के प्रमुख कवि बने और कामायनी श्रेष्ठतम काव्य-कृति मानी जाती है।" and key point 1 is now "छायावाद के प्रमुख कवि बने" (was the birth point).
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before answer matched the live pack exactly; after answer is the new 162-character sentence (hook overlap 3, next-best old sentence 1), points now lead with the प्रमुख कवि line.
Live pack re-measured: `hindi-g10-ch3-l1-chk` still carries the birth/schooling reveal, so the defect is live as filed; #596 open, ranked 3 in verify-2026-12-24-1900.md behind #594 (drop already in hooty-lanes from the 17:45 pass) and #598 (design-kind hook picture, left for design).
Facts 1.3/1.4/1.5/1.8 (आठवीं से आगे नहीं; घर पर संस्कृत/हिंदी/फारसी; छायावाद के प्रमुख कवि; कामायनी श्रेष्ठतम) unchanged and still cited p.17; no new fact, number or unit added.
Hindi checks: `hindi-scan.py --book hindi-g10` over a simulated fixed pack (live pack, a1 body/keyPoints and chk answer/points swapped in this lesson only) prints "nothing to fix, total: 0 lessons" (rc 0). `text-gate.py --self-test` fails rc 1 on the unmodified main tool copies too (word matcher leaves दसूरी/दनिया unchanged) — pre-existing, untouched by this pass; the gate itself was not edited.
JSON diff scope: only activities[0] body and keyPoints[0] differ.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #598/#599 (design hook pictures), #597, #595, #579, #572, #569, #570, #580, #566, #581, #583, #586, #589, #590, #587.


## Terry drop 2026-12-24-fix-science-g9 - 2026-12-24T15:30:59Z (commit a5e31442)
files: work/science-g9/ch02/deep.json
# Fix #594 — science-g9 ch2-l1 d1 fair test now keys the controlled comparison
Changed one card only: lesson "1" question 1 (`science-g9-ch2-l1-d1`) in `work/science-g9/ch02/deep.json`; no other question or lesson differs.
Before: "What should a student compare to test how yeast and humans differ?" keyed "One yeast cell and millions of human cells."
Before, the controlled option "One yeast cell and one human cell." was marked wrong with "This wrongly assumes that humans have only one cell." — it says no such thing.
After: prompt asks "For a fair test of how a yeast cell and a human cell differ, what should a student compare?" and keys one cell against one cell (answer 0 -> 1).
After whys: the millions option now fails for changing two things at once (kind and number of cells); the keyed why says one-against-one keeps the number the same.
Measured: misreading why count 1 before, 0 after; JSON diff scope only lesson "1" questions[0] prompt/answer/why[0..2]; question counts unchanged (lesson 1 stays 4).
Live pack re-measured: `science-g9-ch2-l1-d1` still keys the millions option with the misreading why, so the defect is live as filed; #594 open, ranked 2 in verify-2026-12-24-0300.md behind #593 (now verified).
Facts 1.3/1.4 (yeast one cell; humans millions) unchanged and still cited; no new fact, number or unit added.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #579, #572, #569, #570, #580, #566, #581, #583, #586, #589, #590, design #565/#567/#573/#592.


## Terry drop 2026-12-24-fix-kannada-g2 - 2026-12-24T23:31:06Z (commit 1143639e)
files: work/kannada-g2/ch04/ship/1.json
# Fix #597 — kannada-g2 ch4-l1 checkpoint now answers how Bengaluru was born
Changed one card only: restored concept `ch4-l1-a1` at the front of `work/kannada-g2/ch04/ship/1.json` (present in `draft/l1.json`, missing from ship, so the assembler rebuilt an a0 from facts 1.1-1.5); the other 8 activities are unchanged.
Before: hook "ಬೆಂಗಳೂರು ನಗರ ಹೇಗೆ ಹುಟ್ಟಿತು ಎಂದು ತಿಳಿಯೋಣವೇ?" revealed "ಬೆಂಗಳೂರು ಈಗ ಕರ್ನಾಟಕದ ರಾಜಧಾನಿಯಾಗಿದೆ." with village key points — no forest birth, no dream.
After: a1 body leads "ಬೆಂಗಳೂರು ನಗರ ಎರಡು ಹಳ್ಳಿಗಳ ನಡುವಿದ್ದ ಕಾಡಿನಲ್ಲಿ ಹುಟ್ಟಿತು." then the goddess dream repeated, ministers/elders calling it a good dream, and Kempegowda deciding to build; key points lead with the same three beats.
Measured with the repo's own `checkpoint_text.choose()` (hook from reading.json): before, on the facts-rebuilt a0, answer matched the live pack exactly; after, on a1, answer is the birth sentence and points cover dream + decision.
Live pack re-measured: `kannada-g2-ch4-l1-chk` still reveals the capital sentence and a0 is facts 1.1-1.3/1.4-1.5, so the defect is live as filed; #597 open, ranked 1 in verify-2026-12-24-2200.md.
Facts 1.3-1.6 and 1.8-1.11 (forest, two villages, dream, decision) unchanged and still cited p.36; no new fact, number or unit added; no Latin-1 residue in the new text.
JSON diff scope: activities 8 -> 9, only the inserted a1 differs; old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #595, #569, #583, #586, #581, #579, #572, #570, #589, #590, #587, #566, #580, #600, #601, design #598/#599.


## Terry drop 2026-12-25-fix-hindi-g2 - 2026-12-24T23:31:08Z (commit b0cb904e)
files: work/hindi-g2/ch01/ship/1.json
# Fix #603 — hindi-g2 ch1-l1 checkpoint now says why Grandma is happy
Changed one card only: `ch1-l1-a7` ("घर की बातें और खेल") in `work/hindi-g2/ch01/ship/1.json`; no other activity differs, count stays 9.
Before: hook asked "दादी को नीमा आने पर क्यों खुशी होती है?" and revealed "दादी भी नीमा से खबू बातें करती हैं। दादी नीमा के आने का इतज़ार करती हैं। शाम को नीमा खेलने जाती है।" — never why.
After: a7's waiting sentence is now "नीमा के आने पर दादी को खुशी होती है, क्योंकि उस समय घर पर सिर्फ़ दादी होती हैं और नीमा खाना खाते-खाते स्कूल की बातें सुनाती है।" and key point 2 states the same alone-at-home reason.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before answer matched the live pack exactly (99 chars, hook overlap 3); after answer is the new 127-character sentence (overlap 4, all hook content words), points now carry the reason.
Live pack re-measured: `hindi-g2-ch1-l1-chk` still carries the old reveal, so the defect is live as filed; #603 open, ranked 1 in verify-2026-12-25-0300.md, ahead of #597 (drop already in hooty-lanes from the 22:45 pass).
Facts 1.2/1.8 (घर पर सिर्फ़ दादी; खाना खाते-खाते स्कूल की बातें, p.2–3) unchanged and still cited; no new fact, number or unit added.
Hindi checks: `hindi-scan.py --book hindi-g2` over a simulated fixed pack (live pack, a7 body/keyPoints and chk answer/points swapped in this lesson only) prints "nothing to fix, total: 0 lessons" (rc 0). `text-gate.py --self-test` fails rc 1 on the unmodified main tool copies too (word matcher leaves दसूरी/दनिया unchanged) — pre-existing, untouched by this pass; the gate itself was not edited.
JSON diff scope: only activities[6] body and keyPoints[1] differ; that key point no longer carries one "खबू" (#604), which otherwise remains in the a7 body and elsewhere, unclaimed here.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #597 (drop pending), #595, #569, #598/#599 (design hook pictures), #583, #586, #581, #579, #572, #570, #589, #604, #605, #606, #590, #601, #600, #587, #566, #580, #607.


## Terry drop 2026-12-25-fix-mathematics-g10 - 2026-12-25T12:20:14Z (commit 9b18dec8)
files: work/mathematics-g10/ch05/ship/3.json
# Fix #595 — mathematics-g10 ch5-l3 checkpoint now gives both finite and infinite halves
Changed one card only: `ch5-l3-a1` ("Meet Arithmetic Progressions") in `work/mathematics-g10/ch05/ship/3.json`; no other activity differs, count stays 17.
Before: hook asked "What makes an AP finite or able to continue without a last term?" and revealed "The first term is called a. A finite AP has a limited number of terms and a last term."
After: a1 body is two paragraphs, split before "A finite AP has…"; every sentence, its wording and order are unchanged (word sequence identical).
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before answer matched the live pack exactly (86 chars); after answer is "A finite AP has a limited number of terms and a last term. An infinite AP continues without a last term." (104 chars).
Points are unchanged: finite last term, infinite no last term, find d by subtracting a term from the next term.
Live pack re-measured: `mathematics-g10-ch5-l3-chk` still carries the first-term reveal, so the defect is live as filed; #595 is open and ranked 3 in verify-2026-12-25-0300.md, behind #603/#597 (both verified).
Facts 3.6-3.9 (limited terms, last term, continues without a last term, p.52) unchanged and still cited; no new fact, number or unit added.
JSON diff scope: only activities[0] body differs; old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #569, #583, #586, #581, #579, #572, #570, #589, #604, #605, #606, #590, #601, #600, #587, #566, #580, #607.


## Terry drop 2026-12-25-fix-hindi-g3 - 2026-12-25T15:37:33Z (commit ff062d3c)
files: work/hindi-g3/ch02/ship/1.json
# Fix #611 — hindi-g3 ch2-l1 checkpoint now says why the ant works so hard
Changed one card only: `ch2-l1-a1` ("मेहनती चींटी") in `work/hindi-g3/ch02/ship/1.json`; no other activity differs, count stays 8.
Before: hook asked "हमारी चींटी इतनी मेहनत क्यों करती है?" and revealed "चींटी बहुत मेहनती है। वह हर समय चलती रहती है और मेहनत का गाना गाती है। उसका गाना बताता है कि वह हमेशा काम करती रहती है।" — circular, never why.
After: a1's third sentence is now "चींटी इतनी मेहनत इसलिए करती है, क्योंकि वह दाने इकट्ठा करके ले जाती है और अपने घर को सावधानी से सुंदर बनाती है।"
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before answer matched the live pack exactly (119 chars); after answer is the new 111-character sentence (hook overlap 4).
Points unchanged and now support the answer: grains gathered, home made beautiful (plus always working, work song).
Live pack re-measured: `hindi-g3-ch2-l1-chk` still carries the circular reveal, so the defect is live as filed; #611 is open and ranked 1 in verify-2026-12-25-1900.md.
Facts 1.5/1.6/1.8/1.9 (gathers grains, carries them away, makes home beautiful with great care, p.9) unchanged and still cited; no new fact, number or unit added.
Hindi checks: `hindi-scan.py --book hindi-g3` over a simulated fixed pack (live pack, a1 body and chk answer swapped in this lesson only) prints "nothing to fix, total: 0 lessons" (rc 0). `text-gate.py --self-test` fails rc 1 on the unmodified main tool copies too (word matcher leaves दसूरी/दनिया unchanged) — pre-existing, untouched by this pass; the gate itself was not edited.
JSON diff scope: only activities[0] body differs; old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #612, #613, #614, #615, #616, #617, #569, #583, #586, #581, #579, #572, #570, #590, #601, #600, #587, #566, #580, #604, #605, #606, #607.


## Terry drop 2026-12-25-fix-class6-science - 2026-12-25T23:30:31Z (commit 1363ef87)
files: work/science/ch04/ship/2.json
# Fix #618 — class6-science ch4-l2 checkpoint now says each broken piece keeps both poles
Changed one card only: `ch4-l2-a1` ("Meet the Magnet's Poles") in `work/science/ch04/ship/2.json`; no other activity differs, count stays 9.
Before: hook asked "What happens if you break a magnet into tiny pieces?" and revealed "The other is the South pole. Iron filings are tiny pieces of iron. Most iron filings stick near the ends of the magnet."
After: a1's second paragraph reads "If you break a magnet into tiny pieces, each piece is still a magnet. Each piece has a North pole and a South pole. So, one pole alone cannot exist."
The ship body now carries the live plain-English wording verbatim for its first paragraph, because the plain override in `work/plain/class6-science.json` is keyed by the old body and would otherwise stop applying; plain.apply changed 5 cards before, 4 after (a1 no longer rewritten, wording already plain).
Measured with the repo's own `plain.apply()` then `checkpoint_text.choose()` on the ship activities and reading.json hook: before answer matched the live pack exactly (119 chars); after answer is the two break sentences (115 chars, hook overlap 4, next-best sentence 2).
Live pack re-measured: `science-ch4-l2-chk` still carries the South-pole/iron-filings reveal, so the defect is live as filed; #618 open, ranked 1 in verify-2026-12-25-2200.md.
Facts 2.5-2.8 (smaller pieces are magnets with North and South poles; poles in pairs; single pole cannot exist, p.65) unchanged and still cited; no new fact, number or unit added.
JSON diff scope: only activities[0] body differs; old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #619, #620, #612, #613, #614, #615, #616, #617, #601, #600, #605, #606, #607, #604, #590, #569, #583, #586, #579, #572, #570, #581, #589, #587, #566, #580.


## Terry drop 2026-12-26-fix-mathematics-g7 - 2026-12-25T23:30:33Z (commit b7f0f60c)
files: work/mathematics-g7/ch03/ship/1.json, work/mathematics-g7/ch03/ship/boss.json, work/mathematics-g7/ch03/deep.json, work/mathematics-g7/ch03/facts.json
# Fix #621 — mathematics-g7 ch3-l1 lengths now read as whole units and one-tenths, not '2 7 cm'
Changed one lesson only (`ch3-l1`, "Smaller Units and Tenths") across its four source files: `ship/1.json` (a1/a4/a6/a8), `ship/boss.json` (a3), `deep.json` (lesson 1, question 1), `facts.json` (facts 1.4/1.5/1.7).
Before: "A length of 2 7 cm is two and seven-tenth centimetres", match pairs "2 7 cm"/"3 2 cm"/"3 4 units", options and why keys in the same broken form, deep d1 "A blue pin is 2 7 centimetres long", boss "A length of 2 7 cm is two and seven-______ centimetres".
After: "A length of 2 and 7 one-tenths cm is two and seven-tenths centimetres", "3 and 2 one-tenths cm", "3 and 4 one-tenths units" everywhere, with "seven-tenths/two-tenths" grammar fixed; no answer, option order, or value changed.
Wording, not decimal points: the boss card is titled "Read the fraction" (tags: fractions) and the decimal point is only taught in ch3-l3 ("What does one little dot tell us"), so "2.7 cm" in l1 would use notation the child has not met; "6 and 3 one-tenths" is the lesson's own existing form (a8).
Measured: broken lengths in the four files went 22 before (ship/1 14, boss 1, deep 2, facts 5, per-file counts) to 0 after; zero digit-space-digit matches remain in any file.
Measured with the repo's own `checkpoint_text.choose()` on ship/1 activities and the reading.json hook: before answer matched the live pack exactly; after answer reads "A length of 3 and 2 one-tenths cm is three and two-tenths centimetres. Smaller units help us make more exact measurements."
Live pack re-measured: `mathematics-g7` pack still carries "2 7" x4, "3 2" x4, "3 4 units" x1, so the defect is live as filed; #621 is open and ranked 1 in verify-2026-12-26-0300.md.
JSON diff scope: ship/1 only a1/a4/a6/a8 (19 activities, count unchanged), boss only a3, deep only lesson 1 question 1, facts only 1.4/1.5/1.7; every why key still matches its option; all four files parse.
Facts 1.4/1.5/1.7 (p.47-48) keep their values and page cites; no new fact, number or unit added.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #622 (same lesson's explore task wording), #623 (design hook photo), #624, #625, #619, #620, #612-#617, #601, #600, #605-#607, #604, #590, #569, #583, #586, #581, #579, #572, #570, #589, #587, #566, #580.


## Terry drop 2026-12-26-fix-mathematics-g7-2 - 2026-12-26T12:20:15Z (commit 954396d5)
files: work/mathematics-g7/ch03/explore.json
# Fix #622 — mathematics-g7 ch3-l1 explore tasks now name hundredths 0
Changed one card only: lesson 1 explore "Build Tenths" in `work/mathematics-g7/ch03/explore.json` (3 task `say` strings).
Before: "Set the ones to 3 and tenths to 4." / "Try ones 3 and tenths 2.", but every `when` also required `h == 0`; the card opens at 1.25, so following the words gave 3.45 and no tick.
After: "Set the ones to 3, tenths to 4 and hundredths to 0.", "Now set the ones to 2, tenths to 7 and hundredths to 0.", "Try ones 3, tenths 2 and hundredths 0."
Conditions kept, not relaxed: dropping `h == 0` would tick at 3.45 while `then` says "You built 3 units and 4 tenths", which would be untrue.
Measured: before, eval of task 1 `when` at o=3,t=4,h=5 is False; after, each say names all three values in its `when` and eval at the named state is True for all 3 tasks.
Looked at: live pack `mathematics-g7` Build Tenths tasks — same say/when mismatch live, so the defect is live as filed; #621 verified, #622 open, next ranked in verify-2026-12-26-0300.md.
JSON diff scope: only lesson "1" differs, only the 3 `say` strings; `when`/`then`/takeaway and lessons 2-6 unchanged; file parses.
No new fact, number or unit: hundredths 0 was already in every condition and on the card's steppers.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #623 (design hook photo), #624, #625, #619, #620, #612-#616, #601, #600, #604-#606, #590, #569, #583, #586, #581, #579, #572, #570, #589, #587, #566, #580.


## Terry drop 2026-12-26-fix-mathematics-g6 - 2026-12-26T15:31:36Z (commit 41834a4a)
files: work/mathematics-g6/ch10/ship/2.json
# Fix #627 — mathematics-g6 ch10-l2 concept a1 floor sum corrected
Changed one card only: `ch10-l2-a1` ("How Lift Movements Work") in `work/mathematics-g6/ch10/ship/2.json`; no other activity differs, count stays 16.
Before: "Moving up by three floors from Floor + 1 reaches Floor + 3." — wrong, 1 + 3 = 4.
After: "Moving up by two floors from Floor + 1 reaches Floor + 3." — 1 + 2 = 3.
This matches the lesson passage ("Moving from Floor + 1 by two floors reaches Floor + 3") and the next card a2, which keys two floors from +1 to Floor + 3.
Measured: wrong sentence count 1 before, 0 after in the file; JSON diff scope only activities[0] body.
Measured with the repo's own `checkpoint_text.choose()`: before answer carried the wrong sentence, after answer carries the corrected one; points unchanged.
Looked at: live pack `mathematics-g6` lesson ch10-l2 — a1 body still carries the wrong sentence live, so the defect is live as filed; #627 open, ranked 1 in verify-2026-12-26-1900.md.
No new fact, number or unit: two/+1/+3 are already in the passage and a2; src cites (ch10 p.245-246) unchanged.
Not screenshot-verified: the change is not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #628 (hindi-g7 deep MCQs), #629 (same lesson checkpoint hook, separate defect), #623, #624, #625 and older open defects.


## Terry drop 2026-12-26-fix-hindi-g7 - 2026-12-27T00:20:15Z (commit 9b1e07f8)
files: work/hindi-g7/ch10/deep.json
# Fix #628 — hindi-g7 ch10-l1 deep MCQs d3–d6 Hindi corrected
Changed one lesson only: lesson 1 questions d3, d4, d5, d6 in `work/hindi-g7/ch10/deep.json`; d1, d2, think, extras and lessons 2–5 identical, answers unchanged.
d3: "पायज़ब-धुन" → "पाज़ेब-धुन" (prompt and why), option "कृष्ण के ताकत" → "कृष्ण की ताकत".
d4: "इससे क्या गुण सामने आता है?" → "इससे कौन-सा गुण सामने आता है?"
d5: correct option and why "उनकी सुख और सुरक्षा की चाह" → "उनके सुख और सुरक्षा की चाह".
d6: option "बेसूदर" → "बदसूरत", why "बेसूदरता" → "बदसूरती".
Measured: 8 scoped replacements; in deep.json पायज़ब 2→0, कृष्ण के ताकत 1→0, क्या गुण 1→0, उनकी सुख 2→0, बेसूदर 2→0.
Looked at: live pack `hindi-g7` ch10-l1 activities 13–16 carry every fault as filed; #628 open, ranked 2 in verify-2026-12-26-1900.md (#627 already fixed/verified).
Hindi checks: `hindi-scan.py --book hindi-g7` on the live pack and on a simulated fixed pack both print "nothing to fix, total: 0 lessons" (rc 0); `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
No new fact, number or unit: same questions, options, order and answers; only the named words/grammar changed.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #629 (mathematics-g6 checkpoint hook), #623, #624, #625 and older open defects.


## Terry drop 2026-12-27-fix-mathematics-g6 - 2026-12-27T00:20:17Z (commit cfdabe2e)
files: work/mathematics-g6/ch10/reading.json, work/mathematics-g6/ch10/ship/2.json
# Fix #629 — mathematics-g6 ch10-l2 checkpoint now asks an answerable question
Changed one lesson only (`ch10-l2`): hook in `work/mathematics-g6/ch10/reading.json` lesson "2", and concept `ch10-l2-a1` in `work/mathematics-g6/ch10/ship/2.json`.
Before: checkpoint asked "Ready to discover what changes when a lift moves?" and revealed "You stand at the starting floor beside a lift. Its buttons invite you to explore movement."
After: hook asks "How does a lift’s movement change its floor?"; a1 body is two paragraphs, split after the Floor + 3 sentence, every word unchanged.
Measured with the repo's own `checkpoint_text.choose()` (passage + ship activities): before prompt/answer matched the live pack exactly.
After answer: "A lift’s starting floor and movement give its target floor. Moving up by two floors from Floor + 1 reaches Floor + 3."
Points after are a1's key points: add the movement to the starting floor; inverse of + 3 is – 3; a movement and its inverse make zero.
Looked at: live pack `mathematics-g6` ch10-l2 chk carries the rhetorical prompt and scene-setting reveal as filed; #629 open, ranked 3 in verify-2026-12-26-1900.md behind #627 (verified) and #628 (drop pending).
Plain check: neither the old hook nor a1 body is in `work/plain/mathematics-g6.json`, so no plain rewrite overrides the new text.
JSON diff scope: reading.json only lesson "2" hook; ship/2.json only a1 body, activity count stays 16; no new fact, number or unit.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #628 (drop pending), #623, #624, #625 and older open defects.


## Terry drop 2026-12-27-fix-science-g8 - 2026-12-27T12:20:20Z (commit 345685c3)
files: work/science-g8/ch05/ship/6.json
# Fix #624 — science-g8 ch5-l6 checkpoint now says why things bob or sink
Changed one card only: `ch5-l6-a1` ("Floating and sinking") in `work/science-g8/ch05/ship/6.json`; no other activity differs, count stays 9.
Before: hook asked "Why do some things bob on water while others sink?" and revealed "Some objects float on water, while others sink to the bottom. Water pushes upwards on a bottle pushed into it."
After: a1 defines upthrust/gravity first, then a second paragraph: "Things bob on water when gravity and buoyant force are equal, and sink when gravity is stronger. Pumice floats because it is less dense than water."
Key point 4 now reads "Pumice is less dense than water, so it floats." (was "Density affects buoyant force.").
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before answer matched the live pack exactly; after answer is the 96-character bob/sink sentence above.
Looked at: live pack `science-g8-ch5-l6-chk` still carries the float/bottle reveal, so the defect is live as filed; #624 open in verify-2026-12-26-0300.md, #627-#629 since fixed, #623 is a design hook photo.
No new fact, number or unit: equal gravity/buoyant force, pumice less dense than water and displaced-liquid weight are the card's own sentences (src ch5 p.76); "sink when gravity is stronger" is the direct inverse the lesson's a6/a7 explanations state.
JSON diff scope: only activities[0] body and keyPoints[3] differ; old file re-dump is byte-identical, so formatting is preserved; no `work/plain/science-g8.json` exists to override the wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #623 (design hook photo, same lesson), #625 and older open defects.


## Terry drop 2026-12-27-fix-hindi-g6 - 2026-12-27T16:20:20Z (commit bdc3a9c5)
files: work/hindi-g6/ch01/deep.json
# Fix #625 — hindi-g6 ch1-l1 deep d1 prompt now reads grammatically
Changed one card only: lesson 1 question d1 prompt in `work/hindi-g6/ch01/deep.json`; options, answer, why, think and lessons 2–5 identical.
Before: "अनन्या सकल पर हिमालय ऊँचा खड़ा है। आकाश चमक रहा है। उसके मन की हालत कैसी होगी?" — सकल is a non-word and the phrase is ungrammatical.
After: "अनन्या के सामने हिमालय ऊँचा खड़ा है। आकाश चमक रहा है। उसके मन की हालत कैसी होगी?"
Measured: सकल in deep.json 1 before, 0 after; JSON diff scope is only `/1/questions[0]/prompt`, question counts unchanged (5/5/3/3/5).
Looked at: live pack `hindi-g6` card `hindi-g6-ch1-l1-d1` still carries the सकल prompt (1 occurrence in the pack), so the defect is live as filed; #625 open, still reproducing in verify-2026-12-26-1900.md after #627–#629 were fixed and #623 is a design hook photo.
The scene wording matches the lesson passage ("आकाश चमक रहा है। हिमालय ऊँचा खड़ा है।"); no new fact, number or unit, and the keyed answer (गर्व और खुशी) and why lines are unchanged.
Hindi checks: `hindi-scan.py --book hindi-g6` on the live pack and on a simulated fixed pack both print "nothing to fix, total: 0 lessons" (rc 0); `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #623 (design hook photo), #612–#616, #619, #620 and older open defects.


## Terry drop 2026-12-27-fix-mathematics-g5 - 2026-12-28T00:20:19Z (commit e7d50023)
files: work/mathematics-g5/ch11/ship/1.json
# Fix #612 — mathematics-g5 ch11-l1 checkpoint now says add the sides to find the perimeter
Changed one card only: `ch11-l1-a1` ("Quilt, Lace and Border") in `work/mathematics-g5/ch11/ship/1.json`; no other activity differs, count stays 19.
Before: hook asked "How can we find just the right amount of lace for a quilt border?" and revealed "She wants to decorate it with lace. The lace must cover the entire border, and she has chosen two laces in different colours."
After: a1's second paragraph begins "To find the right amount of lace, find the perimeter of the quilt: add the lengths of all its sides." then keeps "Perimeter means the length of a shape's border" and adds that the perimeter is just the lace needed for the whole border.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before answer matched the live pack exactly (125 chars); after answer is the 100-character perimeter sentence above.
Looked at: live pack `mathematics-g5-ch11-l1-chk` still carries the story-only reveal, so the defect is live as filed; #612 open, next after #623 (design hook photo) and the fixed #624/#625/#627–#629 in the newest verify/handoff.
Facts 1.4/1.7/1.8 (lace covers the entire border; perimeter is border length, p.142) unchanged and still cited; adding side lengths is the lesson's own worked method, no new fact, number or unit.
JSON diff scope: only activities[0] body differs; old file re-dump is byte-identical, so formatting is preserved; no `work/plain/mathematics-g5.json` exists to override the wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #623 (design hook photo), #613–#616, #619, #620 and older open defects.


## Terry drop 2026-12-28-fix-science-g7 - 2026-12-28T00:20:21Z (commit 1880bf9b)
files: work/science-g7/ch07/ship/1.json
# Fix #613 — science-g7 ch7-l1 checkpoint now asks the hook question
Changed one card only: `ch7-l1-a1` ("Heat Around Us") in `work/science-g7/ch07/ship/1.json`; no other activity differs, count stays 9.
Before: checkpoint prompted "In your own words: Heat Around Us" and revealed "The Sun is the main source of heat and light for us on Earth. Kerala is nearer the equator than Sikkim."
Cause: the hook "Why can two places feel so different in the same winter?" shares no content word with a1's body, so `checkpoint_text.choose()` fell back to the section title.
After: a1 adds "Two places can feel different in the same winter because the place nearer the equator, like Kerala, is generally hot." and splits conduction into its own paragraph; every original sentence is kept.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before prompt/answer matched the live pack exactly.
After prompt is the hook question and the answer is that 117-character nearer-the-equator sentence; points unchanged.
Looked at: live pack `science-g7-ch7-l1-chk` still carries the section-title prompt, so the defect is live as filed; #613 open, next after the pending #612 drop and fixed #624/#625/#627–#629.
No new fact, number or unit: nearer the equator and generally hot are a1's own sentences (src ch7 p.89); no `work/plain/science-g7.json` exists to override the wording.
JSON diff scope: only activities[0] body differs; old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #612 (drop pending), #614–#616, #619, #620, #623 (design hook photo) and older open defects.


## Terry drop 2026-12-28-fix-hindi-g3 - 2026-12-28T12:20:21Z (commit 71c90d44)
files: work/hindi-g3/ch02/deep.json, work/hindi-g3/ch02/explore.json, work/hindi-g3/ch02/facts.json, work/hindi-g3/ch02/glossary.json, work/hindi-g3/ch02/ship/3.json, work/hindi-g3/ch02/ship/boss.json
# Fix #614 — hindi-g3 ch2 now prints दाना चुन and कैसी कलाकार
Changed six ch02 sources the defect names (`work/hindi-g3/ch02/`): deep.json, explore.json, facts.json, glossary.json, ship/3.json, ship/boss.json; no other file, lesson count unchanged.
Before: the poem line printed "दाना चनु कर लाती चींटी।" (चनु is not a word) and the wordlab sentence "सचमुच कै सी कलाकार है".
After: "दाना चुन कर लाती चींटी।" and "सचमुच कैसी कलाकार है" everywhere in ch02, including the glossary term "दाना चुन", options and their `why` keys (changed together, so keys still match options).
Measured: 32 replacements in source (चनु 28: deep 5, explore 3, facts 5, glossary 2, ship/3 11, boss 2; कै सी 4: explore 1, facts 2, glossary 1); both counts 0 after in every dropped file.
Looked at: live pack `hindi-g3` still carries चनु 22 times and कै सी once (ch2-l1 wordlab, ch2-l2, ch2-l3, exam, boss), so the defect is live as filed; #614 open, next after the collected #612/#613 drops.
चुन and कैसी are in `work/qa/hindi-words.txt`, चनु is not; the glossary's own aka already reads "दाना चुनना", and facts cite the lines to ch2 p.9.
Hindi checks: `hindi-scan.py --book hindi-g3` prints "nothing to fix, total: 0 lessons" (rc 0) on the live pack and on a simulated fixed pack (चनु/कै सी 0); `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
JSON diff scope: text-only replacements, every file parses, no structure, answer index or count changed; no `work/plain/hindi-g3.json` exists to override the wording.
खबू (10 in the live pack) is defect #615, a separate pass, and is byte-unchanged in every dropped file.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #615, #616, #619, #620, #623 (design hook photo) and older open defects.


## Terry drop 2026-12-28-fix-hindi-g3-2 - 2026-12-28T16:20:20Z (commit 5991065f)
files: work/hindi-g3/ch02/deep.json, work/hindi-g3/ch02/facts.json, work/hindi-g3/ch02/glossary.json, work/hindi-g3/ch02/ship/3.json, work/hindi-g3/ch02/ship/boss.json
# Fix #615 — hindi-g3 ch2 now prints खूब सजाती
Changed five ch02 sources the defect names (`work/hindi-g3/ch02/`): deep.json, facts.json, glossary.json, ship/3.json, ship/boss.json; no other file, lesson count unchanged.
Before: the poem line printed "घर को खबू सजाती चींटी।" (खबू is not a word) and the glossary term read "खबू सजाना".
After: "घर को खूब सजाती चींटी।" and term "खूब सजाना" everywhere in ch02, including options and their `why` keys (changed together, so keys still match options).
Measured: 16 replacements in source (deep 3, facts 4, glossary 2, ship/3 6, boss 1); खबू count 0 after in every dropped file, खूब delta equals खबू removed per file.
Looked at: live pack `hindi-g3` still carries खबू 10 times (ch2-l3, ch2-exam, chapter summary), so the defect is live as filed; #615 open, next after the collected #614 drop.
खूब is in `work/qa/hindi-words.txt`, खबू is not; facts cite the line to ch2 p.9, and the English gloss already reads "decorates the home beautifully".
Hindi checks: `hindi-scan.py --book hindi-g3` prints "nothing to fix, total: 0 lessons" (rc 0) on the live pack and on a simulated fixed pack (खबू 0); `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
JSON diff scope: text-only replacements, every file parses, no structure, answer index or count changed; no `work/plain/hindi-g3.json` exists to override the wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #616, #619, #620, #623 (design hook photo) and older open defects.


## Terry drop 2026-12-28-fix-hindi-g3-3 - 2026-12-29T00:20:19Z (commit df3f7d5a)
files: work/hindi-g3/ch02/explore.json, work/hindi-g3/ch02/glossary.json
# Fix #616 — hindi-g3 ch2-l1 wordlab मेहनत no longer defines itself
Changed one lesson's wordlab and its glossary source: `work/hindi-g3/ch02/explore.json` lesson 1 and the मेहनत term in `work/hindi-g3/ch02/glossary.json`; no other word, key or count changed.
Before: मेहनत meant "किसी काम को लगातार मेहनत से करना।" (defined with itself) and its quoted sentence was "चींटी बहुत मेहनती है।", which quotes मेहनती, not the noun.
After: meaning "किसी काम में पूरी कोशिश करना।" in meanings[1], the task's `then` line and the glossary term; quoted sentence is the poem line "मेहनत ही पूजा है प्रभु की," (glossary src ch2 p.9), which contains मेहनत.
Measured: old meaning 2→0 in explore.json and 1→0 in glossary.json, new meaning 2 and 1; JSON diff scope is exactly those 4 strings, both files parse.
The new meaning also separates मेहनत from श्रम in the same wordlab ("किसी काम को लगातार करना।"); कोशिश is in `work/qa/hindi-words.txt`.
Looked at: live pack `hindi-g3` ch2-l1 wordlab carries the circular meaning twice and the मेहनती sentence, and the live glossary carries it once, so #616 is live as filed; it was next after the collected #614/#615 drops.
Hindi checks: `hindi-scan.py --book hindi-g3` prints "nothing to fix, total: 0 lessons" (rc 0) on the live pack/glossary and on a simulated fixed pack/glossary; `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
No new fact, number or unit; no `work/plain/hindi-g3.json` exists to override the wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #619, #620, #623 (design hook photo) and older open defects.


## Terry drop 2026-12-29-fix-mathematics-g4 - 2026-12-29T00:20:21Z (commit a76e39ff)
files: work/mathematics-g4/ch02/ship/1.json
# Fix #619 — mathematics-g4 ch2-l1 checkpoint now answers the tree-from-above hook
Changed one card only: `ch2-l1-a1` ("Different Views and Drawings") in `work/mathematics-g4/ch02/ship/1.json`; no other activity differs, count stays 11.
Before: hook asked "What might a tree look like from above?" and revealed "Jagat asks the children to hide, and he will find them. Bholu is amazed by the tree from the top.", with "Jagat asks the children to hide." as the first tick point.
After: a1's body splits after the front-picture sentence and the second paragraph opens "From above, a tree is seen in its top view, which can look different from its front view."; every original sentence is kept.
First key point now reads "A tree seen from above is in its top view." (was the hide-and-seek line); the other two points are unchanged.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before prompt/answer/points matched the live pack exactly (97-char reveal).
After answer is the 89-character top-view sentence above, and the points are top view, kinds of views, and same-brick drawings.
Looked at: live pack `mathematics-g4-ch2-l1-chk` still carries the hide-and-seek reveal, so the defect is live as filed; #619 open, next after the uncollected #616 drop.
No new fact, number or unit: Bholu's tree from the top, Jagat's front picture, top/front/side views and different drawings of the same thing are a1's own sentences (src ch2 pp.24-25).
JSON diff scope: only activities[0] body and keyPoints[0] differ; old file re-dump is byte-identical, so formatting is preserved; no `work/plain/mathematics-g4.json` exists to override the wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #616 (drop pending, uncollected), #620, #623 (design hook photo) and older open defects.


## Terry drop 2026-12-29-fix-class6-science - 2026-12-29T12:20:21Z (commit c62f642c)
files: work/science/ch04/images.json
# Fix #620 — class6-science ch4-l2 hook credit now prints MikeRun, Vera Wurmsdobler
Changed one lesson only: entry "2" (ch4-l2, "The Poles of a Magnet") in `work/science/ch04/images.json`; no other entry differs, entry count stays 7.
Before: credit text and creator both read "MikeRun , Vera Wurmsdobler" with a space before the comma.
After: both read "MikeRun, Vera Wurmsdobler" (text keeps ", CC BY-SA 4.0, via Wikimedia Commons"); licence, URL, title, alt and caption unchanged.
Measured: "MikeRun ," in entry 2 went 2 before to 0 after; JSON diff scope is exactly those 2 strings, file parses, old file re-dump is byte-identical so formatting is preserved.
Looked at: live pack `class6-science` lesson `science-ch4-l2` sceneCredit carries the spaced form in both text and creator, so #620 is live as filed; it was next after the collected #619 drop.
No new fact, name or licence: only the stray space before the comma is removed; `work/plain/class6-science.json` contains no MikeRun string to override the credit.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: entry "5" (ch4-l5) in the same file carries the identical "MikeRun ," credit twice in source and live pack — same fault, separate lesson, not touched in this one-lesson pass; #623 (design hook photo) and older open defects.


## Terry drop 2026-12-29-fix-hindi-g2 - 2026-12-29T16:20:21Z (commit 67444d48)
files: work/hindi-g2/ch01/ship/1.json
# Fix #606 — hindi-g2 ch1-l1 match card no longer asks about untaught oil
Changed one card only: `ch1-l1-a5` ("दादी से जुड़ी बातें") in `work/hindi-g2/ch01/ship/1.json`; no other activity differs, count stays 9.
Before: pair 3 asked "दादी घुटनों में क्या मलती हैं?" with answer "तेल", but neither concept card (a1, a7) mentions oil at all.
After: pair 3 asks "दादी किसका बहुत इंतज़ार करती हैं?" with answer "नीमा का"; explanation now ends "…और वे नीमा का बहुत इंतज़ार करती हैं।"
Measured: JSON diff scope is exactly those 3 strings in a5, file parses, old file re-dump is byte-identical so formatting is preserved, no तेल left in a5.
Looked at: live pack `hindi-g2-ch1-l1-a5` carries the oil pair and a1/a7 bodies have no तेल, so #606 is live as filed.
Queue: #628 (hindi-g7 deep MCQs) and #613 (science-g7 checkpoint) checked first — both already fixed in source and live pack, not redone; #623 is a design hook photo.
No new fact: a1's own closing sentence is "दादी नीमा का बहुत इतज़ार करती हैं।" (src ch1 p.2); only the standard spelling इंतज़ार is used in the new pair.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: oil still appears in a8's wrong option, deep d2 and explain e1 in the same lesson — separate cards, not touched in this one-card pass; #605, #604 and older open defects.


## Terry drop 2026-12-29-fix-hindi-g2-2 - 2026-12-30T00:20:19Z (commit 98542edc)
files: work/hindi-g2/ch01/explore.json, work/hindi-g2/ch01/glossary.json
# Fix #605 — hindi-g2 ch1-l1 wordlab समय now has a real meaning and a lesson sentence
Changed one lesson's wordlab and its glossary source: `work/hindi-g2/ch01/explore.json` lesson 1 and the समय term in `work/hindi-g2/ch01/glossary.json`; no other word, key or count changed.
Before: समय meant "नीमा और दादी के खेल के समय की बात होती है।" (defined with itself, about play) and its quoted sentence was "मेरा समय नहीं कटता", which is not in the lesson cards.
After: meaning "दिन का कोई हिस्सा, जैसे दोपहर या शाम।" in meanings[1], the task's `then` line and the glossary term; quoted sentence is "घर पर उस समय सिर्फ़ दादी होती हैं।", a1's own key point, which contains समय.
Measured: old meaning 2→0 in explore.json and 1→0 in glossary.json; JSON diff scope is exactly those 4 strings, both files parse.
दोपहर and शाम are the lesson's own times (नीमा दोपहर में दो बजे आती है, शाम को खेलने जाती है); हिस्सा, दोपहर, शाम are in `work/qa/hindi-words.txt`.
Looked at: live pack `hindi-g2` ch1-l1 wordlab carries the old meaning twice and the old quote once, so #605 is live as filed; it was next after the collected #606 drop.
Hindi checks: `hindi-scan.py --book hindi-g2` prints "nothing to fix, total: 0 lessons" (rc 0) on the live pack/glossary and on a simulated fixed pack/glossary; `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
No new fact, number or unit; no `work/plain/hindi-g2.json` exists to override the wording. Glossary src ev kept as the book evidence line.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #604 (खबू in hindi-g2, separate pass) and older open defects; #623 is a design hook photo.


## Terry drop 2026-12-30-fix-hindi-g2 - 2026-12-30T00:20:21Z (commit 7fb84f00)
files: work/hindi-g2/ch01/deep.json, work/hindi-g2/ch01/facts.json, work/hindi-g2/ch01/glossary.json, work/hindi-g2/ch01/ship/1.json, work/hindi-g2/ch13/explore.json, work/hindi-g2/ch13/facts.json, work/hindi-g2/ch13/glossary.json, work/hindi-g2/ch12/glossary.json, work/hindi-g2/ch19/glossary.json
# Fix #604 — hindi-g2 now prints खूब बातें, खूब चहल-पहल
Changed nine hindi-g2 sources: ch01 deep/facts/glossary/ship-1, ch13 explore/facts/glossary, ch12 and ch19 glossary; no other file, counts unchanged.
Before: "दादी भी नीमा से खबू बातें करती हैं।" and glossary term "खबू" (खबू is not a word); ch13 "छोटे तालाब पर खबू चहल-पहल है।"
After: खूब in every place, including options, `why` keys, facts `say`/`ev` and glossary term/evidence, changed together so keys still match.
Measured: 18 replacements in source (ch01 deep 7, facts 2, glossary 2, ship/1 2; ch13 explore/facts/glossary 1 each; ch12 glossary 1; ch19 glossary 1); खबू 0 after in every dropped file, खूब delta equals खबू removed per file.
Looked at: live pack `hindi-g2` carries खबू 9 times (ch1-l1 a7, d4, d5, x1, x2) and live glossary 5 times, so #604 is live as filed.
Queue: #629, #625, #624 and #612 checked first — all already fixed in source and live pack, not redone; #628 likewise per the 19:45 pass; #623 is a design hook photo.
खूब is in `work/qa/hindi-words.txt`, खबू is not; no `work/plain/hindi-g2.json` exists to override the wording.
Hindi checks: `hindi-scan.py --book hindi-g2` prints "nothing to fix, total: 0 lessons" (rc 0) on the live pack/glossary and on a simulated fixed pack/glossary; `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
Stacking: ch01 glossary is based on the pending uncollected #605 drop (`2026-12-29-fix-hindi-g2-2`), so its old_sha256 is that drop's sha; collect #605 first or that one file drift-rejects and the other eight still land.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: the ch01 glossary meaning for खूब still describes familiar people's easy talk rather than "a lot" — separate wording fault, not touched in this spelling pass; older open defects.


## Terry drop 2026-12-30-fix-hindi-g8 - 2026-12-30T12:20:21Z (commit a2238db7)
files: work/hindi-g8/ch01/ship/2.json
# Fix #601 — hindi-g8 ch1-l2 checkpoint reveal now names the poet
Changed one card only: `ch1-l2-a1` ("कवि और कविता से परिचय") in `work/hindi-g8/ch01/ship/2.json`; no other activity differs, count stays 9.
Before: prompt "अपने शब्दों में: कवि और कविता से परिचय" revealed only "इस कविता का मुख्य भाव देश के प्रति प्रेम है। कविता में ‘हम’ शब्द देश के समस्त नागरिकों के लिए आया है।" — the poet appeared only in the tick points.
After: a1's body splits into four paragraphs (poet+theme, ‘हम’, शुक्ल जी's other writing, पत्थर जैसा हृदय); every original sentence is kept verbatim, in order, no new wording.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities: before prompt/answer matched the live pack exactly (101-char reveal, no poet).
After answer is the 98-character "‘स्वदेश’ कविता के रचयिता गयाप्रसाद शुक्ल ‘सनेही’ हैं। इस कविता का मुख्य भाव देश के प्रति प्रेम है।"; points unchanged (poet, theme, ‘हम’).
Looked at: live pack `hindi-g8-ch1-l2-chk` still carries the theme-only reveal, so #601 is live as filed; it is next after the collected #604–#606 drops.
Queue: #608–#610 are Kannada bulk-sweep feedback and #602 is damaged-line recording in `work/kn/**` — outside fix's single-card ownership, left for their lanes; #623 is a design hook photo.
No new fact, number or unit; no `work/plain/hindi-g8.json` exists to override the wording.
Hindi checks: `hindi-scan.py --book hindi-g8` prints "nothing to fix, total: 0 lessons" (rc 0) on the live pack/glossary and on a simulated fixed pack/glossary; `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
JSON diff scope: only activities[0] body differs (three paragraph breaks); old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #600 (english-g2 pedal wordlab) and older open defects.


## Terry drop 2026-12-30-fix-english-g2 - 2026-12-30T16:20:20Z (commit 0b25dda3)
files: work/english-g2/ch01/explore.json, work/english-g2/ch01/glossary.json
# Fix #600 — english-g2 ch1-l1 wordlab pedal now says push the pedals with your feet
Changed one lesson's wordlab and its glossary source: `work/english-g2/ch01/explore.json` lesson 1 and the pedal term in `work/english-g2/ch01/glossary.json`; no other word, key or count changed.
Before: pedal meant "The action the child does when riding the bicycle." — it names no pedal and could fit ringing the bell or sitting on the seat.
After: "To push the pedals with your feet so the bicycle goes." in meanings[1], the task's `then` line and the glossary term; quoted sentence "I pedal and I ride." unchanged.
Measured: old meaning 2→0 in explore.json and 1→0 in glossary.json; JSON diff scope is exactly those 3 strings, both files parse, old re-dumps byte-identical.
Looked at: live pack `english-g2-ch1-l1` wordlab keys pedal to the old meaning (old string twice in pack, once in live glossary), so #600 is live as filed; it was next after the collected #601 drop.
No new fact: the same lesson's d5 already keys pedal to "Push the pedals with your feet." and explains "to push the pedals with your feet so the bicycle goes"; no `work/plain/english-g2.json` exists to override the wording.
English checks: `english-scan.py --self-test` passes (0 wrong, rc 0); `--live --book english-g2` prints the pre-existing 23-lesson single-use-word review list (rc 1), not this wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: older open defects; #608–#610 Kannada bulk and #602 remain outside fix single-card ownership, #623 is a design hook photo.


## Terry drop 2026-12-30-fix-hindi-g8-2 - 2026-12-31T00:20:19Z (commit e4b5cf9d)
files: work/hindi-g8/ch01/explore.json, work/hindi-g8/ch01/glossary.json
# Fix #590 — hindi-g8 ch1-l1 wordlab स्वदेश now means अपना देश, राजा-रानी is named plainly
Changed one lesson's wordlab and its glossary source: `work/hindi-g8/ch01/explore.json` lesson 1 and the स्वदेश / राजा-रानी terms in `work/hindi-g8/ch01/glossary.json`; no other word, key or count changed.
Before: स्वदेश meant "इस कविता में देश के प्रति प्रेम को स्वदेश कहा गया है।" (that is राष्ट्र-प्रेम, already a glossary term) and राजा-रानी meant "देश का बहुत महत्व दर्शाने के लिए प्रयोग किया गया शब्द-समूह।", naming neither राजा nor रानी.
After: स्वदेश = "अपना देश — वह देश जिसके हम हैं।" and राजा-रानी = "देश के राजा और रानी; कविता में हम सब देशवासी ही अपने देश के राजा-रानी हैं।" in meanings[1]/[2], both task `then` lines and both glossary terms; quoted sentences unchanged.
Measured: each old meaning 2→0 in explore.json and 1→0 in glossary.json; JSON diff scope is exactly those 6 strings, both files parse, old re-dumps byte-identical.
Looked at: live pack `hindi-g8` carries each old meaning twice and the live glossary once each, so #590 is live as filed; it was next after the collected #600 drop.
No new fact: the wordlab's own quoted line is "हम हैं जिसके राजा-रानी॥" and राष्ट्र-प्रेम already carries the country-love meaning in the same glossary; अपना, देश, राजा, रानी, देशवासी are in `work/qa/hindi-words.txt`; no `work/plain/hindi-g8.json` exists.
Hindi checks: `hindi-scan.py --live --book hindi-g8` and the same scan on a simulated fixed pack/glossary both print "nothing to fix, total: 0 lessons" (rc 0); `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: older open defects; #608–#610 Kannada bulk and #602 remain outside fix single-card ownership, #623 is a design hook photo.


## Terry drop 2026-12-31-fix-mathematics-g4 - 2026-12-31T00:20:22Z (commit 901dec50)
files: work/mathematics-g4/ch01/ship/2.json
# Fix #586 — mathematics-g4 ch1-l2 checkpoint now answers what folding paper can make
Changed one card only: `ch1-l2-a1` ("Nets and Shape Models") in `work/mathematics-g4/ch01/ship/2.json`; no other activity differs, count stays 19.
Before: hook/checkpoint asked "What might we create by folding flat paper into magical shapes?" and revealed only the net definition: "When Diksha folds open and flattens a box, the unfolded form is called its net. A net is the box’s open, flat shape."
After: a1's body splits into two paragraphs after "The box returns to its earlier shape."; every original sentence is kept verbatim, in order, no new wording.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before prompt/answer matched the live pack exactly (116-char reveal).
After answer is the 111-character "Nets at the end of the book help us make models. The craft section groups the shapes under prisms and pyramids."; tick points unchanged (sphere-like shape, prism/pyramid models).
Looked at: live pack `mathematics-g4-ch1-l2-chk` still carries the net-definition reveal, so #586 is live as filed; it is next after the pending #590 drop, with #589 left as lesson-wide padding for teach.
No new fact, number or unit; no `work/plain/mathematics-g4.json` exists to override the wording.
English check: `english-scan.py --self-test` passes (0 wrong, rc 0).
JSON diff scope: only activities[0] body differs (one paragraph break); old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #583, #580, #579 and older open defects; #623 is a design hook photo.


## Terry drop 2026-12-31-fix-science-g10 - 2026-12-31T12:20:21Z (commit 7223a3b4)
files: work/science-g10/ch01/ship/3.json
# Fix #583 — science-g10 ch1-l3 checkpoint now says quicklime and water give out heat
Changed one card only: `ch1-l3-a1` ("Two reactions join the party") in `work/science-g10/ch01/ship/3.json`; no other activity differs, count stays 9.
Before: hook/checkpoint asked "Why does mixing quicklime with water make things so hot?" and revealed the combination definition plus "Some reactions also give out heat."
After: a1's body splits into two paragraphs after "These are called exothermic reactions."; every original sentence is kept verbatim, in order, no new wording.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before prompt/answer matched the live pack exactly (127-char reveal).
After answer is the 95-character "Calcium oxide and water combine to form slaked lime, and this reaction gives out a lot of heat."; tick points unchanged (combination, exothermic, slaked lime and heat).
Looked at: live pack `science-g10-ch1-l3-chk` still carries the combination-definition reveal, so #583 is live as filed; it is next after the collected #586 drop, with #589 left as lesson-wide padding for teach.
No new fact, number or unit; no `work/plain/science-g10.json` exists to override the wording.
English check: `english-scan.py --self-test` passes (0 wrong, rc 0).
JSON diff scope: only activities[0] body differs (one paragraph break); old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #580, #579 and older open defects; #623 is a design hook photo.


## Terry drop 2026-12-31-fix-mathematics-g6 - 2026-12-31T16:20:20Z (commit 4783a3c6)
files: work/mathematics-g6/ch01/ship/2.json
# Fix #579 — mathematics-g6 ch1-l2 checkpoint now states the hidden rule: add 2
Changed one card only: `ch1-l2-a1` ("Number Patterns") in `work/mathematics-g6/ch01/ship/2.json`; no other activity differs, count stays 11.
Before: hook/checkpoint asked "Can you spot the hidden rule inside a line of numbers?" and revealed "Now you meet two clear sequences. The odd-number sequence begins 1, 3, 5, 7 and continues with larger odd numbers." — no rule.
After: a1 gains its own paragraph, "Look at the odd numbers 1, 3, 5, 7 and the even numbers 2, 4, 6, 8: in each line the hidden rule is to add 2 to get the next number." and the odd/even sentences follow it; every original sentence is kept verbatim, in order.
Measured with the repo's own `checkpoint_text.choose()` on passage + ship activities and the reading.json hook: before prompt/answer matched the live pack exactly (114-char reveal).
After answer is the 132-character rule sentence above; tick points unchanged (counting/whole numbers, odd/even sequences, number theory).
Looked at: live pack `mathematics-g6-ch1-l2-chk` still carries the intro-sentence reveal, so #579 is live as filed; it is next after the collected #583 drop, with #589 and #580 left as lesson-wide work for teach.
No new fact, number or unit: a3 in the same lesson already keys "Add 2 each time; the numbers are odd." and explains 1+2=3, 3+2=5, 5+2=7; `work/plain/mathematics-g6.json` cards are prompt-keyed and hold no override for this concept body.
English check: `english-scan.py --self-test` passes (0 wrong, rc 0).
JSON diff scope: only activities[0] body differs (one added paragraph); old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #580 (science-g8 four-topic concept card, lesson-wide) and older open defects; #623 is a design hook photo.


## Terry drop 2026-12-31-fix-mathematics-g5 - 2027-01-01T00:20:20Z (commit 1e648146)
files: work/mathematics-g5/ch01/ship/2.json
# Fix #572 — mathematics-g5 ch1-l2 checkpoint now says how commas help: they break a number into parts
Changed one card only: `ch1-l2-a1` ("The TTh Column") in `work/mathematics-g5/ch01/ship/2.json`; no other activity differs, count stays 8.
Before: hook/checkpoint asked "How can commas make really big numbers easier to read?" and revealed "Ten Hundreds make one Thousand. Ten Thousands make Ten Thousand. A comma helps us read large numbers easily." — it never said how.
After: a1 gains its own paragraph, "Commas make big numbers easier to read by breaking them into parts: in 56,491, the comma separates 56 thousand from 491."; every original sentence is kept verbatim, in order.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before prompt/answer matched the live pack exactly (108-char reveal).
After answer is the 120-character sentence above; tick points unchanged (TTh, comma helps, place value columns).
Looked at: live pack `mathematics-g5-ch1-l2-chk` still carries the assertion-only reveal, so #572 is live as filed; it is next after the collected #579 drop, with #589 and #580 left as lesson-wide work for teach.
No new fact or number: a6 in the same lesson already reads 56,491 as fifty-six thousand four hundred ninety-one and explains it as 56 then 491; no `work/plain/mathematics-g5.json` exists to override the wording.
English check: `english-scan.py --self-test` passes (0 wrong, rc 0).
JSON diff scope: only activities[0] body differs (one added paragraph); old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #580 (science-g8 four-topic concept card, lesson-wide), #570/#569 checkpoint reveals and older open defects; #623 is a design hook photo.


## Terry drop 2027-01-01-fix-hindi-g7 - 2027-01-01T00:20:22Z (commit d98e42cf)
files: work/hindi-g7/ch02/ship/1.json
# Fix #570 — hindi-g7 ch2-l1 checkpoint now answers what happened when the brothers took their father's advice
Changed one card only: `ch2-l1-a1` ("पिता की सलाह") in `work/hindi-g7/ch02/ship/1.json`; no other activity differs, count stays 8.
Before: hook/checkpoint asked "क्या हुआ था जब भाइयों ने पिता की सलाह मानी?" and revealed "पिता ने भाइयों को बताया कि सोना-चाँदी से बढ़कर तेज़ दिमाग़ है।" — the advice itself, not what followed it.
After: a1's body splits into two paragraphs after the advice, and the second opens "भाइयों ने पिता की सलाह मान ली और भोजन के लिए काम करने का निश्चय किया।" ("यह बात" → "पिता की सलाह"); every other sentence is kept verbatim, in order.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before prompt/answer/points matched the live pack exactly (62-char reveal).
After answer is the 128-character "भाइयों ने पिता की सलाह मान ली और भोजन के लिए काम करने का निश्चय किया। वे पहाड़ों की कठिन यात्रा से बड़े शहर के पड़ोस में पहुँचे।"; tick points unchanged.
Looked at: live pack `hindi-g7-ch2-l1-chk` still carries the advice-only reveal, so #570 is live as filed; it is next after the pending #572 drop, with #589/#580 left as lesson-wide work for teach.
No new fact, number or unit: सलाह, मान, भोजन, निश्चय and the journey sentence are a1's own words (src ch2 p.14); no `work/plain/hindi-g7.json` exists to override the wording.
Hindi checks: `hindi-scan.py --live --book hindi-g7` and the same scan on a simulated fixed pack/glossary both print "nothing to fix, total: 0 lessons" (rc 0); `text-gate.py --self-test` fails rc 1 on unmodified main copies (दसूरी/दनिया matcher cases) — pre-existing, gate untouched.
JSON diff scope: only activities[0] body differs (one paragraph break, one phrase); old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #580 (science-g8 four-topic concept card, lesson-wide), #569 checkpoint reveal and older open defects; #623 is a design hook photo.


## Terry drop 2027-01-01-fix-science-g9 - 2027-01-01T12:20:22Z (commit 26955a70)
files: work/science-g9/ch02/ship/1.json
# Fix #569 — science-g9 ch2-l1 checkpoint now says microscopes let us see tiny structures
Changed one card only: `ch2-l1-a1` ("Cells Are the Basics of Life") in `work/science-g9/ch02/ship/1.json`; no other activity differs, count stays 9.
Before: hook/checkpoint asked "How can we see the tiny building blocks of life?" and revealed "All living organisms are made of cells. A cell is the basic level where life exists. Bacteria and yeast have only one cell." — no microscope, no seeing.
After: a1's body splits into two paragraphs before "Microscopes help us see tiny structures clearly."; every original sentence is kept verbatim, in order, no new wording.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before prompt/answer/points matched the live pack exactly (123-char reveal).
After answer is the 101-character "Microscopes help us see tiny structures clearly. Electron microscopes use electrons instead of light."; tick points unchanged (cells, basic level of life, microscopes).
Looked at: live pack `science-g9-ch2-l1-chk` still carries the cells-only reveal, so #569 is live as filed; it is next after the collected #570 drop, with #589/#580 left as lesson-wide work for teach.
No new fact, number or unit; no `work/plain/science-g9.json` exists to override the wording.
English check: `english-scan.py --self-test` passes (0 wrong, rc 0).
JSON diff scope: only activities[0] body differs (one paragraph break); old file re-dump is byte-identical, so formatting is preserved.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #580 (science-g8 four-topic concept card, lesson-wide) and older open defects; #623 is a design hook photo.


## Terry drop 2027-01-01-fix-english-g1 - 2027-01-01T16:20:22Z (commit ac17cae7)
files: work/english-g1/ch01/ship/1.json, work/english-g1/ch01/deep.json
# Fix #566 — english-g1 ch1-l1 ears now hear sounds, not any sound
Changed one lesson only: `work/english-g1/ch01/ship/1.json` (a1 concept body, a2 why, a4 fillblank prompt and explanation) and lesson "1" in `work/english-g1/ch01/deep.json` (think step, two why lines, explain answer).
Before: "Your ears hear any sound." — literally false (ears do not hear every sound) and not a Class 1 phrasing, reused across the lesson's cards.
After: "Your ears hear sounds." and the same swap in all 8 strings ("help you hear sounds", "Ears hear sounds, not eat."); no other word, key, answer or count changed.
Measured: 'any sound' 4→0 in ship/1.json and 4→0 in deep.json; recursive JSON diff is exactly 4 changed strings per file, both parse, activity count stays 9.
Looked at: live pack `english-g1` carries 'any sound' 14 times, so #566 is live as filed; it was next after the collected #569 drop, with #565/#567 design and #589/#580 lesson-wide.
No new fact, number or unit; no `work/plain/english-g1.json` exists to override the wording, and reading/explore/glossary carry no 'any sound'.
English checks: `english-scan.py --self-test` passes (0 wrong, rc 0); `--live --book english-g1` prints the pre-existing 4-lesson single-use-word review list (rc 1), not this wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #580 (science-g8 four-topic concept card, lesson-wide), #565/#567/#623 design and older open defects.


## Terry drop 2027-01-01-fix-english-g3 - 2027-01-02T00:20:19Z (commit 08a471f9)
files: work/english-g3/ch01/explore.json, work/english-g3/ch01/glossary.json
# Fix #410 — english-g3 ch1-l1 wordlab now defines stream and village fair by meaning, not plot
Changed one lesson's wordlab and its glossary source: `work/english-g3/ch01/explore.json` lesson 1 and the village fair / stream terms in `work/english-g3/ch01/glossary.json`; no other word, key or count changed.
Before: stream meant "The place by the water where the group stops." and village fair meant "The place where the hen and her chicks are going." — both name story events, not what the words mean.
After: stream = "A small river of flowing water." and village fair = "A fair held in a village, where people come together for fun." in meanings[0]/[1], the village-fair task `then` line and both glossary terms; quoted sentences unchanged.
Measured: each old meaning 1→0 for stream and 2→0 for village fair in explore.json, 1→0 each in glossary.json; JSON diff scope is exactly those 5 strings, both files parse, old re-dumps byte-identical.
Looked at: live pack `english-g3` carries the stream meaning once and the village-fair meaning twice, so #410 is live as filed; it is next after the collected #566 drop, with #589/#580/#417 lesson-wide and #565/#567/#623 design.
No new fact, number or unit: the same lesson already has the group cross the stream the hen cannot swim, and travel to the fair; no `work/plain/english-g3.json` exists to override the wording.
English checks: `english-scan.py --self-test` passes (0 wrong, rc 0); `--live --book english-g3` prints the pre-existing 19-lesson single-use-word review list (rc 1), not this wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #580 (science-g8 four-topic concept card, lesson-wide), #417 (mathematics-g4 multiplication fillblanks, lesson-wide), #565/#567/#623 design and older open defects.


## Terry drop 2027-01-02-fix-english-g3 - 2027-01-02T00:20:22Z (commit 969cee7f)
files: work/english-g3/ch02/ship/1.json
# Fix #380 — english-g3 ch2-l1 checkpoint now answers what happened when Badal opened his heart
Changed one card only: `ch2-l1-a1` ("Badal and Moti") in `work/english-g3/ch02/ship/1.json`; no other activity differs, count stays 9.
Before: hook/checkpoint asked "What would happen if Badal opened his heart to a new little friend?" and revealed "They were very happy together. One evening, Badal came back from school and saw a little puppy shivering in the cold."
After: a1 gains a closing paragraph, "When Badal opened his heart to a new little friend, he brought the little puppy home, cared for it, and named it Moti."; every original sentence is kept verbatim, in order.
Measured with the repo's own `checkpoint_text.choose()` on the ship activities and reading.json hook: before prompt/answer/points matched the live pack exactly (117-char reveal).
After answer is the 118-character closing sentence above; tick points unchanged (lived with mother, brought home a puppy, named it Moti).
Looked at: live pack `english-g3-ch2-l1-chk` still carries the story-summary reveal, so #380 is live as filed; it is next after the pending #410 drop, with #589/#580/#417 lesson-wide and #565/#567/#623 design.
Queue: #409 (14 explanations, many books), #408 (two exam cards), #402/#401 (explore tasks in five lessons) and #394 (65 cards) are not one-card fixes; #393 is already fixed in the live pack, not redone.
No new fact, number or unit: brought home, cared for it and named it Moti are a1's own sentences (src ch2 pp.15-16); no `work/plain/english-g3.json` exists to override the wording.
English checks: `english-scan.py --self-test` passes (0 wrong, rc 0); `--live --book english-g3` prints the pre-existing 19-lesson single-use-word review list (rc 1), not this wording.
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #589 (mathematics-g6 small-turns padding, lesson-wide), #580 (science-g8 four-topic concept card, lesson-wide), #417 (mathematics-g4 multiplication fillblanks, lesson-wide), #565/#567/#623 design and older open defects.


## Terry drop 2027-01-02-fix-english-g3-2 - 2027-01-02T12:20:22Z (commit 863b0206)
files: work/english-g3/ch01/ship/6.json
# Fix #378 — english-g3 ch1-l6-a8 dragorder now asks for alphabetical order, not the book's order
Changed one card only: `ch1-l6-a8` (dragorder) in `work/english-g3/ch01/ship/6.json`; no other activity differs, count stays 8.
Before: prompt "Put the X-ending words in the order shown in your book." with items ox, fox, box — a phone cannot show the book, so the order was unknowable on screen.
After: prompt "Put the X-ending words in alphabetical order.", items box, fox, ox, explanation "Alphabetical order is box, fox, ox: b comes before f, and f comes before o."
Measured: items == sorted(items) is True; 'shown in your book' 1→0 in the file; JSON diff scope is exactly ch1-l6-a8, old re-dump byte-identical so formatting is preserved.
Looked at: live pack `english-g3-ch1-l6-a8` still carries the book-order prompt and ox/fox/box items, so #378 is live as filed; alphabetical-order dragorders already exist in the same pack ("Put these game words in alphabetical order.").
Queue: newest verify (2026-12-26-1900) ranked #627-#629, all already fixed per handoff; #623 is a design hook photo, #589/#580/#417 lesson-wide, #409/#408/#402/#401/#394 multi-card/book, #393 already fixed live — #378 is next one-card defect.
No new fact, number or unit: same three X-ending words from a1/a2/a5 in the same lesson; no `work/plain/english-g3.json` exists to override the wording.
English check: `english-scan.py --self-test` passes (0 wrong, rc 0).
Not screenshot-verified: not live until Ella collects, merges and publishes; verify stays with Ella.
Left: #377 (mathematics-g7 false concept rule), #589/#580/#417 lesson-wide, #565/#567/#623 design and older open defects.

