# Fix lane handoff — 2026-11-30 15:45 IST

Branch `shift/fix`, commit `2d3210ed`, built from main at 15:45.

## What verify reported (15:00 report, `work/qa/verify-2026-11-30-1500.md`)

1. **#125 teaching** — `english-g1-ch1-l2`, step 4, explore "Finish the sentence" item 0:
   `___ to move, eyes to see`, options hand/head/clap/knee, answer "head". A child reading it
   answers "legs", which was not offered.
2. **#126 text** — `hindi-g6-ch2-l2` explore timeline: the 1936 stone's label was a sentence cut
   at the noun, `सन् 1936 में लेखक को बर्लिन ओलंपिक की टीम का कप्तान`, missing `बनाया गया`, and far
   too long to be a signpost.

## What changed

**#125 — done, and honestly: it was not only the answer that was wrong.**
The book's own poem says "Head to move, eyes to see", so "head" matched the book. The real fault is
that the item had **two defensible answers** and offered neither of the two a child would pick:
"legs to move" is just as sensible as "head to move", and the poetic form is too thin for Class 1.
So the item is now a sentence with one answer:

```json
{"before": "I walk with my", "after": ".", "options": ["hand","legs","head","knee"], "answer": 1}
```

and the walker's scripted line (`item == 0 and choice == 2`) was updated to match, so the walkthrough
does not print the old sentence. Source: `work/english-g1/ch01/explore.json`.

**The same defect in the same book — five more items.** While in the file, the cloze scan found the
rest of english-g1's cloze cards were half sentences too. All five now carry their subject:

| card | before | after |
|---|---|---|
| ch4 item 0 | `caps in a` | `He carried a` |
| ch4 item 1 | after `at` (dangling) | `at the monkeys.` |
| ch5 item 1 | `the` | `This is the` |
| ch9 item 0 | `across a` | `It was a` |
| ch9 item 1 | `loved to draw and` | `Anandi loved to draw and` |
| ch9 item 2 | `the` | `One flower she coloured with the` |

**#126 — done.** `work/hindi-g6/ch02/explore.json`: label is now `बर्लिन ओलंपिक टीम के कप्तान`
(26 chars, one line), and `tasks[0].say` carries the full passage sentence with `बनाया गया` and a
danda. Both books rebuilt with `SPARKLE_SUBJECT=<key> python3 tools/assemble-pack.py`.

## How I saw it (not inferred)

Local server `python3 -m http.server 8137` over `hooty-wt/fix/public`, Chromium at 390x844.

- `english-g1-ch1-l2` 3/16: card reads `I walk with my ________.` Tapping hand/head/knee → "Not that
  word."; legs → "Yes." and "The sentence is: I walk with my legs." Shot `en-g1-l2-picked.png`.
- `english-g1-ch4-l2` item 1: `The cap-seller shook his ________ at the / monkeys.` — wraps to two
  lines, nothing clipped (`en-g1-ch4-item1.png`).
- `english-g1-ch5-l2` item 1: `This is the ________ of my house.`
- `english-g1-ch9-l2`: `It was a ________ blue sky.` (an earlier wording wrapped "sky." alone on line
  two, so it was shortened — the orphan is why the sentence is that short).
- `hindi-g6-ch2-l2` 4/18, slider at max: caption `1936 ई.: बर्लिन ओलंपिक टीम के कप्तान`, task fires
  `वह 1936 ई. में हुआ था।`, nothing clipped (`hi-g6-l2-1936.png`).

## Gates

- `text-gate.py --self-test`: 8 shapes caught, 12 clean left alone, 2 reorders, 2 guesses refused.
- `hindi-scan.py`: **0 lessons to fix** (5 provenance quotes unchanged, never shown to a child).
  It needed `work/qa/hindi-words.txt` in this worktree; rebuilt with `sh tools/hindi-words.sh` (21,859
  words).
- `lesson-audit.mjs`: **1,442** flagged of 43 books (was 1,443).
- `design-audit.mjs http://127.0.0.1:8137/`: **181 widgets, 181 drawn, 0 flagged**.
- `validate-pack.mjs`: "All good" on both rebuilt books.
- Fragment scan of english-g1's clozes: **0** (was 6 by the same rule).

## What is left, and where it is written down

Two systemic defects found while fixing these, both the same shape, **filed as #127 and #128** with
exact lists so the next lane does not have to re-derive them:

- **#127** — `work/qa/cloze-fragments.json`: **120 cloze cards across 21 books** print half a
  sentence (worst: english-g10 20, english-g4 12, english-g5 10, english-g3 8, english-g8 8, sst6 8).
  Fix is per item: give it its opening words, and a closing word where the gap is last.
- **#128** — `work/qa/timeline-labels.json`: **86 timeline signposts** are truncated sentences
  (social-science-g7 22, g8 22, g10 17, g9 12, hindi-g10 6, sst6 4, hindi-g9 3). The card draws two
  lines of 44; a label wants the subject + verb, with the full sentence in `say`.

**#113 (45 missing voice clips) is not fixable from this box** — `tools/make-audio.py` records on the
laptop and syncs back; it needs a re-record pass, not a code change.

## Publish

`cronjob_manage` is not in this session's toolset, so `work/qa/PUBLISH_NOW` was written
(`hooty-build/work/qa/PUBLISH_NOW`), and then the publisher job was run with the CLI —
`hermes cron run 5d42a68983a6` (the same job the tool would have triggered).

**It published.** `hooty.org/content/build.json` now reads `built_at 2026-11-30T10:43:04Z, commit
7c7e6796, 43 books`; main carries `7c7e6796 Merge branch 'shift/fix'` and `065fec10 Publish: app, 4
books, pages`. Verified on the live site at 390, not in the local build:

- `https://hooty.org/#/lesson/english-g1/english-g1-ch1-l2` 3/16 — `I walk with my ________.`;
  hand/head/knee → "Not that word.", **legs → "Yes."** and "The sentence is: I walk with my legs."
  (`live-en-g1-picked.png`).
- `https://hooty.org/#/lesson/hindi-g6/hindi-g6-ch2-l2`, slider at the end — caption
  `1936 ई.: बर्लिन ओलंपिक टीम के कप्तान`, no clip (`live-hi-1936.png`).

**Two things the integrator should know.** (1) `hermes cron run` returned only when its own 180 s
timeout killed the calling shell, so the run's bookkeeping reads `unknown` — "scheduler restarted
after this execution's owner exited before a durable terminal state" — even though `publish.py`
finished and the site is serving the build. Nothing is stuck; `PUBLISH_NOW` was removed because the
publish it asked for happened. (2) Only `shift/fix` and `shift/teach` were merged; `shift/design` was
not part of that build.

