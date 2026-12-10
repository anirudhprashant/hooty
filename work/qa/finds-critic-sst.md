# Social Science critic finds

One line each: book, count, where to look. The integrator moves these into the register.
Books owned: class6-sst, social-science-g7, g8, g9, g10. English, Hindi, Maths and Science are other lanes.

## Live check, 2026-12-11

- social-science-g9 — the 2026-12-10 rewrites did ship. `social-science-g9-ch1-l3-a9` (why cloth shops cluster on one street), `social-science-g9-ch1-l4-a2` (historian testing an 1800 flood claim) and `social-science-g9-ch10-l3-a2` (tidal range at one coast) all show the new prompt in the live pack, so apply-then-publish is working for that book.
- Lane fault, still open: `work/qa/QUESTION-BAR.md` is missing from this worktree and from main; the copy I read is `design/work/qa/QUESTION-BAR.md`. The brief points every critic at a file the lane does not carry.

## class6-sst, pass of 2026-12-11 (60 read, 17 rewritten; 958 questions, 560 audit faults = 58 per 100)

- class6-sst — 302 of 631 MCQ cards give no reason: the explanation restates the answer as a fact ("Old Indian names come from all four kinds of sources.", "A government is the group or system that makes rules..."). Worst chapters: ch9 Family and Community 37 cards, ch10 Grassroots Democracy I 26, ch13 The Value of Work 26, ch11 Grassroots Democracy II 25, ch4 Timeline and Sources 24. Look at `explanation` on the a2/a9 card of nearly every lesson in `work/sst6/ch*/ship/` and `work/plain/class6-sst.json`.
- class6-sst — 203 cards put no `why` line on any wrong option, so a child who picks a wrong answer meets the generic retry sheet. Heaviest: ch11 17 cards, ch9 16, ch4 15, ch10 14, ch13 13. The applier takes a `why` dict keyed by the wrong option's text; every replacement this pass carries one.
- class6-sst — 245 of 631 correct options are the strictly longest string, and 12 cross the audit's 1.4x rule. They are the "which is the complete set" cards whose right answer is the long list and whose distractors are two-word "Only X" forms: ch5-l1-a9, ch13-l5-a6, ch3-l3-a7, ch2-l3-a6, ch10-l4-a5. The shape gives the answer away before the child reads it.
- class6-sst — 21 `options-are-permutations`, in two families: two-clause statement pairs flipped word for word (ch3-l4-a9 plateau soil, ch2-l5-d1 island/continent, ch5-l4-x2 Bharat/Bharatam, ch2-l4-x2 hemispheres) and the "deeper" d-cards, which are almost all of this kind. Look at `work/sst6/ch*/deep.json`; a permutation is not a distractor.
- class6-sst — the d-cards carry tautological stems: "Centuries have 100 years; decades have ten years. Which is longer?" (ch4-l3-d3) states the answer in the stem and then offers "a century, because 100 is more than ten". Same shape in ch2-l5-d1. The deep layer is where the book's worst questions live.
- class6-sst — several of the sampled 60 had at least one impossible distractor, which is why they read as unanswerable-by-shape: "To make the pipe become longer" (ch12-l3-a7), "The picture shows their real shapes" (ch2-l4-a8, and the picture is not on the screen), "They have no words for family members" (ch9-l1-a8), "A family rule for children" (ch10-l1-a6). Look at the a2/a7/a9 card of each lesson.
- class6-sst — name-alias confusion is a real fault, not just weak feedback: ch5-l5-a2 asked "Which region did the Persians control?" and offered "Iran", "Sindhu" and "Hindu" beside "The Indus River region". Four names for the same thing cannot be sorted by a child who has just met them, and the feedback was "Well done!".
- class6-sst — story furniture: ch7-l4-a5 asked what Gautama saw at 29 (a list from the passage) rather than why the sight changed his life; ch4-l6-a2 asked what people grew when they settled (one-word recall). Rewritten to ask what the fact explains.
- class6-sst — 8 MCQ cards offer only three options, so guessing pays better: look for `len(options) == 3` in ch1, ch3 and ch4 ship cards.
- class6-sst — 17 rewrites are written and audit clean (0 faults on re-run, every wrong option has its own `why`) but none is live: `work/qa/question-fixes/class6-sst/` still needs the teach lane to apply and the integrator to publish. This is the first fix batch for the book, so check two of them in `https://hooty.org/content/packs/class6-sst/pack.json` next pass.
