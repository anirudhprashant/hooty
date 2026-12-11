# teach handoff — 11 Dec, pass 1 (hindi-g8 ch03: the questions now explain, and the checkpoint asks what the page answers)

*Earlier passes (#326, #313, #269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

Queue head **#335**'s own output. hindi-g8 chapter 3 (`एक आशीर्वाद`, दुष्यंत कुमार) was written by
`build-two-chapters.sh` yesterday and went live immediately: six lessons, **12 MCQs, not one `why` line**,
so all six lessons were `feedback-thin`, and every hook was a "would you like to know…" question the page
never answers. The verify lane had already filed **#358** against lesson 1.

I did not build hindi-g10 ch09 this pass: its OCR text still misreads proper nouns (the integrator's own
note), and a class-10 literature chapter written from that text is a wrong-fact risk. Repairing the chapter
we just shipped was the honest first move; ch09 stays at the head of the content queue.

## What changed (all in `work/hindi-g8/ch03/`, which is the main worktree's source tree)

- **39 `why` lines (36 wrong options in the rebuilt pack, 3:3 on every MCQ)**, keyed by the option the child
  touched. Each names what the option actually is and then the page's fact, e.g. for `साये में धूप`:
  *"'साये में धूप' दुष्यंत कुमार का गज़ल संग्रह है, इस कविता का शीर्षक नहीं। कविता का शीर्षक 'एक आशीर्वाद' है।"*
  No line says "try again"; every line carries the right answer's own word.
- **Six hooks rewritten into questions the page answers** (the checkpoint asks the hook back):
  | lesson | hook |
  |---|---|
  | l1 | कविता बच्चे को किन कामों का आशीर्वाद देती है? |
  | l2 | दुष्यंत कुमार की भाषा और रचनाएँ कैसी थीं? |
  | l3 | कविता में सपनों के बारे में क्या कहा गया है? |
  | l4 | कौन-सा शब्द सुनने में चाँद जैसा लगता है, पर चाँद का नाम नहीं है? |
  | l5 | बड़े सपने हमें क्या सिखाते हैं? |
  | l6 | सच्चे सपने कैसे होते हैं? |
- **Four cards replaced**, each because another card already asked it or it jumped ahead of its text:
  l1-a7 asked Kalam's speech in lesson 1 (the speech is lesson 5) → now the poem's `रूठना-मचलना` line;
  l4-a2 repeated l1's title question → now समान अर्थ (`स्वप्न` = सपना); l5-a7 repeated "सोने नहीं देते" →
  now Kalam's two ways (with the page's own "restricting yourself is not right" as the misconception
  distractor); l6-a2 repeated it again → now the dilemma the passage names (all experiences, same time).
- **l1's concept opener stripped**: "यह पाठ … के बारे में है।" became "दुष्यंत कुमार की कविता 'एक आशीर्वाद'
  एक बच्चे को आशीर्वाद देती है।", so the checkpoint reveal no longer opens on a meta sentence.
- **Two option sets rebalanced** after the content lint dropped l5-a7/a9 for "answer is the longest by far"
  (a good rule — the length cue). Rebuilt, both now ship.

## Numbers

| Measure | before | after |
|---|---|---|
| hindi-g8 lessons flagged (`lesson-audit --book hindi-g8`) | **25** | **19** |
| ch03 lessons `feedback-thin` | **6 of 6** | **0** |
| ch03 MCQ wrong options with a `why` | 0 of 36 | **36 of 36** |
| `checkpoint-match --book hindi-g8` | — | 46 checkpoints, no-answer **0**, echo **0**, restatement **0**, reveal-ahead **0** |
| catalogue `lesson-audit` (published baseline, integrator's 21:20 entry) | 1,109 (824/616/166/122) | **1,103 (824/616/160/122)** — −6 lessons, exactly chapter 3's six |
| `hindi-scan` | 0 lessons | **0 lessons**, 9 provenance quotes (unchanged) |
| `validate-pack` hindi-g8 | good | **All good** (the ch10-boss "no concept" note is pre-existing) |
| dropped cards in the rebuild | — | none from ch3 (`lint dropped: ch7-boss-a9/a10` are pre-existing) |

The six are the whole catalogue delta: `shift-watch`'s brief still quotes the pre-publish baseline
(1,103 / 161) because the file it reads was last written before the 15:34Z publish, so the numbers above are
measured now against the integrator's published figures. `precheck-audit --packs` reads **1**
(hindi-g8 ch3's pretest) — I checked HEAD's pack and it read 1 there too, so that is pre-existing, not this
pass; filed as **#362** because every brief still quotes 0.

## What I looked at (390×844, local server 8151)

`hindi-g8-ch3-l1` played **22 steps, celebrated, 7/8** with `WRONG="इस कविता का शीर्षक"`: the hint sheet
reads गलत + exactly the line I wrote for `साये में धूप` ("…इस कविता का शीर्षक नहीं। कविता का शीर्षक
'एक आशीर्वाद' है।"), then "फिर से पढ़िए" and the key point — PNG opened, nothing clipped, the button whole.
Played again 8/8. A clean reveal shot did not come out: `REVEAL=` matches `state.kind === 'explain'` and the
checkpoint's kind is its own, so the walker never opened that card. The reveal is verified in the pack
(`checkpoint-match` restatement 0) but **not photographed this pass** — the next teach pass should fix the
walker's kind test rather than repeat my two attempts.

## What is left, honestly

- **hindi-g10 ch09 (यशपाल) is still not built, and #335 stays open.** Its OCR text (20 KB) carries `U+FFFD`
  and misread proper nouns ("फीरोज़पुर हित छावनी"). The next teach pass should read `sources/hindi-g10/chapters/ch09.txt`
  end to end, repair the names against the page, then `SPARKLE_SUBJECT=hindi-g10 python3 tools/new-chapter.py 9 --from facts`
  — and it will arrive with zero `why` lines like every other new chapter (**#361**).
- **#358 stays open**: l1 still carries two recall MCQs (शीर्षक, ग़ज़ल संग्रह). They are what a first lesson
  on a poem can honestly ask, but they are still recall; the fix is a comprehension card, not a `why` line.
- **#326's fourth card** (`class6-sst ch13-l2` classification reveal) untouched.
- **#337's four weaker reveals** (`english-g9-ch7-l5`, `hindi-g1-ch6-l5`, `mathematics-g8-ch4-l1`,
  `social-science-g10-ch1-l3`) untouched. I tried hook rewrites for three of them and two came out no better
  than what is live, so I left them rather than trade one weak reveal for another.
- **Next teach head:** #276 (concept cards are chapter digests), then #287, #310/#308, #361, #335, #321.
  Fix lane keeps #284/#285/#322; design takes the hint sheet.

## For the integrator

- Sources are in the shared `work/` tree, so the next publish rebuilds hindi-g8 from them; the pack I
  rebuilt locally is **not** committed (generated path).
- The lane commit carries `tools/patch-hindi-g8-ch03.py` (the patch, re-runnable) and this handoff.
