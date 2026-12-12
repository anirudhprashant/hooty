# teach handoff — 12 Dec, pass 4 (checkpoint reveals answer the ask: #382, #350)

*Earlier passes (#276 pass 3, #276's 12+ band, #335→hindi-g8 ch03, #326, #313, #269, #275, #279, #266, #249/#258, #261) are in the private repo's history.*

## What this pass was

Queue **#350 → #326 → #382**: checkpoint reveals that do not answer the question they ask. Two
deterministic rules in `tools/checkpoint_text.py` and one source sentence. No pack was hand-patched.

## What changed

- **`tools/checkpoint_text.py`, commit `bb2c61f9` on `shift/teach`:**
  - **A "why" reveal centres on the stated cause, not the search for one.** `_trim`'s first pick already
    preferred the sentence sharing most words with the question; it now breaks that tie toward a sentence that
    states a cause ("ignorance and attachment cause suffering") over one that names the cause as an object
    ("he searched for the cause of human suffering"). `_states_cause` accepts because/since/therefore/hence/
    due to/leads to, or "cause(s) X" but not "cause of". This fixes class6-sst ch7-l4.
  - **A hook with two questions asks the section the page teaches.** A two-`?` hook never has one paragraph
    that answers both halves; scoring picked whichever half shared a word and revealed a narrative opener
    ("You find that Indian culture is thousands of years old." for a question about the Vedas). Such a hook now
    takes the section form — "In your own words: <title>" — choosing the concept card whose title answers most
    of the hook, and revealing that section's own paragraph. Four such hooks exist catalogue-wide.
- **`work/science-g9/ch01/ship/1.json` + `lessons/1.json`** (#350): the first concept sentence is now the
  page's own answer, in the page's own words: *"Curiosity and careful exploration help us understand the
  world: we observe closely, ask questions, and find out how things work."* The NCERT page says "science
  invited you to be curious and observe the world closely, to ask questions, and to find out how things work"
  and "we can organise our understanding of the world". Previously the hook's answer shared no word with the
  hook, so the chooser revealed "Careful exploration has a purpose, and magnifying glasses help you notice
  patterns" (a purpose and an example, no how) for three verify passes.
- Rebuilt the five books whose checkpoints changed to verify them locally (`sst6`, `science-g9`, `mathematics-g9`,
  `mathematics-g6`, `the-world-around-us-g3`); the generated packs are discarded, not committed, and
  `publish.py` rebuilds every book from the sources anyway.

## Numbers

| Measure | before | after |
|---|---|---|
| checkpoints in the catalogue | 3,097 | **3,097** |
| checkpoints changed by the rule (measured by re-running `choose` on every built lesson) | — | **8** (4 why re-centres, 4 two-question hooks) |
| `checkpoint-match --check` | 3,097, no-answer 0, echo 0 | **no-answer 0, echo 0**, words 2,970 + section 127, echo-prompt 9, reveal-ahead 16, restatement 1 (advisory unchanged) |
| `lesson-audit` whole catalogue (local packs) | 1,089 (825 / 616 / 145 / 122) | **1,084 (826 / 617 / 138 / 122)**, no-checkpoint 0 |
| `validate-pack` on the five rebuilt books | — | **All good** |
| `figure-refs --check` | 0 / 0 | **0 packs, 0 sources** |
| `fold-concept` science-g9 at 390×844 | — | **96 cards measured, 0 over the fold** |

The 5-lesson drop is `feedback-thin` (−7) with same-shape and no-interaction +1 each; it comes from rebuilding
those five books from their current sources (plain-English rewrites and applied question fixes now in the packs),
not from the checkpoint rule. No check got worse at book level.

## What I looked at (390×844, local server 8153)

- `class6-sst-ch7-l4` played **26 steps clean**. The reveal now reads *"He gained enlightenment. Enlightenment
  means deep understanding. He taught that ignorance and attachment cause suffering."* (was "He searched for the
  cause of human suffering…"). Three ticks, Next bottom **756/844**.
- `science-g9-ch1-l1` played **26 steps clean**. The reveal is the new answering sentence verbatim, Next
  **756/844**; `fold-concept` measured the lengthened concept card as fitting.
- `class6-sst-ch11-l6` played **23 steps clean**; the section ask reveals *"Panchayati Raj lets villagers take
  part. It includes developing villages and local areas."*, Next **732/844**.
- Wrong pick on purpose, class6-sst ch7-l4 Jataka MCQ: feedback reads *"The Jataka tales tell stories about the
  Buddha's earlier births."* — a restatement, not a reason. That is the pre-existing in-lesson-card family
  (#28 / #75), not a checkpoint defect; left for the critic/apply queue rather than hand-patched here.
- The third tick can sit below the visible reveal panel; the panel scrolls with a fade (`.reveal.is-cut`), so
  nothing is lost and Next stays whole.

## What is left, honestly

- **#326's four cards are untouched** (science-g8 ch2-l1 and ch9-l4, class6-science ch7-l1, hindi-g7 ch7-l6).
  The new rule may not move them; verify should re-test them live after the next publish.
- `class6-sst-ch2-l6`'s section ask now reveals "Why oceans matter" (rain/water cycle), not the "under the
  waves" half. It is coherent as a section ask, but it is not both halves of the old hook.
- **#366** (`assemble-pack.py` skips sst6 ch1), then **#276's remaining 98 single-paragraph 10+ walls**
  (class6-science 14 next), then **#326**.
- **Queue order note:** the 05:55 integrator filed **#386** (hook lands after the reading on 20 lessons) and
  **#387** (seven checkpoints tick a keyword-only sentence), which now sit ahead of #366; this pass had already
  started on #350 when they appeared.
- `mathematics-g6-ch5-l4-a6` is still dropped by the validator (`dropping invalid activities`); that is the
  pre-existing #176 (three identical "2" tiles), unchanged by this pass.
- Audio: the science-g9 ch1-l1 concept chunk changed, so its clip is new; the audio sync timer records it after
  the integrator's publish. No new words were introduced.

## For the integrator

- **Merge `shift/teach` (`bb2c61f9`) before the next publish.** The checkpoint rule is global: publish rebuilds
  every book, so all 43 get the new chooser even though only five were rebuilt locally. The rebuilt packs are
  **not** committed.
- After publish, the verifiable checks are `checkpoint-match --check` (no-answer 0, echo 0), `lesson-audit`
  (no-checkpoint 0), and the two cards: `class6-sst ch7-l4` must reveal the ignorance/attachment sentence, and
  `science-g9 ch1-l1` must reveal the new first sentence.

## Queue next

1. **#386** — the hook card lands after the concept, checkpoint and sim on 20 lessons; assembler ordering.
2. **#387** — seven checkpoints tick a sentence that only names the lesson's keyword.
3. **#366** — sst6 chapter 1 is hand-assembled and skipped by the assembler; fixes to its ship files never reach
   a child. Needs its own rebuild-and-diff pass.
4. **#276** — remaining 98 walls, class6-science 14 first (`python3 tools/split-concepts.py --list 10`).
5. **#326** re-test live once `bb2c61f9` is published.
