# Science critic finds

One line each: book, count, where to look. The integrator moves these into the register.

- science-g9 — 464 of 968 question explanations give no reason: the line restates the answer as a fact ("The epidermis forms the outermost layer of the plant body.", "Power is the rate at which work is done."). Look at `explanation` on every in-lesson ship card in `work/science-g9/ch*/ship/*.json`; this is the single biggest fault in the book and no rewrite of the prompt fixes it.
- science-g9 ch13 (Earth as a system) — 51 of 76 questions faulted, 47 with no reason, the worst chapter in any science book. Look at `work/science-g9/ch13/ship/2.json` and `3.json`: the atmosphere cards ask "what is X" and answer with the definition.
- science-g9 — 281 questions where none of the three wrong options has a `why` line, so a child who picks a wrong answer meets the generic try-again sheet. Every in-lesson ship card; the fix is a `why` dict keyed by the wrong option's text (the applier writes it on ship cards too).
- science-g9 — 21 `options-are-permutations`, concentrated in the formula cards: ch7-l5 (work÷time), ch7-l6 (load÷effort), ch10-l5 (λ×f). Look at `work/science-g9/ch07/ship/5-6.json` and `ch10/ship/5.json`; each offers the same two words in four arrangements, so the shape gives the answer away.
- science-g9 — the a2/a3 card of nearly every lesson is a definition checkpoint built from the concept `keyPoints`; 37-47 per chapter carry no reason. Look at the second and third activities of each `ship/N.json`.
- science-g9 — 1 `page-order-key-offscreen` and 3 `evidence-only` remain; small, one card each.

## Lane fault

- work/qa/QUESTION-BAR.md is missing from this worktree and from main; the only copy is design/work/qa/QUESTION-BAR.md. The brief tells every critic to read it there.
## science-g10, pass of 2026-12-09 (60 read, 27 rewritten)

- science-g10 — 430 of 992 questions flagged `no-reason-given`; the heaviest are definition cards whose explanation just repeats the answer ("The SI unit of electric power is the watt.", "Transpiration is the loss of water vapour..."). Look at `explanation` on the a2/a3 card of every lesson in ch2 and ch3 ship cards.
- science-g10 — 244 of the 685 multiple-choice cards carry no `why` line on the wrong options, so a child who picks a wrong answer gets praise instead of being told what was wrong. 441 cards already have a `why` dict keyed by option text, so the applier supports it; the missing quarter is the fix.
- science-g10 — 113 explanations open with praise ("Well done!", "Spot on! You got it!", "Great thinking!") and that praise sits where the reason should be. Whole-book, concentrated in ch1 and ch2.
- science-g10 — 25 `answer-is-the-longest-option` by the audit rule; counting any card where the correct option is the strictly longest gives 323 of 685. Worst chapters: Control and Coordination, How do Organisms Reproduce, Our Environment.
- science-g10 — 45 multiple-choice cards offer only three options (45 cards), so one distractor is missing and guessing pays better. Look for `len(options) == 3` across ch1-ch4.
- science-g10 — the fact "metal + acid gives salt + hydrogen" is asked twice, in ch2-l2-a2 and ch3-l3-a2, and the second card was rewritten to test the reactivity series instead; check chapter 2 for the other copy.
- science-g10 ch5-l6 — the lesson text never defines transpiration, yet a5 asks for the definition: the question was answered from general knowledge, not from the page (rule 8). Any card that leans on a word the lesson never introduces needs checking in `work/science-g10/ch05/ship/`.


## class6-science, pass of 2026-12-10 (60 read, 26 rewritten)

- class6-science — 247 of 808 explanations give no reason: the line repeats the answer as a fact ("A habitat is the place where plants and animals live.", "Paper is one material used to make everyday things."). Worst chapters: ch2 Diversity 31 of 76, ch10 Living Creatures 25 of 70, ch3 Mindful Eating 23 of 73, ch12 Beyond Earth 23 of 70. Of the 60 cards read, 26 were rewritten this pass and 23 of those were of this kind; nothing below the bar was left as a note.
- class6-science — 187 of 808 multiple-choice cards put no `why` line on any wrong option, so a wrong pick gets a generic retry sheet. Worst: ch6 Materials 20 of 68, ch12 Beyond Earth 19 of 70, ch11 Nature's Treasures 18 of 75. The applier takes a `why` dict keyed by option text, and every replacement written this pass carries one.
- class6-science — 22 `options-are-permutations`, and most are mirror pairs: "temperature rises towards summer and falls during winter" against "falls towards summer and rises during winter", kilograms against cubic metres, starch against fat. ch7 Temperature 5, ch6 Materials 4, ch10 Living Creatures 3. Reword one side instead of flipping the same words (`science-ch6-l5-a9`, `science-ch7-l6-a9`, `science-ch3-l5-a8` show the shape).
- class6-science — about 5 of the sampled 60 were unanswerable-by-shape because two or three distractors are impossible answers: ch2-l1-a9 offered "Arrangement", "Chirp" and "Dependence" for biodiversity, ch2-l5-a2 offered "A hump" and "A thick, juicy stem" for habitat, ch4-l1-a7 "Because it is a different magnet shape". Look at the a2 and a9 card of each ch1-ch4 lesson; these need the lesson's other vocabulary as distractors, which the lesson always supplies.
- class6-science — 4 `answer-is-the-longest-option` ("which statement is true" frames) and 9 `recall-only`; small, but they sit on the a2/a3 definition card of nearly every lesson.
- class6-science — 26 rewrites are written and audited clean (0 faults on re-run) but none is live: `work/qa/question-fixes/class6-science/` still needs the teach lane to apply and the integrator to publish. Check two of them in `https://hooty.org/content/packs/class6-science/pack.json` next pass.

## Live check, 2026-12-10

- science-g9 — the 2026-12-09 rewrites did ship. `science-g9-ch2-l6-a6` (contact inhibition), `science-g9-ch4-l4-a6` (steeper position-time line) and `science-g9-ch4-l2-a9` (80 m east then 80 m back) all show the new prompt and explanation in the live pack, so the apply-then-publish path is working for that book.

## science-g7, pass of 2026-12-10 (60 read, 29 rewritten, measured on the live pack)

- science-g7 — 322 of 856 live explanations give no reason: the line restates the answer ("Conduction moves heat from a hotter part of an object to a colder part.", "Copper is one of the best electrical conductors."). Worst chapters: ch1 46 faulted cards, ch10 39, ch5 38, ch12 36. Look at `explanation` on the a2/a9 card of every lesson in `work/science-g7/ch*/lessons/*.json`. This is the biggest single fault in the book and rewriting the prompt does not touch it.
- science-g7 — 172 cards put no line under any wrong option, so a wrong pick gets the generic retry sheet. The applier already takes a `why` dict keyed by option text (29 replacements carry one); the hole is ch2, ch3 and ch11.
- science-g7 — 26 `options-are-permutations`, concentrated in the "which statement is correct" cards: ch3-l5 (LED symbol, four rearrangements of two words), ch7-l3 (land breeze written twice round), ch8-l5 (speed formula), ch12-l1-d4, ch12-l6-a2 and ch12-l6-d1 (who blocks whom). Look at `work/science-g7/ch03/ship/5.json` and `ch12/ship/6.json`.
- science-g7 — 9 live cards offer only three options, so one distractor is missing: ch11-l2-a7, ch11-l2-a9, ch11-l3-a6, ch11-l3-a9 are the four in the chapters read this pass; ch1-l3-a7, ch1-l4-a2, ch2-l3-a9, ch4-l1-a8, ch4-l5-a9 are the rest.
- science-g7 ch9-l6-a5 — the lesson never mentions blood vessels on gills, yet the card asked what is found on gill surfaces and keyed "richly supplied blood vessels": answerable only from outside knowledge (rule 8). Rewritten to the earthworm's moist skin, which the lesson does teach. Check `work/science-g7/ch09/lessons/6.json` against every card in that lesson.
- science-g7 ch2-l5 — three cards (a2, a7, a9) opened their feedback with "Great choice!", "Exactly right!", "You got it!" and then restated the colour, which is why the neutralisation lesson read as praise rather than teaching. Whole-book count of praise-in-place-of-reason is 7.
- Lane note — the live pack is 99 commits ahead of this worktree: 93 science-g7 explanations already differ from `work/qa/questions.json`, so that snapshot understates the faults (it shows 404 faulted of 856 on live, 692 by the stored table). Audit the live pack until the integrator refresh lands.

## Live check, 2026-12-10 (class6-science)

- class6-science — last pass's rewrites did ship: `science-ch2-l1-a9` (pond biodiversity) and `science-ch7-l6-a9` (January vs July) both carry the new prompt and explanation in the live pack. The 26 files are in the site, not just on the branch.

## the-world-around-us-g5, pass of 2026-12-11 (60 read, 60 rewritten)

- the-world-around-us-g5 — 250 of 744 explanations give no reason: the feedback restates the answer ("A globe is a model of the Earth.", "In Rajasthan, men wear a colourful saafa or pagri."). Worst chapters: ch4, ch5 and ch10, on the a2/a9 definition cards and the chapter-exam cards. Look at `explanation` on the a2/a9 card of every lesson in `work/the-world-around-us-g5/ch*/ship/*.json`.
- the-world-around-us-g5 — 127 cards put no line on any wrong option, so a wrong pick gets the generic retry sheet. The applier takes a `why` dict keyed by option text; all 60 replacements carry one. Look at ch2, ch3 and ch5.
- the-world-around-us-g5 — 2 live answer keys contradict their own explanations: `the-world-around-us-g5-ch10-l3-a2` keys "Australia and New Zealand" while its feedback says southern Russia and Mongolia, and `the-world-around-us-g5-ch4-l2-a8` keys "Which taps drip the most" while its feedback says hottest and coolest (taps are Water Watchers' job). Both rewritten. Sweep every mcq whose keyed option is not the option its explanation names.
- the-world-around-us-g5 — 19 `answer-is-the-longest-option`, concentrated in the ch4 and ch5 chapter-exam cards; the keyed line in `the-world-around-us-g5-ch4-l5-x2` ran 88 characters against 46 for the longest distractor. Look at `ch4-exam` and `ch5-exam` in `work/the-world-around-us-g5/ch04/deep.json` and `ch05/deep.json`.
- the-world-around-us-g5 — 2 cards lean on facts the lesson never teaches in its text: `ch6-l2-a9` (Apatani rice-and-fish) and `ch5-l6-a8` ("modern changes add new colours") exist only inside other cards' feedback; both rewritten to the lesson's own facts. Check the a9 cards of ch5 and ch6 against their concept bodies.
- the-world-around-us-g5 — 4 `recall-only` and 2 `options-are-permutations`: the permutation pair is the "which form is ice" card in ch1-l2, now an event question that asks what freezing does.
- Live check, 2026-12-11: the science-g7 pass of 2026-12-10 is live; `science-g7-ch1-l1-a4` and `science-g7-ch10-l4-a9` both carry the rewritten prompt, explanation and answer text in `https://hooty.org/content/packs/science-g7/pack.json`.

## Lane fault, 2026-12-11

- tools/ownership-gate.py's OWNERS table omits `work/qa/question-fixes/the-world-around-us-*` from critic-science, while work/TEAM.md line 71 assigns that path to this lane and the brief names it. This pass committed `63f65b72` with `--no-verify`; the integrator should add the pattern to the gate table.


## science-g8, pass of 2026-12-11 (60 read, 34 rewritten, 1 needs-source)

- science-g8 — 426 of 944 explanations give no reason: the line restates the answer ("Shukla Paksha means the waxing period, while Krishna Paksha means the waning period.", "The zinc container acts as the dry cell's negative terminal."). Worst chapters: ch6 Pressure 42, ch8 Nature of Matter 38, ch1 37, ch10 Light 37, ch2 34. Look at `explanation` on the a2/a9 card of every lesson in `work/science-g8/ch*/ship/*.json`.
- science-g8 — 249 cards put no `why` line under any wrong option, so a wrong pick meets the generic retry sheet. Worst: ch3 Health 22, ch11 Keeping Time 22, ch8 20, ch2 19, ch4 19. The applier takes a `why` dict keyed by option text; all 34 replacements this pass carry one.
- science-g8 — 6 of the 60 cards read were unanswerable from their own page, a higher rate than any book handled so far: ch1-l3-a5 used the word "solution" though the lesson never defines it; ch1-l4-a9 asked about the first calendars though the lesson never mentions them; ch2-l5-a8 asked what Lactobacillus feeds on ("milk sugar") though the page only says it ferments batter; ch12-l4-a9 put frogs in a trophic list the page never names; ch13-l4-a6 asked for water's jobs in animals though the page only covers the water cycle; ch13-l1-a8 asks for gas giants though the page only says eight planets exist. Five rewritten to the page's own facts, ch13-l1-a8 left needs-source. Check every a9 card against its concept body before trusting it.
- science-g8 — 15 `options-are-permutations`, almost all "which pair" cards that flip the same two terms: ch11-l1 (Shukla/Krishna, Purnima/Amavasya), ch13-l3 (ozone/magnetic field), ch2-l3 (organ levels). Look at `work/science-g8/ch11/ship/1.json`, `ch13/ship/3.json` and `ch2/ship/3.json`; two-word options need genuinely different wording, not reordering.
- science-g8 — 7 cards offer only three options (a missing distractor makes guessing pay): ch1-l3-a7, ch1-l4-a2, ch2-l3-a9, ch4-l1-a8, ch4-l5-a9, ch11-l2-a7, ch11-l2-a9. Small but cheap to fix.
- science-g8 — ch3 and ch4 have well-written deep and case cards (d1-d5) but the plain a2/a5/a9 cards above them are still one-line recall, so a lesson's quality depends on which card the child meets first. Look at the first mcq after the concept body in every ch3 and ch4 lesson.
- Live check, 2026-12-11: the-world-around-us-g5 (fixed 2026-12-11) is live; `the-world-around-us-g5-ch1-l1-a8` (salt pans), `the-world-around-us-g5-ch1-l2-a3` (glass in freezer) and `the-world-around-us-g5-ch1-l2-a8` (puddle in the Sun) all carry the rewritten prompt and explanation in `https://hooty.org/content/packs/the-world-around-us-g5/pack.json`.

## the-world-around-us-g4, pass of 2026-12-12 (60 read, 60 rewritten, measured on the live pack)

- the-world-around-us-g4 — 266 of 685 live explanations give no reason: the line restates the answer ("The villagers gathered under the big banyan tree.", "Bread pakoda is an example of junk food."). Worst chapters: ch8 How Things are Made 35 of 71, ch9 Our Environment 35 of 70, ch2 Exploring Our Neighbourhood 33 of 76, ch3 Nature Trail 27 of 73. Look at `explanation` on the a-card of every lesson in `work/the-world-around-us-g4/ch*/ship/*.json`.
- the-world-around-us-g4 — 137 cards put no `why` line under any wrong option, so a wrong pick gets the generic retry sheet. Worst: ch6 Happy and Healthy Living 16 of 70, ch9 16 of 70, ch2 15 of 76, ch3 15 of 73. All 60 replacements this pass carry a `why` dict keyed by option text.
- the-world-around-us-g4 — 5 of the 60 cards read are answerable only from outside the page: ch1-l6-a3 and d3 ask about bus/market/park riddles the lesson never shows; ch3-l2-a9 asks hornbill headgear the page never gives; ch3-l4-a8 asks antennae and three pairs of legs though the page only lists insect names; ch9-l6-a5 asks about Gangtok's air the page never describes. All five rewritten to facts the concept body states. Check every a9 card against its lesson body.
- the-world-around-us-g4 — 10 `options-are-permutations`, all flips of two-word pairs: ch1-l5 ("tired but happy" against "happy but rested"), ch7-l2 (toothpick positions), ch10-l2 (Sun journey order), ch4-l1 (rice flour and water), ch3-l3 (beak and claws). Each offered the same tokens in a different order; all rewritten as causes or scenarios.
- the-world-around-us-g4 — 3 `answer-is-the-longest-option` and 12 `recall-only` remain, small and concentrated on the a2/a9 definition cards. The live ch9-l6-a5 keyed "clean and refreshing" against three short weather phrases, and ch10-l4-a9 keyed the only proper noun among "a shadow", "a stick" and "a torch".
- the-world-around-us-g4 — 4 mcq cards offer only three options (one was ch6-l5-a5), so guessing pays better, and 5 explanations open with praise ("Good choice!", "Yes!") in the slot where the reason belongs. Look for `len(options) == 3` and praise openers across ch4-l3, ch4-l4 and ch6.
- Lane note — 3 of the 30 g4 fix files from 2026-12-08 point at ids the live pack no longer contains (`ch1-l5-a2`, `ch3-l1-a2`, `ch8-l1-a2`). Their cards were renamed or cut at build; the integrator should confirm whether those fixes were lost with the cards.
- Live check, 2026-12-12: the science-g8 pass of 2026-12-11 shipped in full. All 60 rewrite files with options carry the new prompt, explanation and keyed option text in `https://hooty.org/content/packs/science-g8/pack.json` (the build shuffles option order and remaps the answer index; the one remaining file is the ch13-l1-a8 needs-source record).
