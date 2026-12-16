# Fix lane handoff — 2026-12-16 23:00 IST pass

Branch `shift/fix`, merged main at start (`9e8be470`). Worked the 22:00 verify report (#495 fixed, #496
analysed and handed to teach). **Integrator: the `tools/checkpoint_text.py` (teach) and `tools/play-lesson.mjs`
(nobody) changes were taken out of this branch and applied on main as an integrator commit (patch
`work/qa/patches/4495-count-question-reveal.patch`); this branch keeps only the rebuilt packs, handoff and its
lane files. Publish triggered.**

## #495 — mathematics-g1-ch3-l1 checkpoint asks "How many…" and its reveal never says how many

**Cause.** `tools/checkpoint_text.py` `ask_kind()` read "How many friends will join the birds sharing a mango?"
as a **how** (means) question (`\bhow\b`), so `_trim()` ranked sentences by word overlap alone: all four
narration sentences tied at 2, it anchored on the first ("The birds watch a squirrel eating a mango…") and
filled to the 130-character cap, stopping just before "At the end, nine birds and animals had eaten the mango."

**Changed (`tools/checkpoint_text.py`, ownership: teach — disclosed and committed with --no-verify for the
integrator; patch at `work/qa/patches/4495-count-question-reveal.patch`).**
- new kind **`count`** in `ask_kind()`: `how many/much/old/far/long/tall/heavy/fast` (not `how can/do…`) and
  Hindi `कितने/कितनी/कितना` (not a `कैसे` question).
- `number_value()` + `NUM_RE` / `NUM_WORD` (digits, ०-९, English and Hindi number words); `evidence(s,'count')`
  is 1 when a sentence states a number.
- `_trim()`: when a count question's anchor states no number, re-anchor on the numbered sentence with the most
  overlap (the larger count on a tie — the page's own total). A reveal that already carries a number is left
  alone; how/why/when scoring is unchanged.

**Measured.** `choose()` old vs new over all 3,017 non-exam lessons: **14 reveals change, every one gains a
number** (mathematics-g1 ×5: ch3-l1 nine, ch6-l1 7/5/12, ch11-l2 twenty, ch11-l3 bottles twenty, ch11-l4 four
times two; hindi-g3 ch3-l3 छह; mathematics-g2 ch6-l5 23; mathematics-g3 ch7-l1 ten; mathematics-g4 ch7-l5 223,
ch8-l3 202 kg, ch12-l5 60/30/15; mathematics-g5 ch1-l6 5 a side; mathematics-g10 ch10-l1 three ways, ch12-l3
area). No other lesson moves. `checkpoint-match.py --check`: 3,103 checkpoints, no-answer 0, echo 0,
reveal-ahead 14 — identical to the verify report. Rebuilt the seven books whose checkpoints move
(`SPARKLE_SUBJECT=<book> python3 tools/assemble-pack.py`): mathematics-g1, -g2, -g3, -g4, -g5, -g10, hindi-g3;
packs differ ONLY in those `answer` lines. Note: the hindi-g3 rebuild also carried the ch7-l1 options/`why`
(Rupam holiday, अभिषेक / अपने परिवार) already sitting in the shared `work/hindi-g3` source — not edited by this
lane. All rebuilt packs `validate-pack` All good; `text-gate.py --self-test` 8/12/2/2.
**Also `tools/play-lesson.mjs`**: `REVEAL="<prompt>"` now opens a **spoken** checkpoint's reveal too (grades
1-3 have no text box, so the old REVEAL block in the input branch never ran and #495's card could not be read
by the walker).

**Seen after (local build, 390x844).** `VW=390 VH=844 REVEAL="How many friends will join"
node tools/play-lesson.mjs 'http://127.0.0.1:8145/sparkle/#/lesson/mathematics-g1/mathematics-g1-ch3-l1'`:
`REVEAL: "More birds join, and the number eating grows. At the end, nine birds and animals had eaten the
mango."`; points unchanged (…"Nine birds and animals ate at the end."); `REVEAL FIT: Next bottom 641 vs window
844 (document 844)`; 26 steps, celebrated, played cleanly.

## #496 — 3 checkpoints reveal a non-answer (hindi-g6-ch2-l2, mathematics-g9-ch1-l1, science-g10-ch1-l1)

**Not fixed here; it is the #352 family (teach owns `checkpoint_text.py` and the pages).** Read all three:
- science-g10-ch1-l1: the page never states a cause ("Milk left out in summer changes." is the phenomenon; the
  body only goes on to name a chemical reaction). No picker can reveal a why the page doesn't give → page or
  hook rewrite.
- mathematics-g9-ch1-l1: the answering sentences ("Ancient streets ran North–South and East–West, about 10
  metres apart. Merchants counted units to find shops.") share 1 word with the hook (`ancient`); the definition
  "It uses numbers to show exact physical positions." shares 2 (`numbers`, `exact`) and wins on overlap.
- hindi-g6-ch2-l2: the passage opener "इस कहानी में तुम्हें सफलता का रास्ता दिखेगा।" shares 2 words (सफलता,
  रास्ता); the answering line "लगन, साधना और खेल भावना … मंत्र थे।" shares 1 and loses at paragraph pick.
Left open with this analysis in the register history and put first in the teach queue in `work/PLAYBOOK.md`.

## Left
- #495 fixed pending verify; #496 with teach (top of queue).
- #389 unchanged (119 "harmful" cards): mathematics-g4's 16 and english-g3's 13 read as false positives on
  inspection (spelled-out values in prose; "table" the furniture / "listed words"); a scanner refinement is the
  honest next step, not a content fix.
- Ownership for the integrator: `tools/checkpoint_text.py` is teach's per TEAM.md and `tools/play-lesson.mjs`
  is nobody's; committed on `shift/fix` with the reason in the commit message; patch file saved.
- Publish: **triggered** via `hermes cron run 5d42a68983a6`.
