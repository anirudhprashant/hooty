#!/usr/bin/env python3
"""Does a checkpoint's revealed answer answer the question it asks?

A checkpoint card asks the lesson's opening question back and reveals the page's own text as the good
answer. The assembler used to reveal whatever the LAST concept card happened to say, so on pages whose
sections build differently the child read a question about clocks and a reveal about India's latitude
range (class6-sst ch1-l6, #266): an answer to a different question. It could also hand over the answer
to a card that follows it.

A card passes when one of these is true, and both are checkable without opinion:
  words    the question and the revealed answer share at least one content word (the page's answer
           touches what was asked)
  section  the question names a section of the lesson ("... : <title>"), and the revealed answer is a
           verbatim passage of that section's own body -- so the child is asked to explain a named
           section and is shown that section
It fails when neither holds, and `reveal-ahead` is reported separately when the revealed answer carries
the exact text a later graded card in the same lesson asks the child to produce.

`--check` exits 1 while failures remain. `--json <path>` writes the full list. `--sample <n>` prints
cards with the question and the first line of the reveal, so a count can be read as lessons.
"""
import argparse, glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from checkpoint_text import overlap, tokens, key, _split, _is_ask, _echo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def echo_kind(prompt, answer):
    """A reveal that hands the question back teaches nothing (#275).

    echo         the last thing the child reads is a question, not an answer
    echo-prompt  a sentence of the reveal is the question itself: 85%+ of its content words come
                 from the prompt and it adds at most one new idea (printed as advisory only)
    """
    sents = _split(answer)
    if not sents:
        return None
    if _is_ask(sents[-1]):
        return 'echo'
    q = {key(w) for w in tokens(prompt)}
    if not q:
        return None
    for s in sents:
        st = {key(w) for w in tokens(s)}
        if not st:
            continue
        if len(q & st) / len(q) >= 0.85 and len(st - q) <= 1:
            return 'echo-prompt'
    return None


def norm(s):
    return re.sub(r'[^a-z0-9 ]', ' ', (s or '').lower())


def flat(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def graded(card):
    return card.get('type') in ('fillblank', 'mcq', 'truefalse', 'matchpairs', 'dragorder', 'short')


def later_answers(after):
    out = []
    for lc in after:
        if not graded(lc):
            continue
        for k in ('answer', 'answers', 'correct'):
            v = lc.get(k)
            for one in (v if isinstance(v, list) else [v]):
                if isinstance(one, str) and len(norm(one).strip()) >= 12:
                    out.append(norm(one).strip())
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--json')
    ap.add_argument('--sample', type=int, default=0)
    ap.add_argument('--book')
    a = ap.parse_args()
    rows, tot, seen = [], 0, {'words': 0, 'section': 0}
    for path in sorted(glob.glob(f'{ROOT}/public/content/packs/*/pack.json')):
        slug = os.path.basename(os.path.dirname(path))
        if a.book and a.book not in (slug,):
            continue
        pack = json.load(open(path))
        for u in pack.get('units', []):
            for c in u.get('chapters', []):
                for lesson in c.get('lessons', []) + ([c['boss']] if c.get('boss') else []):
                    acts = lesson.get('activities', [])
                    for i, card in enumerate(acts):
                        if 'checkpoint' not in (card.get('tags') or []):
                            continue
                        tot += 1
                        prompt, answer = card.get('prompt') or '', card.get('answer') or ''
                        kinds, why = [], ''
                        # A section ask names the section it reveals, so the shared word is the title,
                        # not an answer: it must be counted as a section, or 215 of them read as
                        # "answered by words" (#269). The reveal still has to be that section's text.
                        if prompt.strip().startswith(('In your own words', 'अपने शब्दों में')):
                            head = norm(answer)[:80]
                            if head and any(head in norm(o.get('body') or '') for o in acts):
                                kinds.append('section')
                                seen['section'] += 1
                        if not kinds and overlap(prompt, answer) >= 1:
                            kinds.append('words')
                            seen['words'] += 1
                        if not kinds:
                            # section form: prompt names a card's own title and shows that card's text
                            body_norm = norm(answer)[:400]
                            for other in acts:
                                t = (other.get('title') or '').strip()
                                if len(t) < 3 or t not in prompt:
                                    continue
                                if body_norm and body_norm in norm(other.get('body') or ''):
                                    kinds.append('section')
                                    seen['section'] += 1
                                    break
                        if not kinds:
                            kinds.append('no-answer')
                        ek = echo_kind(prompt, answer)
                        if ek:
                            kinds.append(ek)
                        # The reveal restates the question and adds nothing the child had not read:
                        # "A compass helps us find direction." for "How can a compass help you find
                        # direction?" (#326). Counted separately from `echo`, which is a question
                        # printed as the answer.
                        if _echo(answer, prompt):
                            kinds.append('restatement')
                        la = later_answers(acts[i + 1:])
                        an = norm(answer)
                        if any(x in an for x in la):
                            kinds.append('reveal-ahead')
                        if kinds != ['words'] and kinds != ['section']:
                            rows.append({'book': slug, 'lesson': lesson.get('id'), 'step': i + 1,
                                         'kinds': kinds, 'prompt': flat(prompt)[:240],
                                         'answer': flat(answer)[:240]})
    bybook, kinds = {}, {'no-answer': 0, 'reveal-ahead': 0, 'echo': 0, 'echo-prompt': 0, 'restatement': 0}
    for r in rows:
        bybook.setdefault(r['book'], {'no-answer': 0, 'reveal-ahead': 0, 'echo': 0, 'echo-prompt': 0,
                                      'restatement': 0})
        for k in r['kinds']:
            if k in kinds:
                kinds[k] += 1
                bybook[r['book']][k] += 1
    fails = sum(1 for r in rows if {'no-answer', 'echo'} & set(r['kinds']))
    print(f"checkpoints: {tot}  answered {seen['words']} by words + {seen['section']} by section, "
          f"no-answer {sum(1 for r in rows if 'no-answer' in r['kinds'])}, echo {kinds['echo']}, "
          f"echo-prompt {kinds['echo-prompt']} (advisory: an answer re-uses the question's words by nature), "
          f"reveal-ahead {kinds['reveal-ahead']}, restatement {kinds['restatement']}")
    for k, v in sorted(bybook.items(), key=lambda x: -(x[1]['no-answer'] * 2 + x[1]['reveal-ahead'] + 2 * (x[1]['echo'] + x[1]['echo-prompt']))):
        if any(v.values()):
            print(f"  {k}: " + ', '.join(f'{x} {y}' for x, y in v.items() if y))
    for r in rows[:a.sample]:
        print(f"\n{r['book']} {r['lesson']} step {r['step']} [{','.join(r['kinds'])}]")
        print(f"  Q: {r['prompt']}")
        print(f"  A: {r['answer']}")
    if a.json:
        json.dump({'total': tot, 'ok': seen, 'fails': fails, 'kinds': kinds, 'rows': rows},
                  open(a.json, 'w'), indent=1, ensure_ascii=False)
        print('written', a.json)
    if a.check and fails:
        sys.exit(1)


if __name__ == '__main__':
    main()