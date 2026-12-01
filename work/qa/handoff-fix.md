# Fix lane handoff — 2026-12-01 09:45 IST pass

Branch `shift/fix`, from main `76cb762a`. Tool change this pass: `tools/play-lesson.mjs`.
Worked from `work/qa/verify-2026-12-01-0900.md` (live build `4a83f01c`). Earlier passes are in this
file's git history.

## #160 — the fraction worked example's picture contradicted its question (fixed)

`mathematics-g4-ch5-l1` w2, source card `ch5-l1-c10` in `work/mathematics-g4/ch05/ship/1.json`.

The card's `gen` recipe draws `n` from 16/32/48/64/80 **every time it is shown**, and its picture was a
fixed `fraction` of 16 parts with `shaded = n/16`. At n=48 a child read "cut into 48 equal parts" above
a caption "3 of 16 equal parts". Not a build accident: `public/engine/core/gen.js` re-rolls the numbers
on every play, so four draws in five were wrong, live, today.

**Changed:** `gen.model` is now a `tape` of the two shares the sentence names — `Samina = n/4`,
`Ikra = 3*n/4`, `total = "{n}"` — and the fallback `modelSpec` is the n=16 instance of that picture.
A fraction diagram cannot show 48 parts legibly (the engine caps it at 16), so the picture stopped
claiming a partition count and shows the quarter the sentence names instead.

**Proof, measured:** the engine's own `realise()` run over 400 seeds draws n = 32, 48, 64, 80; every one
resolves to a picture whose total equals the prompt's part count (48 → Samina 12 + Ikra 36 = 48,
answer 3). 0 contradictory. Script: `~/.hermes/cache/scratch/model-agrees.mjs` (kept outside the repo).

**Seen at 390×844** (`play-lesson` with `TARGET=-w2`): the card reads "Ikra has one drawing sheet cut
into 48 equal parts…", the bar is labelled Samina | Ikra with the bracket total 48, the steps read 12
parts → 4 × 3 = 12 → "Each group has 3 small parts", answer 3. Shot
`/tmp/fixw2-target-mathematics-g4-ch5-l1-w2.png`, nothing clipped, Next reachable.

**Class check, all 43 packs:** a scan for "the sentence draws the partition from a parameter while the
picture fixes it" (`into {n} equal parts` plus a literal in `model.parts/rows/cols/groups/size`) finds
one other card, `mathematics-g5-ch2-l2-w1`, where the fixed 2-of-6 diagram illustrates the constant part
of the sentence and the parameter is the redrawn numerator — a false positive, no change made.

## #162 — three Hindi faults in `hindi-g8-ch2-l1` (fixed)

`work/hindi-g8/ch02/ship/1.json`:

- a1 body and a2 stem: "लेखक और उसका परिवार … महसूस करता है?" → **करते हैं** (compound subject).
- a2 option 4 "नींदा", not a Hindi word → **सोया हुआ**.
- a5 explanation "तोते, कौए और अलग-अलग तोते-पक्षी घर आते हैं" → **आँगन के आम के पेड़ पर तोते और कौए जैसे
  अलग-अलग पक्षी रहते हैं।**

Proof: rebuilt `hindi-g8`; built pack has 0 "नींदा" and 0 "अलग-अलग तोते-पक्षी"; `hindi-scan` 0
child-facing faults; played the lesson at 390 in Hindi — the card now asks "…अपने घर में कैसा महसूस
करते हैं?" with सोया हुआ in the options. The four other "महसूस करता है" left in the book have singular
subjects (परिवार as a collective, बच्चा, वह) and are correct.

## Left for other lanes

- **#141 (design, reproduced again):** `mathematics-g2-ch10-l1` step 12 measured at 390 this pass:
  `controls=7 tray=yes stage=172 tray=326 actions=56 next +33px`. Seven stepper chips in two columns is
  four rows of tray; no CSS breathing gets that back on the screen. The honest fix is the card: split the
  money sim into two steps or to four inputs. A three-column squeeze puts the nudge buttons at ~34 px,
  under a child's thumb — do not do that.
- **#161 (design):** `nextLesson()` in `app.js` still offers the book's first undone lesson.
- **#153 (teach):** the Class 6 angles fill-blanks are still seven turn-counting sums.
- **#4, #135–#138:** unchanged, owner unchanged.
- The maths six-non-computed-card cap in `assemble-pack.py` still silently deletes a concept card added
  to a maths lesson (unchanged from the previous handoff).

## Tooling

`tools/play-lesson.mjs` gained two backward-compatible helpers, both silent without their env vars:

- `TARGET=<id suffix>` shoots and prints the exact card a defect names (clicking "Show me how" / "Next
  step" first, so a worked example is photographed with its steps shown), with the picture's own text
  and how far the Next button sits below the fold;
- the explore fold line now reports `stage/tray/actions` heights, so "Next is 33 px under" arrives with
  the numbers that explain it.

## Publish

Triggered once this pass (publisher job `5d42a68983a6`). The content fixes live in the shared `work/`
sources, so a normal rebuild picks up `mathematics-g4` and `hindi-g8`; `shift/fix` carries only the tool
commit. Live check after the publish is in this session's report.
