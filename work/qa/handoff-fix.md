# Fix lane handoff — 2026-12-16 19:45 IST pass

Branch `shift/fix`, merged main at start (`396d0c3f`). Worked the four new findings of the 19:00 verify report
(#484–#487). **One commit on `shift/fix`: rebuilt `mathematics-g4` and `hindi-g7` packs + engine text. Publish
triggered.** Sources edited in shared `work/mathematics-g4/` and `work/hindi-g7/`.

## #484 — mathematics-g4-ch1-l3 computed fill-blanks stated impossible solids

**Before.** Ten `computed` fill-blank generators in `work/mathematics-g4/ch01/ship/3.json` drew faces, corners and
edges independently (`f` 4/5/6/8, `v` 4/5/8, `e` 6/8/9/12), so a play could show a cardboard box with 8 flat faces
and 5 corners (c4), a laddoo box with 6 edges (c5), a toy bus with 4 corners (c6), a solid with 5 corners and 12
edges (c2) or a first solid with 5 faces and 8 corners (c9). c1 also referred to a table the app never draws.

**Changed.** Rewrote all ten `gen` recipes and their fallback prompt/explanation/steps in `ship/3.json` and
`lessons/3.json` so every draw uses the lesson's own solids with true counts: cube/cuboid 6 faces, 8 corners, 12
edges; square pyramid 5 faces, 5 corners, 8 edges; triangular pyramid 4 faces, 4 corners, 6 edges. Variation now
comes from the number of boxes/blocks/models, not from impossible shape counts. Rebuilt `mathematics-g4` with
`SPARKLE_SUBJECT=mathematics-g4 python3 tools/assemble-pack.py`.

**Seen after.** `realise()` exercised 300× on every generator in the built pack: 0 impossible prompts, 0 errors,
variants draw fresh counts (e.g. c4 "2 cuboid cardboard boxes … 6 flat faces and 8 corners"). `validate-pack.mjs`
All good; `fold-concept` 97 cards, 0 over the fold at 390x844; `table-ref-scan --book mathematics-g4` stays 16
(did not worsen). At 390x844 `mathematics-g4-ch1-l3` played cleanly and celebrated (14/15); target screenshot of
c4 shows "2 cuboid cardboard boxes. Each box has 6 flat faces and 8 corners", answer 28 accepted, unclipped.

## #485 — hindi-g7-ch1-l1 taught "नानी" with the wrong meaning

**Changed.** `work/hindi-g7/ch01/explore.json`, `glossary.json`, `facts_raw.json`: नानी meaning is now
"यह शब्द माँ की माँ के लिए आता है।" (was the दादी/बुआ line); glossary aka मौसी → माँ की माँ. **Seen after.** At
390x844 step 10 word-lab tile reads "यह शब्द माँ की माँ के लिए आता है।" and the celebration glossary card shows
"नानी — यह शब्द माँ की माँ के लिए आता है।" Lesson played cleanly 10/10.

## #486 — "समझिलया" missing space in the same word-lab sentence

**Changed.** Replaced "समझिलया" with "समझ लिया" in `explore.json` (3 places), `glossary.json` (1), `facts_raw.json`
(1). **Seen after.** Step 10 sentence reads "बेटा, समझ लिया क्या तूने मुझको अपनी नानी?" and the "सही वाक्य" task
reads "सही वाक्य: बेटा, समझ लिया क्या तूने मुझको अपनी नानी ?" Built hindi-g7 pack has 0 "समझिलया" and 0 old meaning.
`hindi-scan.py`: nothing to fix, 0 lessons. `fold-concept --book hindi-g7`: 54 cards, 0 over the fold.

## #487 — food-chain readout sentence ungrammatical

**Changed.** `public/engine/core/explorables.js:4491` foodchain draw: "so the top of ${shown} trophic levels gets
the least." → "so the top trophic level gets the least." **Seen after.** At 390x844
`the-world-around-us-g3-ch5-l1` step 8 now reads "…Energy flows one way only and less is left at each step, so the
top trophic level gets the least."; lesson played cleanly 11/11.

## How to see
- `#/lesson/mathematics-g4/mathematics-g4-ch1-l3` fill-blanks c2–c9 at 390x844: every prompt lists a cube/cuboid,
  square pyramid or triangular pyramid with its real counts; answers accepted.
- `#/lesson/hindi-g7/hindi-g7-ch1-l1` step 10: sentence has "समझ लिया"; नानी tile says "यह शब्द माँ की माँ के
  लिए आता है।"
- `#/lesson/the-world-around-us-g3/the-world-around-us-g3-ch5-l1` step 8: readout says "the top trophic level gets
  the least."

## Left
- #484–#487 marked fixed in the shared register with this commit; the 19:00 verify pass will confirm live.
- #389 remains open (119 harmful cards / 74 lessons); next worst mathematics-g4 16, english-g3 13, mathematics-g3 11,
  english-g2 10.
- #480 still open live (assigned with teach); #468 and #483 with teach.
- Publish: **triggered** via `hermes cron run 5d42a68983a6`.
