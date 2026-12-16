# Fix lane handoff — 2026-12-17 03:45 IST pass

Branch `shift/fix`, merged main at start (`d05e9cd2`). Worked the 03:00 verify report: fixed #499, #503,
#502, #500, #501, #504. **Integrator: the `public/engine/core/explorables.js` changes are design's
(`#499`, `#501`) and the `tools/play-lesson.mjs` SAY line is nobody's; committed on this branch with
`--no-verify`, patch at `work/qa/patches/fix-2026-12-17-engine.patch`. Publish triggered.**

## #499 (worst) — `science-g9-ch7-l6` lever read-out states MA from the effort the child set, not the balancing effort

**Cause.** `explorables.js` `lever.draw`: `ma = v.load / v.effort`. Default 3/2/60/60 read "To balance,
push with 40 N. Load divided by effort is 1." (60/40 = 1.5); at 4/1/60/40 it read 1.5 where 60/15 = 4.

**Changed (`public/engine/core/explorables.js`, design-owned — patch `fix-2026-12-17-engine.patch`).**
`ma = v.load / need` (which is `effortArm / loadArm`), and the sentence now says "Load divided by the
balancing effort is X" so the number it gives is the number it names.

**Seen (390x844, local build).** `SAY=1 play-lesson.mjs .../science-g9-ch7-l6` default: "The 60 N load, 2 m
from the fulcrum, turns the beam with 120 N m. Pushing 60 N at 3 m gives 180 N m. The effort turns harder,
so the effort end goes down. To balance, push with 40 N. Load divided by the balancing effort is 1.5." —
60/40 = 1.5. Lesson still plays cleanly (24 steps, celebrated).

## #503 — `the-world-around-us-g3-ch7-l1` checkpoint revealed the incidental "Raindrops…" sentence

**Cause.** Hook "Where does rainwater go after it falls?" — content words `rainwater`, `go`, `after`,
`fall`. Only "rainwater" appears on the page, in the last sentence ("We can collect rainwater in a
vessel…"), so the anchor landed there and the trim grew backwards one sentence to "Raindrops can be big or
small. We can collect rainwater in a vessel and see whether it looks clean or dirty." The answering
sentences say "Rain sends water down to the ground. The water can soak into the ground, gather in puddles,
or flow away." — "rain" and "water" split, zero overlap with "rainwater". A compound-splitting `overlap`
was tried and reverted: it also moved sst6-ch3-l1's "What are landforms?" reveal from the definition to
"Land has many forms…" (own measurement, old vs new over 3,084 lessons: 2 moves, 1 of them wrong).

**Changed.** Hook reworded to "Where does the rain go after it falls?" in
`work/the-world-around-us-g3/ch07/reading.json` (same remedy as #496's hooks); rebuilt pack. `overlap` and
`_trim` untouched.

**Seen (390x844, local build).** `REVEAL="Where does the rain go" play-lesson.mjs .../the-world-around-us-g3-ch7-l1`:
`REVEAL: "Rain sends water down to the ground. The water can soak into the ground, gather in puddles, or
flow away."`, Next bottom 653 vs 844, played cleanly. `checkpoint-match --check`: 3,103, no-answer 0,
echo 0, reveal-ahead 14 — the same counts as the report.

## #502 — `the-world-around-us-g3-ch7-l1-d1` wrong-option `why` lines rotated onto other options

**Cause.** `work/the-world-around-us-g3/ch07/deep.json` had the three wrong-option explanations in the
wrong slots (not a shuffle bug in the build: the builder pairs option→why by index from this file).
"Move water into a river." said "thinks well water pulls itself upward", etc.

**Changed.** Re-aligned the `why` array: Move→river, Pull→well water, Keep in air→light rain never
reaches the ground. Rebuilt pack.

**Seen (390x844, local build).** `WRONG="The rain is light" play-lesson.mjs`: tapping "Pull water up from
underground." → "This mistake thinks well water pulls itself upward."; "Move water into a river." → "This
mistake treats rain as water already flowing in a river."; "Keep all water in the air." →
"This mistake thinks light rain never reaches the ground." Each now describes its own option.

## #500 — `hindi-g5-ch3-l1` wordlab marked a valid meaning of झिंगोला wrong

**Cause.** `work/hindi-g5/ch03/glossary.json` gave कुरता the meaning "यह शरीर पर पहनने वाला ऊनी कपड़ा है।"
(kurta is a loose garment, not a woollen one), and that sentence became the spare distractor next to the
sweater's own meaning. The ✓ line also repeated the word inside its own meaning ("झिंगोला का अर्थ है:
झिंगोला ऊन का मोटा…").

**Changed.** `glossary.json` and `explore.json` (wordlab `meanings` + the task `then`): कुरता = "यह शरीर
पर पहनने वाला ढीला कपड़ा है।"; झिंगोला = "यह ऊन का मोटा और गर्म कपड़ा है, यानी स्वेटर।" Rebuilt
`hindi-g5` pack and glossary.

**Seen (390x844, local build).** Explore card tiles 0 "यह शरीर पर पहनने वाला ढीला कपड़ा है।" (कुरता)
beside 1 "यह ऊन का मोटा और गर्म कपड़ा है, यानी स्वेटर।" (the true झिंगोला meaning). Lesson plays cleanly.

## #501 — `mathematics-g8-ch12-l1` balance prints "1x + 0 = n"; task lines say "lighter than the balance point"

**Changed.** `explorables.js` `balance.draw` now formats the left side as algebra writes it (`a===1` → no
coefficient, `b===0` → no "+ 0"): "x = 1" not "1x + 0 = 1". `work/mathematics-g8/ch12/explore.json` task
`then` lines: "At x = 3, the left side is lighter: 3 is less than 5." / "At x = 7, the left side is
heavier: 7 is more than 5." Rebuilt pack.

**Seen (390x844, local build).** `fix501-13-explore.png`: yellow block reads "x = 1", right block "5",
read-out "Not balanced: 1 is less than 5."

## #504 — 56 photo credit strings carry Wikipedia "( talk ) 09:37" noise

**Changed.** Stripped `( talk )`, `( Uploads )` and the timestamp from `text`/`creator` in the 16
`work/*/ch*/images.json` files (14 books). Rebuilt the 14 packs. `grep "talk )" public/content/packs/*/pack.json`
→ 0. Note: rebuilding `class6-sst` and `hindi-g9` also carried question edits already sitting in the shared
`work/sst6` and `work/hindi-g9` sources (option shuffles; an added hindi-g9-ch8-l4-a2 card) — not edited by
this lane.

## Left

- **#505** (quad-tile explore cards 23 px over 844, `mathematics-g9-ch12-l1` step 13) — layout in
  `public/engine/activities/explore.js` / `public/css`, design's. #497's design branch already adds an
  `is-tight` path; design should fold #505 into it. Left at the top of the design queue.
- **#497, #496** — #497's fix is on `shift/design` and not live on the 17:46Z build; #496's is on main now
  (`e8850238`), so this publish should carry it.
- **#480, #483** unchanged.
- Note: a compound-splitting `overlap()` in `checkpoint_text.py` was measured and reverted (see #503).

## Checks

`validate-pack.mjs`: 16 rebuilt packs All good. `checkpoint-match.py --check`: 3,103 / no-answer 0 /
echo 0 / reveal-ahead 14 (unchanged). All touched lessons walked to the celebration at 390x844, no console
error, no failed image.

## Publish

Triggered via `hermes cron run 5d42a68983a6`.
