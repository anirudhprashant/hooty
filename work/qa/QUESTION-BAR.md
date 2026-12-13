# The question bar

Anirudh's words, 28 Nov: "one separate agent evaluating the quality of questions across the entire site...
Good quality questions that teach."

A question passes when a child who gets it wrong learns something from being wrong. That is the whole test.
Everything below is what that means in practice.

## What makes a question teach

1. **It asks for thinking, not a definition.** "Which of these would melt first in the sun, and why do you
   think so?" teaches. "What is melting?" does not. `tools/question-audit.py` flags the second shape as
   `recall-only`.
2. **The wrong options are wrong for a reason a child might actually have.** A distractor that no child would
   pick teaches nothing; a distractor built from a real misconception does. Four plausible options beat one
   obvious right answer and three absurd ones.
3. **The feedback says why, not just what.** The explanation must give the reason the answer is right, in the
   words of the lesson, and it must address the answer the child actually chose where the mistake has a cause.
   "Not quite, try again" is a failure. So is an explanation that restates the fact without connecting it to
   the question: that is why the audit counts `no-reason-given` and `feedback-ignores-the-answer`.
4. **The right answer is not guessable from the shape of the options.** If the correct option is much longer,
   more precise or the only grammatical one, the question tests test-wiseness. Audit fault:
   `answer-is-the-longest-option`.
5. **The answer sits in no predictable slot.** Across a book, correct answers must be spread roughly evenly
   over first, second, third and fourth position. Audit fault: `answer-slot-bias`.
6. **It fits the child.** For Classes 1 to 3, a prompt over about 24 words is too long before it is too hard;
   options of four words beat options of fifteen. Vocabulary must be words the book has already used.
7. **One idea per question.** A question that needs two things held in mind at once, with no support, measures
   working memory rather than the lesson.
8. **It is answerable from the lesson it sits in.** A question whose answer only exists in the child's general
   knowledge is unfair; one whose answer is in the passage is a reading check, which is fine if that is the
   point of the lesson.
9. **Zero tolerance for lame, rote, or nonsensical questions.** Kill on sight: story-furniture trivia ("what colour was the character's bag?"), prompt-echoes or tautologies where the stem answers itself, absurd premises, giveaway phrasing, confusing double negatives for Classes 1–5, and references to textbook figures/activities/pages not shown in the lesson. Every question must spark genuine conceptual understanding (predict what happens, explain why, spot a classmate's flaw, apply to real life), and every maths/science rewrite must be verified by counterexample before saving.

## What the critic does with a question that fails

- Says which of the eight it fails, in one clause.
- Writes the whole replacement question, not a note: prompt, options, answer index, explanation.
- Keeps the same lesson, the same fact and the same difficulty unless the difficulty was the fault.
- Never invents a fact the book does not contain. If the source material cannot support a better question, say
  so and mark it `needs-source` instead of inventing.
- Never lowers the bar to raise a count. A book with 40 honest fixes is a better outcome than 300 cosmetic ones.

## Where fixes go

`work/qa/question-fixes/<book>/<question-id>.json`, one file per question:

```json
{"book": "science-g6", "lesson": "science-ch3-l2", "id": "science-ch3-l2-a4",
 "fails": ["feedback-ignores-the-answer"],
 "before": {"prompt": "...", "options": ["..."], "answer": 1, "explanation": "..."},
 "after": {"prompt": "...", "options": ["..."], "answer": 2, "explanation": "..."},
 "why": "the old feedback restated the fact; the new one names the misconception in option 1"}
```

The integrator applies these to the lesson source via `tools/apply-question-fixes.py --all`, rebuilds, and publishes them, and the critic checks the live pack the next pass to verify the fix actually arrived. A fix that never reaches the site is not a fix.
