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
