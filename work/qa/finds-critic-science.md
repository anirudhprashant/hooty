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

