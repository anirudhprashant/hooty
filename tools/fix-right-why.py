#!/usr/bin/env python3
"""Give the correct option's explanation a neutral frame, so a miss does not read "this is right".

Why: the sheet shows the correct option's `why` string as the body under BOTH
verdicts. On a miss the title is "Not quite" and the body read "This is right
because ...", telling a child the pick they just got wrong is right.
Defect #193 counted 1,448 such cards in 29 live books.

The sentence is about the answer, not about the child's pick: drop the
self-referential frame and let the reason stand as its own sentence.

The first version of this tool closed each one with "That is why it is the
answer." to keep a reason word for the question audit. That was a false green:
22:00 on 12 Dec found 1,514 live cards where the sentence explained nothing and
the audit had passed them on the word "why". The close is gone, and the audit
now cuts that sentence out before it looks for a reason (tools/strip-answer-tail.py
removed every copy from the sources).

    python3 tools/fix-right-why.py            # dry run, per-file counts
    python3 tools/fix-right-why.py --apply    # rewrite in place
    python3 tools/fix-right-why.py --check    # non-zero if any remain

Only question `why` strings are touched — the main question list and the
`extras.case` sets — matched by the sentence itself, never by file name.
"""
import glob
import json
import re
import sys

PAT = re.compile(r'^(?:This is right|This is correct|That is right|The answer is right) because\s+(.*)$', re.S)
TAIL = 'That is why it is the answer.'


def fix(s):
    if TAIL in s:                 # the old close, if any copy ever comes back: strip it
        body = s.replace(TAIL, '').strip()
        return body or None
    m = PAT.match(s.strip())
    if not m:
        return None
    rest = m.group(1).strip()
    if not rest:
        return None
    # The rest already followed "because ", so it keeps its own casing except the
    # sentence start; proper nouns are already capitalised and stay that way.
    if rest[0].islower():
        rest = rest[0].upper() + rest[1:]
    if rest[-1] not in '.!?':
        rest += '.'
    return rest


def questions_in(les):
    """Every question list a lesson carries: the main set, plus extras such as
    extras.case.questions (exam case cards). Missed by the first pass, which is
    why 8 packs still carried 'This is correct because' after a clean check."""
    yield les.get('questions', [])
    ex = les.get('extras')
    if isinstance(ex, dict):
        for v in ex.values():
            if isinstance(v, dict):
                yield v.get('questions', [])


def walk():
    for f in sorted(glob.glob('work/*/ch*/deep.json')):
        d = json.load(open(f, encoding='utf-8'))
        changed = []
        for lk, les in d.items():
            if not isinstance(les, dict):
                continue
            for qs in questions_in(les):
                for qi, q in enumerate(qs, 1):
                    if not isinstance(q, dict):
                        continue
                    why = q.get('why')
                    if isinstance(why, dict):
                        keys = list(why)
                    elif isinstance(why, list):
                        keys = range(len(why))
                    else:
                        continue
                    for k in keys:
                        new = fix(why[k])
                        if new is not None:
                            changed.append((lk, qi, k, why[k], new, why))
        if changed:
            yield f, d, changed


def main():
    apply = '--apply' in sys.argv
    check = '--check' in sys.argv
    total = 0
    files = 0
    for f, d, changed in walk():
        files += 1
        total += len(changed)
        if not check:
            print(f'{f}: {len(changed)}')
            for lk, qi, k, old, new, _ in changed[:1]:
                print(f'  L{lk} q{qi}: {old[:70]}')
                print(f'        -> {new[:70]}')
        if apply:
            for lk, qi, k, old, new, why in changed:
                why[k] = new
            with open(f, 'w', encoding='utf-8') as fh:
                json.dump(d, fh, ensure_ascii=False, indent=1)
                fh.write('\n')
    print(f'{"checked" if check else "found"} {total} rewrites in {files} files')
    if check and total:
        sys.exit(1)
    if not apply and not check and total == 0:
        sys.exit(1)


if __name__ == '__main__':
    main()
