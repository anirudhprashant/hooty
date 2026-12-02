# Fix lane handoff — 2026-12-02 21:45 IST pass

Branch `shift/fix`, level with main at start (`2ebb2e9b`). Worked from
`work/qa/verify-2026-12-02-2100.md` (live build `55c58950`). Commit: `5745f243`.
Publish requested through `work/qa/PUBLISH_NOW` — `cronjob_manage` is not in this session's toolset.

## #193 — a wrong pick was answered with "This is right because…" (1,448 live cards, 29 books)

**Defect:** the feedback sheet shows the correct option's `why` line as its body under both verdicts
(`public/engine/app.js:1912-1938`). On a second miss the title is "Not quite", so the body read
"This is right because the smallest count means the least liked game." — telling a child the pick they
just got wrong was right.

**Changed:** `tools/fix-right-why.py` (new) rewrites the self-referential frame so the reason stands as
its own sentence and closes with a pointer to the answer:
`This is right because X` → `X. That is why it is the answer.` 1,556 strings in 267 `deep.json` files,
including the `extras.case` question sets that a main-question-only walk misses. The closing sentence
keeps a reason phrase: the question audit's `no-reason-given` check reads explanations for one, and a
first cut that stripped the frame bare added 108 flags in social-science-g9 alone. The 29 affected
books were rebuilt from source (`SPARKLE_SUBJECT=<key> python3 tools/assemble-pack.py`), so a later
rebuild cannot bring the old line back. `--check` exits non-zero if any string returns.

**Numbers:** all 43 `pack.json`: `This is right because` **0**, `This is correct because` **0**,
`The answer is right because` **0**; 1,516 `That is why it is the answer` closes. `question-audit
--book social-science-g9` reads exactly the pre-fix baseline (566 no-reason-given, 15 longest-option,
6 recall-only, 4 not-a-reason, 2 ignores-the-answer), so no check was made quieter or louder by a
shortcut. Activity sets and counts identical to HEAD in all 43 packs (56,706 activities), so only text
moved. The packs carry 1,789 "points a teacher looks for" lines and 0 "marker".

**Before / after / how to see (390×844, local build on 8131):**
- `mathematics-g2-ch11-l4` -d2, second miss. Before: body `This is right because the smallest count
  means the least liked game.` After: title `Not quite`, why `This mistake confuses most liked with
  least liked.`, body `The smallest count means the least liked game. That is why it is the answer.`
  Screenshot `hooty-shots/m4/wrong-38.png`, checked with my own eyes.
- Extras card `english-g2-ch8-l4-x1`, second miss: body `The animals are seen in the clouds. That is
  why it is the answer.` (was `This is correct because the animals are seen in the clouds.`).
- Repro: `VW=390 VH=844 WRONG="Which game is least liked?" TARGET=-d2 SHOTS=/tmp/x node
  tools/play-lesson.mjs 'http://127.0.0.1:8131/?x=1#/lesson/mathematics-g2/mathematics-g2-ch11-l4'`.

Also marked #175 fixed with the same commit: its remaining cards were part of this family, and the tool
now matches the sentence rather than a prompt list.

## #182 — the last 5 "points a marker looks for" cards came from the plain replay layer

`work/plain/class6-science.json` (2) and `work/plain/mathematics-g6.json` (3) override those exam cards
on every build, which is why changing `assemble-pack.py`'s FILLER never reached them. Both now say
"points a teacher looks for", rebuilt, 0 left. (TEAM.md gives `work/plain/**` to teach; this was a text
edit of 5 strings with no structural change, flagged here so teach knows the store moved.)

## #179 — class6-sst ch7 printed "Ātan"

`work/sst6/ch07/deep.json` key point now reads "Ātman is the divine essence present in every being."
Rebuilt; `grep 'Ātan\b'` in the pack = 0.

## Still open, untouched this pass

- **#195** — Hindi g6 pre-check asks the poet's name before the passage. A source reorder in
  `work/hindi-g6/ch01`, not a string edit.
- **#194** — Class 1 position cards ask about "a picture" they do not draw, and every option says
  "because the picture shows it there". Needs two rewritten cards plus a drawn figure.
- **#196** — Class 1 worked card mixes "A child throws…" with "You say IN…"; per-card re-voicing.
- **#174** (mathematics-g5-ch1-l1 is eight one-step sums), **#176** (a6 dropped by the validator),
  **#192** (1,743 "the child" strings in Class 1-5), **#198** (Class 1 hook photo does not show the
  ball), **#177** (card design, not a fold trap).

---

# Fix lane handoff — 2026-12-02 03:45 IST pass

Branch `shift/fix`, merged main at `c68c19d1` (conflicts in `defects.json`/`defects.log` resolved by
taking main's newer audit trail). Worked from `work/qa/verify-2026-12-02-0300.md` (live build
`62279c08`). Commit: `3c6b7409`. Publish requested through `work/qa/PUBLISH_NOW` — `cronjob_manage` is
not in this session's toolset.

## #175 again — the family was wider than the first fix (#175, 35 cards, 14 books)

The last pass fixed the 53 cards whose prompt said "claim". The verifier found 35 more that still
answered `This is right because …` under a `Not quite` title: every card that asks a child to find the
flaw in what someone said, in any wording ("What is the flaw in this claim?", "Why is this claim
mistaken?", "Which correction fixes the claim?", "A child says … What should the child do?").

**Why the last fix did not hold the family:** it matched prompt text, not the card's job. The job is the
same in all 35: the correct option is the rebuttal, so the explanation must name what it rejects.

**Changed:** `work/<book>/chNN/deep.json` → `questions[].why[answer]`, written by the new
`tools/fix-claim-why.py`, which finds each card by its exact published prompt and fails loudly on a
miss. 35/35 rewritten; the 14 books rebuilt from source with `SPARKLE_SUBJECT=` so a rebuild cannot
bring the old line back. Two of the rewrites say "The claim is incomplete because …" and two say "The
claim is checked by …", because those prompts ask about an incomplete claim or a test, not a false one.

**Before / after / how to see**
- `mathematics-g2-ch11-l4-d3`, 390×844, child picks a wrong option: sheet title `Not quite`, body was
  `This is right because beating one game does not beat every game.`, now
  `The claim is wrong because beating one game does not beat every game.`
  Repro: `VW=390 VH=844 WRONG="What is the flaw in this claim?" node tools/play-lesson.mjs
  'http://127.0.0.1:8131/#/lesson/mathematics-g2/mathematics-g2-ch11-l4'`.
- `the-world-around-us-g3-ch3-l5-d2` (a "Which claim is supported?" card, not a rejection): feedback now
  reads `Correct! It could be Mount Everest, because Everest is about 8,848 metres high.`
- Machine: 0 cards in any rebuilt pack still open `This is right because` on a claim-style prompt (was 35).

## #184 — a Class 2 worked example modelled bad grammar (fixed)

`english-g2-ch1-l1-t1` step 1 read "You ride and pedals, so you are moving past the friends", then
steps 3–4 switched to "the child". The prompt is third person, so the whole chain is now third person:
"The child rides and pedals, so the bicycle moves past the friends." Seen at 390 with `TARGET=-t1`;
the four steps printed by the walker match the screen, no "you" left.

## #182 — exam chrome said "the points a marker looks for" (text changed, with a caveat)

`tools/assemble-pack.py` FILLER['exam'] now says "…the points a teacher looks for." Rebuilt
english-g2/science-g8: 0 "points a marker", 63/… "points a teacher".

**Caveat the verifier should know:** all 1,785 cards carrying this line are `explain` with tags
`exam,written`, and `public/engine/activities/explain.js` reveals the good answer and the tick list
without ever printing `activity.explanation`. I could not photograph this line on any screen, so either
it reaches a child by a path I could not find, or it is dead pack chrome. Re-test where you saw it.

## Still open, untouched this pass

- **#183** — 1,131 "the child" lines in Class 1-3. Not a line edit: each sentence has to be re-voiced
  in second person against its own card, and pronouns at the start of explanation sentences have to
  become "you/your". Teach lane, top of the queue in `work/PLAYBOOK.md`.
- **#180/#181** — rewrites are on main, unpublished; publishing this branch carries them.
- **#176** (`mathematics-g6-ch5-l4-a6` dropped by the validator), **#179** (Ātan line), **#174** (eight
  one-step sums need numeric facts first), **#177** (tall fill-blank/worked cards), **#141** (design).
  All reproduce as filed; none is a one-line fix.

## Tooling note

`tools/play-lesson.mjs` gained `SHEET="<prompt fragment>"` this pass (prints and photographs the sheet
of a non-choice card). It did not fire on the exam card — which is the evidence for the #182 caveat.
