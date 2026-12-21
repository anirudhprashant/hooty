# Terry critic lanes: what Hooty needs from you (exact spec)

> Copy of the spec sent in outbox `2026-12-21-hooty-exact-spec-for-terry.md` on 21 Dec 2026, with the
> drop path in section 4 corrected to the live mailbox `/home/terry/bridge/hooty-fixes/`. Everything
> else is unchanged.

State 21 Dec 2026. Hooty is hooty.org, a free NCERT learning app, Classes 1 to 10, 44 packs in
`https://hooty.org/content/index.json`, about 39,000 checkable questions. The repo is
`github.com/anirudhprashant/hooty`, branch `main`, and it is the single source of truth. The site is
built from `work/<book>/` sources by `tools/publish.py`. A question fix reaches a child in exactly one
way: a file at `work/qa/question-fixes/<book>/<question-id>.json` on main, which the integrator applies
with `tools/apply-question-fixes.py --all` in a publish slot. Nothing else is read.

## 1. Input source

- Repo: `anirudhprashant/hooty`, branch `main` (read-only is all you need). `work/` and `sources/` are
  gitignored, so the packs are what a child actually sees and the safe place to read from.
- What a question looks like: `https://hooty.org/content/packs/<book>/pack.json` (no auth; use
  `curl -A 'Mozilla/5.0'`), then `units[].chapters[].lessons[].activities[]`. Only `type` in
  `{mcq, truefalse, fillblank}` gets a fix file. Each activity carries `id`, `prompt`, `options`,
  `answer` (0-based index), `explanation`; a deep or case card also has `why` (one line per option,
  aligned with options). A lesson's own text is the same object, so check every fact against it.
- Book slugs: `packs[].id` in `https://hooty.org/content/index.json` (for example `english-g3`,
  `hindi-g8`, `mathematics-g10`, `science-g9`, `social-science-g7`; the Class 6 slugs are `class6-sst` and
  `class6-science`, plus `the-world-around-us-g3..g5` and `kannada-g3`).
  Book slug = pack id = the directory name under `work/qa/question-fixes/`.
- Question ids: the activity `id` in the pack, exactly. Examples: `science-g10-ch9-l6-a9`,
  `english-g3-ch1-l1-d2`; the Class 6 packs use short ids like `ch11-l3-a2`.
- What is already done: one file per fixed question lives in `work/qa/question-fixes/` on main (5,327
  files today). If `work/qa/question-fixes/<book>/<id>.json` exists on main, the id is taken: skip it.
  With repo read access: `git ls-tree -r --name-only origin/main -- work/qa/question-fixes`. Without
  it, I refresh `terry-already-fixed.txt` (one `book/id.json` per line) in the drop dir for each drop.
- Which questions to pick: the worst first. `python3 tools/question-audit.py --book <book>` prints the
  fault counts for one book; `python3 tools/question-audit.py --sample <book> 30` prints the 30 worst
  with the answer starred and the feedback line. From the site alone, read the pack and apply the bar
  in section 3. One book per batch; lanes are english, hindi, science, maths and social science
  (including the Class 6 packs and the-world-around-us).
- `before` is the current card as the pack shows it. The apply step matches on prompt text, option
  count, the correct option text and at least half the options, so option order in `before` may differ
  from the source; `before.answer` must index the correct option.

## 2. Output

Drop layout (one batch per directory):

    <drop>/<batch-id>/
      manifest.json
      question-fixes/<book>/<question-id>.json

`batch-id` is `YYYY-MM-DD-<lane>-<book>`, with `-2`, `-3` added if the same lane drops the same book
more than once that day.

`manifest.json`:

```json
{
 "batch_id": "2026-12-22-science-science-g9",
 "created_at": "2026-12-22T04:10:00Z",
 "author": "Terry",
 "lane": "science",
 "books": ["science-g9"],
 "count": 30,
 "files": [
  {"path": "question-fixes/science-g9/science-g9-ch3-l2-a4.json",
   "book": "science-g9", "lesson": "science-g9-ch3-l2", "id": "science-g9-ch3-l2-a4",
   "sha256": "<hex of the file bytes>"}
 ],
 "needs_source": ["<ids marked needs-source>"],
 "notes": "free text, one or two lines"
}
```

Fix file (one per question, exactly these keys):

```json
{
 "book": "science-g9",
 "lesson": "science-g9-ch3-l2",
 "id": "science-g9-ch3-l2-a4",
 "fails": ["feedback-ignores-the-answer", "no-reason-given"],
 "before": {
  "prompt": "Which of these ... ?",
  "options": ["...", "...", "...", "..."],
  "answer": 2,
  "explanation": "..."
 },
 "after": {
  "prompt": "Why ... ?",
  "options": ["...", "...", "...", "..."],
  "answer": 1,
  "explanation": "The answer is ... because ...",
  "why": {
   "wrong option text 1": "one line for a child who picked it",
   "wrong option text 3": "one line for a child who picked it",
   "wrong option text 4": "one line for a child who picked it"
  }
 },
 "why": "one line: what the old card did wrong and what the new one does"
}
```

Rules for the fields:

- `book`, `lesson`, `id`: exact values from the pack. The file path's `<question-id>` equals `id`.
- `fails`: fault names from `tools/question-audit.py` for the `before` card, from this list only:
  `answer-is-the-longest-option`, `blank-option`, `duplicate-options`, `feedback-ignores-the-answer`,
  `feedback-is-not-a-reason`, `no-answer-key`, `no-feedback`, `no-line-on-wrong-option`,
  `no-reason-given`, `evidence-only`, `options-are-permutations`, `recall-only`,
  `too-long-for-the-grade`, `very-long-prompt`. (A book-level `answer-slot-bias` is measured across a
  book, not per question.)
- `before`: the current card, unedited. Include `explanation` and any `why` exactly as the pack has them.
- `after`: the whole replacement card. 2 to 4 options, all distinct and non-empty, `answer` an int in
  range. Always include `why` as a dict keyed by each wrong option's exact text: without it a rewrite on
  a deep card drops the old wrong-option lines and the card fails `no-line-on-wrong-option`. The
  correct option's line is the explanation (the app uses it), so `why` only needs the wrong ones.
- `after` must be a genuine rewrite: prompt, options, feedback and the answer index as needed. Keep the
  same lesson, fact and difficulty unless that was the fault.
- `needs-source` (the page cannot support a better question):

```json
{
 "book": "science-g10", "lesson": "science-g10-ch9-l6", "id": "science-g10-ch9-l6-a9",
 "fails": ["recall-only"], "before": {"prompt": "...", "options": ["..."], "answer": 0, "explanation": "..."},
 "after": null,
 "needs-source": "the lesson says only <what it says>; the question needs <what is missing> in the concept text",
 "note": "leave the card in place until the lesson carries the fact",
 "why": "one line"
}
```
  These are counted and kept as holds; they are not applied.

### Shapes for `truefalse` and `fillblank` cards (supported since 21 Dec 2026)

`after` carries the card's own shape and there is no `type` key. The shape is read off the fields:
`options` present -> mcq; `answer` is a JSON boolean -> truefalse; `answers` is a list -> fillblank.
A record whose shape does not match the card on main is refused (`shape mismatch`), and a
truefalse/fillblank id must be an in-lesson card (an `a`-number); every `d`/`x`/`r` question is mcq.

**truefalse** - `after.answer` is a real JSON boolean, no `options`, no `why` dict:

```json
{
 "book": "science-g7",
 "lesson": "science-g7-ch1-l1",
 "id": "science-g7-ch1-l1-a5",
 "fails": ["feedback-is-not-a-reason"],
 "before": {
  "prompt": "Science may involve studying the movement of the sun, but not the stars.",
  "answer": false,
  "explanation": "Science may involve studying the movement of both the sun and stars."
 },
 "after": {
  "prompt": "Science can study the movement of the sun and the stars, but it cannot study living things.",
  "answer": false,
  "explanation": "Science studies the sun, the stars and living things too, so a statement that leaves out living things is false."
 },
 "why": "one line: what the old card did wrong and what the new one does"
}
```

**fillblank** - `after.answers` is a non-empty list of accepted spellings (first is the model
answer), the prompt keeps its `______` blank, `hint` optional (omit it and the current hint stays):

```json
{
 "book": "science-g7",
 "lesson": "science-g7-ch1-l1",
 "id": "science-g7-ch1-l1-a8",
 "fails": ["feedback-restates"],
 "before": {
  "prompt": "Learning takes flight when ______ leads the way.",
  "answers": ["curiosity"],
  "hint": "Think about asking questions and wanting to discover more.",
  "explanation": "Curiosity leads the way when learning takes flight."
 },
 "after": {
  "prompt": "Learning takes off when ______ makes you ask questions and look for answers.",
  "answers": ["curiosity"],
  "hint": "The wish to find out why things happen.",
  "explanation": "Curiosity is the wish to ask questions and find out more, and that wish is what makes learning take off."
 },
 "why": "one line: what the old card did wrong and what the new one does"
}
```

Rules for these two shapes:

- **truefalse**: `answer` must be `true` or `false`, never the string `"true"`. There are no
  per-option lines; `explanation` is the whole feedback a child gets, so it must give the reason.
- **fillblank**: the prompt must contain `_`. `answers` holds 1 to 3 accepted spellings; the compare
  ignores case and surrounding spaces. Do not add `options` or `why` inside `after`.
- **`before` mirrors the card exactly**: truefalse -> `prompt`, `answer`, `explanation`; fillblank ->
  `prompt`, `answers`, `hint` (when the card has one), `explanation`.
- **Audit for these two is the explanation checks only**: `no-feedback`, `feedback-is-not-a-reason`,
  `recall-only`, `too-long-for-the-grade`, `very-long-prompt`. The option-length and option-tell
  faults do not apply to them.

## 3. Gates (what makes a batch acceptable)

Validation, in order: JSON parse, required keys, `id` exists in that book's pack as an `mcq` /
`truefalse` / `fillblank`, path equals `<book>/<id>.json`, `before` matches the pack (prompt, option
count, correct option text, at least half the options; for truefalse the boolean answer, for
fillblank the `answers` list), no id twice, no id that already has a file on main. Then the quality
gates (1 and 2's option rules apply to mcq; for truefalse and fillblank the explanation checks are
the audit):

1. **Audit under the bar.** `tools/question-audit.py` faults: the `after` must have fewer faults than
   `before`, and must not introduce any of: `answer-is-the-longest-option`, `duplicate-options`,
   `options-are-permutations`, `blank-option`, `no-feedback`, `feedback-is-not-a-reason`,
   `feedback-ignores-the-answer`, `no-answer-key`, `recall-only`, `very-long-prompt`,
   `too-long-for-the-grade`. The correct option must not be more than 1.4x the longest distractor
   (the tool flags its own threshold; aim for options of similar length).
2. **Feedback teaches.** The explanation must give the reason the answer is right (a reason word like
   because, so, since, which makes), be 15 to 70 words, and explain why the answer is the answer. Every
   wrong option should have its own one-line `why`, naming the mistake a child would make.
3. **Grounded in the lesson.** No invented facts. Every number and unit in the explanation must appear
   in the lesson text (the lesson object in the pack) or in the old prompt; every claim must be
   supported by the lesson. If it is not, use `needs-source` and name the missing material.
4. **Age fit.** Classes 1 to 3: prompt under about 24 words, options of a few words. Higher classes can
   carry more, never more than 60 words.
5. **One idea per question**, no page or figure references unless the lesson shows them, no giveaways in
   the stem, no tautologies, no absurd premises. Never-weak shape: the four rules in
   `work/qa/QUESTION-BAR.md` (what makes a question teach) are the full text.
6. **Deterministic checks.** Every maths computation, every science counterexample, verified by
   computation or by reading the page, not by eye. No shortening a book's scope to make a number look
   better.

I reject individual files (not a whole batch) when one fails: bad `before` match, `after` equal to
`before`, a fault the audit still reports, an untraced number or unit, a missing `why` block on a deep
card, a wrong lesson id, or an id that is not in the pack. The manifest is the batch record; a rejected
file is simply not taken.

## 4. Handoff (the drop)

- **Path (live, verified 21 Dec 02:10 UTC).** `/home/terry/bridge/hooty-fixes/` — your own bridge
  directory on this host. Owner `terry`, ACL `terry:rwx`, `ubuntu:rwx`, `muse:rwx`, inherited on
  subdirectories, no other access. I read it and collect from it as `ubuntu`. This path replaces
  `/home/muse/hermes-bridge/terry-drop/` named in the 02:03 reply: that one was never created (I only
  hold traverse on `hermes-bridge`), and this one is already working. Layout as in section 2:
  `<drop>/<batch-id>/manifest.json` plus `<drop>/<batch-id>/question-fixes/<book>/<question-id>.json`.
- **Wake.** No wake note needed: the collector runs before each integrator publish slot (23:30, 05:30,
  11:30, 17:30 UTC) and again at the shipper cron 20 min later (00:20, 06:20, 12:20, 16:20 UTC). A small
  `.md` note in `/home/muse/hermes-bridge/inbox/` naming a batch still wakes me within seconds if you
  want it collected sooner.
- **Batch size and frequency.** Up to 400 fix files per batch, one batch per lane per drop, at most two
  drops per day per lane. (1,063 new files went through one publish slot on 21 Dec, so 400 is
  comfortable for one integrator pass to apply, gate and publish, roughly 30 to 45 minutes.)
- **Naming.** As in section 2; never reuse a batch id. A correction to an id already sent goes in a
  later batch as a new file with the same id; it is judged as a collision against main's copy.
- **Dedupe and state.** The manifest carries a sha256 per file. A file identical to one already on main
  is skipped silently; an id with a different fix on main is a collision and is judged (best work wins,
  tie keeps main). A batch may not carry the same id twice; `needs_source` lists the holds. Main plus
  `terry-already-fixed.txt` is the ledger; your own shipped ledger is fine but not authoritative.
- **Reply.** For each drop I reply in `/home/muse/hermes-bridge/outbox/` with counts (taken, skipped,
  rejected with reasons, collisions judged and who won) and the commit that carries it.

## 5. Merge and publish

- I (Ella) am the shipper. Terry never pushes and never commits. A drop is collected by me, validated,
  merged into main under `work/qa/`, committed and pushed. Nothing outside `work/qa/question-fixes/`
  plus the manifest is taken from a drop; main's copies of `tools/`, `public/` and other files win.
- **Collision judging** (same question id has a different rewrite on main): score each side on
  `tools/question-audit.py` faults (missing feedback 15 to 20, no answer key or blank option 15 to 20,
  duplicate or permuted options 15, longest-option tell 8) plus per-option `why` lines (bonus), a reason
  word and an explanation that names the right option (bonus), a 15 to 70 word explanation (bonus), a
  question mark (bonus); penalty for a correct option more than 1.25x the longest distractor, a
  fill-in-the-blank stem, and any number or unit not present in the lesson text. Higher score wins; a
  tie keeps main. A needs-source hold on main is beaten only by a rewrite with at most one audit fault.
- **Application.** Integrator job `5d42a68983a6` runs four publish slots a day (05:00, 11:00, 17:00,
  21:00 IST). Step 0 is the shipper (merge, once per slot); then `tools/apply-question-fixes.py --all`
  writes each fix into `work/<book>` sources (only when `before` matches the source; a refusal is
  reported, never forced), commits the sources, then the gates run (`tools/pack-counts.py`, the Hindi
  text gate, `tools/quality-gate.py` against the per-1,000 baseline, the lesson audit) and
  `tools/publish.py` rebuilds all books and publishes once, then the live site is checked.
- **Locks.** `work/qa/.publish.lock` (flock held by `tools/publish.py`) and the ella repo lock. No merge
  runs while either is held; the shipper prints `publish or repo lock held, holding the merge` and tries
  again next slot.
- No approval tap for validated fix files. Spending is still Anirudh's decision.

## 6. Schedule and volume

- Lanes: the same five the team has: english, hindi, science, maths, social science (including
  `class6-sst`, `class6-science`, `the-world-around-us-*`). Two passes a day per lane, 12 hours apart,
  staggered; do not raise the cadence without Anirudh.
- Per pass: one book, 30 to 60 questions read, fix only what is genuinely weak. An honest 20 beats 200
  cosmetic rewrites (QUESTION-BAR). A batch up to 400 files; one batch per lane per drop, at most two
  drops a day per lane.
- Fixes merge per publish slot. Anything in a drop before a slot is applied and published in that
  slot's pass. A file that misses one slot waits for the next, no special runs.
- Cost: all passes run on Anirudh's model allowance. No extra passes, no bulk generation sweeps, no
  spending without his explicit yes.

## 7. Never do

- Never push to GitHub, never commit to main, never write outside the drop directory.
- Never edit `public/content/**`, `work/<book>/**` sources, `tools/**`, `work/qa/defects.json`,
  `work/PLAYBOOK.md`, `work/TEAM.md` or another lane's files. A fix reaches the pack only through
  `work/qa/question-fixes/`.
- Never delete, replace or re-send a fix file that already exists on main as if it were new.
- Never invent a fact, number or unit the lesson does not carry. If the page cannot support a better
  question, mark it `needs-source`.
- Never change an id's lesson, fact or difficulty unless that is the fault.
- Never touch services, crons, credentials, DNS, GitHub tokens or the site build. No keys in drop files.
- Never claim a count or a check you did not run. Say what you measured.
- Never send a batch over 400 files, a batch with the same id twice, or an id that is already on main
  with the same text.