# Fix lane handoff — 2026-12-01 15:45 IST pass

Branch `shift/fix`, from main `54d365af`. Tool change this pass: `tools/play-lesson.mjs`.
Worked from `work/qa/verify-2026-12-01-1500.md` (live build `d792f91b`). Earlier passes are in this
file's git history.

## #167 — a first wrong MCQ tap showed the answer in green (fixed, site-wide)

The worst thing on the site: tap one wrong option and the app painted the correct one green before the
"Try again" sheet, so the retry was a copy. The sheet's own copy ("two wrong answers are crossed out")
was also untrue at that moment: nothing was crossed out until the retry render.

**Cause:** `check()` in `mcq.js` / `listenpick.js` / `watchanswer.js` paints `.option--correct` on every
answer, and `handleSubmit` only decides a first miss earns a hint *after* `check()` has run.

**Changed** (`public/engine/app.js`): the hint branch calls `quietAnswer(root, hint)` before `showHint` —
it takes the green back and crosses out the choices the hint names (`crossOut`, now shared with
`applyHint`). `watchanswer.js` gained `data-choice` so the cross-out selector reaches it (it was the only
option card without one). Second miss and no-hint misses still reveal the answer, as intended.

**Proof, same tool both sides** (`WRONG="Which items can we use"`, `science-g7-ch1-l3` a3 at 390):
live `d792f91b` → `GREEN AT HINT: 1 CROSSED: 0`; `shift/fix` → `GREEN AT HINT: 0 CROSSED: 2`.
Seen in the shot: A and C struck through (C also red as the tap), B and D plain, no green. The retry is
now a real 50/50 and the sheet's words are true. The `WRONG` block now prints `OPTIONS AT HINT` and the
green/crossed counts, so the next pass can measure this instead of eyeballing it.

## #161 — "Next lesson" after a finished lesson offered chapter 1 (fixed)

`nextLesson()` walked the book from the start and returned the first undone lesson, so a child who
opened chapter 3 was offered ch1-l1 at the end of it.

**Changed:** `nextLesson(after)` walks from the lesson just finished (boss included), wrapping once
round the book if nothing later is undone — the old first-undone answer, so no dead end. Home and the
practice screen still call it with no argument, where "first undone" is the right meaning.

**Proof** (`play-lesson`, deep link `#/lesson/science-g7/science-g7-ch1-l3`, nothing else done, 390):
live offers "Next lesson: Science Takes Flight" (ch1-l1); `shift/fix` offers "Living Things, Time and
Shadows" (ch1-l4), the lesson that actually follows.

## #4 — coordinate-plane numerals were 9 px of pale lilac (fixed)

`plane()` in `public/engine/core/explorables.js` drew axis numerals at 14 SVG units in `#6b5a8a`. The
card is drawn at 600 and shown at 344 on a 390 phone (scale 0.57), so 14 units landed at 9 px.

**Changed:** numerals 14 → 19 units, weight 700, fill `#443a63`, set a little further off the axis, and
clamped inside the card's safe area (the parabola's y = -4 numeral would otherwise fall off the bottom
edge — `design-audit` caught that on the first attempt).

**Measured at 390**, `mathematics-g9-ch1-l3` step 8: numerals 12 px tall, contrast 9.46:1 (was 9 px,
5.56:1); the "(2, 3)" label is 10 px; 0 clashing label boxes. `design-audit` 181 drawn, 0 flagged.
Probe kept outside the repo: `/tmp/measure-axis.mjs`.

Note for the audit's owner: #4 survived 181/181 clean passes because the numerals sat at exactly the
14-unit floor, and 14 units *is* 8 px on a phone. A floor that equals the failure is not a check.

## #168 — a concept card opened with a pronoun that pointed at nothing (fixed)

`science-g7-ch1-l3` a1 read "Materials have properties we can examine. **It** asks why some fruits are
sour." The fact it was condensed from (`work/science-g7/ch01/facts.json:144`) says "The book asks…".

**Changed:** `work/science-g7/ch01/ship/3.json` body → "The book asks why some fruits are sour, and what
happens when a haldi stain is washed." Also "may trickle down into **the** ground". Rebuilt with
`SPARKLE_SUBJECT=science-g7 python3 tools/assemble-pack.py`; the only pack diff is that body and its
mirror in the "say back" answer. Concept card at 390 now reads "The book asks…", no "It asks".

## Left for other lanes

- **#141 (design):** unchanged, and it is a card split, not CSS. Numbers from the last pass stand:
  `stage=172 tray=326 actions=56, Next +33px` at 390. The teach/design owner has to split the money card.
- **#153 (teach):** `mathematics-g6-ch2-l2` c2–c9 are still seven turn-counting sums; only a4 asks about
  the angle. Seven of eight fill-blanks have to be rewritten, so it is a content pass, not a one-line fix.
  Top of the teach queue in `work/PLAYBOOK.md`.
- **#166 (text/teach):** the Class 4 festival card still teaches three of the six tastes in the body and
  the other three in the worked card. The contradiction is now body ↔ worked example, so the body's
  taste list has to be rewritten against facts 5.1.x. Also queued for teach.
- **#135–#138:** unchanged, owner unchanged.
- `lesson-audit --book science-g7`: ch1-l3 is flagged `same-shape-practice` (9 of 12 questions are mcq),
  as are 38 other lessons in the book. Pre-existing and systemic, not caused by this pass.

## Publish

Triggered this pass (`hermes cron run 5d42a68983a6`, the publisher job). The integrator merged `shift/fix`
as `ec3cb19e` and published build `ec3cb19e` at 10:51:53Z / 16:21 IST, 43 books. `#168`'s source lives in
the shared `work/` tree, so the normal rebuild picked it up.

**Verified on the live build, not the branch:** `#167` — the first wrong tap on `science-g7-ch1-l3` a3 at
390 now shows green 0 / crossed 2 (was 1 / 0). `#161` — finishing `science-g7-ch1-l3` with nothing else
done offers "Living Things, Time and Shadows" (ch1-l4), not ch1-l1. `#4` — the axis numerals measure 12 px
in `#443a63` at 390, against a 10 px point label, no clashes. `#168` — the concept card reads "The book
asks why some fruits are sour…". All four are `verified` in the register with the live evidence.
