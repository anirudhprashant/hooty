#!/usr/bin/env python3
"""Remove the circular close "That is why it is the answer." from answer feedback.

Why: tools/fix-right-why.py added that sentence to stop the sheet telling a child a wrong pick was
right (#193). It kept a reason word so the question audit passed the card, but the sentence explains
nothing: it restates that the answer is the answer. The 22:00 verify pass found 1,514 of them live in
29 books (V1).

What this does: deletes the added sentence and leaves the fact that was already there. It does NOT
write a reason, and it does not pretend one exists: after this runs those cards read as the fact only,
and tools/question-audit.py counts them as `no-reason-given` until a reason is actually written. That
is the true state, and it is what the teach lane's queue must show.

    python3 tools/strip-answer-tail.py            # dry run, per book
    python3 tools/strip-answer-tail.py --apply
    python3 tools/strip-answer-tail.py --check    # non-zero while any remain

A string that is nothing but the sentence is left alone and reported: deleting it would leave a card
with no feedback at all.
"""
import glob
import json
import os
import re
import sys

TAIL = 'That is why it is the answer.'
REASON = re.compile(r'\b(because|since|so that|this means|that means|which means|this is why|as a result|'
                    r'therefore|leads to|causes|so they|so it|so the|so we|so he|so she|makes it)\b', re.I)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATHS = ('work/*/ch*/ship/*.json', 'work/*/ch*/*.json')
SKIP = {'qa', 'archive', 'compare', 'art', 'draft-ch1', 'plain', 'funfacts'}


def strip(s):
    """Remove the sentence and tidy the seam. None when there is nothing to do."""
    if TAIL not in s:
        return None
    body = s.replace(TAIL, '').strip()
    body = re.sub(r'[ \t]{2,}', ' ', body)
    body = re.sub(r'\s+([.,;:!?])', r'\1', body)
    if len(body) < 15:            # nothing but the stub: keep it, the card needs a written reason
        return ''
    return body


def walk(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if isinstance(v, str):
                yield o, k
            else:
                yield from walk(v)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            if isinstance(v, str):
                yield o, i
            else:
                yield from walk(v)


def main():
    args = set(sys.argv[1:])
    apply = '--apply' in args
    per_book = {}
    kept = []
    for pat in PATHS:
        for f in glob.glob(f'{ROOT}/{pat}'):
            book = os.path.relpath(f, ROOT).split('/')[1]
            if book in SKIP:
                continue
            try:
                d = json.load(open(f, encoding='utf-8'))
            except Exception as e:
                print('unreadable:', f, e)
                continue
            n = 0
            for holder, key in list(walk(d)):
                new = strip(holder[key])
                if new is None:
                    continue
                if new == '':
                    kept.append((os.path.relpath(f, ROOT), holder[key][:60]))
                    continue
                n += 1
                holder[key] = new
            if n:
                per_book[book] = per_book.get(book, 0) + n
                if apply:
                    with open(f, 'w', encoding='utf-8') as fh:
                        json.dump(d, fh, ensure_ascii=False, indent=1)
                        fh.write('\n')
    total = sum(per_book.values())
    print(f'{"stripped" if apply else "would strip"} {total} strings in {len(per_book)} books')
    for b, n in sorted(per_book.items(), key=lambda kv: -kv[1]):
        print(f'  {b:26s} {n:5d}')
    if kept:
        print(f'left alone (nothing but the stub, needs a written reason): {len(kept)}')
        for f, s in kept[:10]:
            print('  ', f, '::', s)
    if '--check' in args:
        sys.exit(1 if total else 0)


if __name__ == '__main__':
    main()
