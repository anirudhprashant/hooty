# Fix lane handoff — 2026-12-17 20:00 IST pass

Branch `shift/fix`, merged main at start (`d54494cd`). Worked the two new verify defects from the
19:00 report: **#515** (worst) then **#516**. Both fixed at source, packs rebuilt, seen on screen at
390x844.

## #515 — science-ch6-l4 checkpoint now answers all three kinds of material

**Before.** `class6-science` / `science-ch6-l4` step 3 (`explain`, `science-ch6-l4-chk`): hook
"What can you discover by looking through different materials?" revealed only *"You can see things
clearly through this transparent material. The view remains clear as your eyes look beyond it."*;
the tick list was transparent + opaque, no translucent. The reading passage opened on the glass
paragraph, so `checkpoint_text.choose()` anchored the reveal there.

**Changed.** `work/science/ch06/reading.json` lesson 4 passage (shared source):
- new opening summary paragraph: "Looking through materials, you see clearly if transparent, not
  at all if opaque, dimly if translucent." — the sentence now anchored by the hook (shares
  `looking`, `through`, `materials`);
- the rest of the tour kept every fact but trimmed to short statements (glass/air/water/cellophane
  transparent; wood/cardboard/metals opaque; butter paper/frosted glass translucent; liquids layer;
  oxygen dissolves in water), and the translucent sentence reads "Through translucent material you
  see dimly."

**After (rebuilt `class6-science` pack).** `science-ch6-l4-chk`:
- answer: "Looking through materials, you see clearly if transparent, not at all if opaque, dimly
  if translucent."
- points: "Through translucent material you see dimly." / "You see clearly through transparent
  glass."
- measured on the reveal at 390x844: reveal scrollHeight 265 = clientHeight 265, `is-cut` false,
  Next bottom 721 vs 844, document 844; no clipped or faded tick; lesson plays 23 steps, 9/9,
  celebrated. The first draft (121-char answer + longer ticks) overflowed the reveal by 39 px and
  faded the second tick, so the sentences were shortened until it fit whole.

## #516 — hindi-g4-ch1-l1-d4 distractor now grammatical, why matches the option

**Before.** Option 1 "चिड़िया के पंखों की दोनों कोमल तरु" (ungrammatical, तरु = tree) and its why
"गलत, क्योंकि पंखों की लंबाई संसार का अर्थ नहीं होती।" (explains "length of wings", a word the
option never uses).

**Changed.** `work/hindi-g4/ch01/deep.json` lesson 1 question 4 (shared source):
- option 1 → "चिड़िया के पंखों का कोमल फैलाव" (the soft spread of the bird's wings);
- its why → "गलत, क्योंकि पंखों का फैलाव संसार नहीं, उड़ान की एक बात है।"

**After (rebuilt `hindi-g4` pack).** `hindi-g4-ch1-l1-d4` options (seeded shuffle): "चिड़िया के
घोंसले के मज़बूत तिनके", "चिड़िया के पंखों का कोमल फैलाव", "चिड़िया के आसपास की पूरी दुनिया"
(correct), "चिड़िया की उड़ान के हरे-भरे रंग"; why keyed by option text, no "पंखों की लंबाई" or
"कोमल तरु" anywhere in the pack. Played at 390x844 with WRONG: picked "पंखों का कोमल फैलाव" and
the sheet reads "अभी नहीं — गलत, क्योंकि पंखों का फैलाव संसार नहीं, उड़ान की एक बात है।"; lesson
completes 29 steps, 10/10, celebrated.

## Proved

- `node tools/validate-pack.mjs` on both rebuilt packs: **All good**.
- `python3 tools/checkpoint-match.py --check`: 3,103 / no-answer 0 / echo 0 / echo-prompt 9 /
  reveal-ahead 12 / restatement 1 — unchanged.
- `node tools/lesson-audit.mjs`: **1,092** flagged — unchanged.
- `play-lesson.mjs` at 390x844 on local server (port 8148): `class6-science/ch6-l4` 23 steps,
  9/9, celebrated, TARGET `science-ch6-l4-chk` read on screen; `hindi-g4/ch1-l1` 29 steps, 10/10,
  celebrated, TARGET `hindi-g4-ch1-l1-d4` read on screen (WRONG feedback read).
- Pack diffs are only these two lessons (+ `index.json` v-hashes, assembler's normal output).
- `work/qa/defects.json` #515 and #516 fixed with this evidence.

## Left

- No new verify defects from the 19:00 report; both fixed.
- Queue next for fix: teach **#16 → #22** as the brief says (teach's queue); design weekly wall
  **20 Dec**; critics rotate; critic-maths skip `computed` cards (#513).
- Disk 92% (16 G free).

## Publish

Triggered via `hermes cron run 5d42a68983a6`.
