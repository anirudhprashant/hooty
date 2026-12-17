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

Triggered via `hermes cron run 5d42a68983a6`.
