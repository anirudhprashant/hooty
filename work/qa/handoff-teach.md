# teach handoff — 10 Dec, pass 1 (#313: word-lab samples are whole sentences)

*Earlier passes (#269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

Queue head **#313**. A word-lab card prints the sentence the book uses a word in ("From the book: …"),
and that quote came from `glossary src.ev`, which is the book's text *up to* the headword, not a
sentence. So a child read `From the book: "A large body of land is called a"` and had to pick the
meaning of **Landmass** from a clause that stops one word short of the answer. Measured on the built
packs: **619 samples, 225 of them a cut clause** (the fix lane's 311 counted every sample without a
final mark; 225 is the number that genuinely stops mid-clause, the rest being complete clauses the
renderer punctuates for itself).

## What changed

- **`tools/regen-ev.py`** — the existing repair (find the sentence in the chapter's own prose) matched
  the term as a whole word, so `Ocean` never matched `oceans`. It now also tries the plural/inflected
  forms and the de-pluralised stem. **279 quotes rewritten in 49 chapters** (`english-g6` 18,
  `hindi-g6` 27, `mathematics-g6` 49, `science` 55, `sst6` 130). Nothing is invented: every new quote
  is the chapter's own sentence, and a term with no sentence in the prose keeps its old quote.
- **`tools/explore-kits.mjs` wordlab params** — a sample is accepted only when it can be read to the
  end: it ends on a terminal mark or a Hindi finite verb, and it is rejected when the quote itself was
  cut at a comma or a dash or stops on a word that cannot end a line (`a`, `the`, `of`, `called`,
  `towards`…). Verse is not a defect: a poem line without a verb ("To swim like a fish") is kept. Where
  the excerpt stops on an article or a naming verb, the headword finishes the line ("… is called a
  **landmass**"); anywhere else the word carries no sentence rather than a false one.
- **`tools/auto-explore.mjs --refresh=wordlab`** — the word-lab params are baked into
  `work/<book>/chNN/explore.json` when the card is placed, so a repaired glossary alone left the cards
  unchanged. The new flag recomputes one kit's params and its tasks in place on cards already placed,
  and **never changes which card sits where** (`usable` and a reachable task are still required, or the
  existing card is left alone). **201 cards refreshed across 28 books.**
- **A scrambled Devanagari guard, found while rebuilding:** refreshing `hindi-g3 ch18-l1` surfaced a
  word-lab sample `एक पितभृ मिू है` — two vowel signs on one consonant, the extractor's scrambling, not
  Hindi. `hindi-scan` went from 0 to 1 lesson on the local packs. Word-lab now refuses any sample with
  two vowel signs on one consonant (nukta/anusvara/candrabindu do not count), the pack is clean and
  `hindi-scan` reads **0 lessons** again. Filed **#322** for the quote itself in the fix lane.

## Numbers

| Measure | before | after |
|---|---|---|
| word-lab samples printed | 619 | **598** |
| samples that stop mid-clause | **225** | **0** |
| samples replaced with the book's own whole sentence | — | **203** |
| samples dropped (no whole sentence exists for that word) | — | 132, one of them a scrambled Devanagari quote |
| word-lab cards with no sentence at all | 0 | 15 (of 209) |
| `glossary src.ev` rewritten from chapter prose | — | **279 in 49 chapters** |
| books rebuilt | — | 28, `assemble-pack` rc=0, **0 `dropping invalid activities`**, `validate-pack` clean |
| `lesson-audit` catalogue | 1,103 | **1,103** (821 / 616 / 163 / 122, no-checkpoint 0) |
| `precheck-audit --packs` | 0 | **0** |
| `hindi-scan` (local packs) | 0 | **0** (the refresh briefly made it 1, hindi-g3 ch18; guarded now) |

## What was read (390×844, local server 8141)

- `class6-sst ch2-l1` — the Ocean card now reads **"From the book: The Arctic Ocean is smallest."** with
  its four meanings and the word chip whole; the Landmass card on the same lesson reads "A large body of
  land is called a landmass." Played 28 steps, 9/9, celebrated.
- `hindi-g1 ch1-l1` — chip **परिवार**, quote **"मीना के परिवार में सात लोग हैं।"**, four Hindi meanings,
  nothing clipped, played through.

## What is left, honestly

- **The root cause is still upstream.** The ingest writes `src.ev` as a term-centred window. `regen-ev`
  can only repair the 49 chapters that keep a reading passage, and **3,704 terms still carry a window**
  (`maths`/`science`/`sst` chapters whose prose lives only in the PDF). Filed **#321** (teach): make the
  ingest write the sentence, not the window; one book per pass, measured with `regen-ev --check`.
- **17 word-lab cards now carry no sentence at all** (english-g1 ch06/07, english-g10 ch04, english-g2
  ch05, english-g3 ch02, english-g4 ch03 …). They still teach word→meaning matching, and the alternative
  was a cut clause; but their glossary quotes are windows ending in a lowercase fragment, so check
  whether a better quote exists in those chapters when #321 is worked.
- **The guard is a judgement, not a parser.** It rejects a line that ends on a function word or a
  comma; a window that happens to end on a noun ("India offers immense diversity in its landscapes,
  people") is caught only because the raw quote ends in a comma. A stricter test (a finite verb must
  appear before the end) would drop readable verse, which is why it is not used.
- `hindi-scan` untouched (0 lessons on the live site at last integrator check); `lesson-audit`
  unchanged, so nothing was made quieter to move a number.
- **Queue head is now #276** (concept cards are chapter digests: eleven sentences, six ideas), then
  #287, then #310, then #308, then #321.

## How to check this pass

```bash
node tools/auto-explore.mjs $(python3 -c "import sys;sys.path.insert(0,'tools');from subjects import SUBJECTS;print(' '.join(SUBJECTS))") --refresh=wordlab --dry
python3 tools/regen-ev.py --check          # 279 now, by book sst6 130 / science 55 / maths-g6 49 / hindi-g6 27 / english-g6 18
node tools/lesson-audit.mjs                # 1,103, no-checkpoint 0
VW=390 VH=844 SHOTS=/tmp/x node tools/play-lesson.mjs 'http://127.0.0.1:8141/#/lesson/class6-sst/ch2-l1'
```

## Rules that cost money

- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a long pass is the expensive part.
- One call that returns ten things, not ten calls that return one. Never paste a whole pack or a whole audit log into the chat.
- One item, finished, committed, handoff written. Half a card is worse than none.
- The 8127 dev server belongs to the design lane; this lane plays on 8141.
