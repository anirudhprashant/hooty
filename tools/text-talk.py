#!/usr/bin/env python3
"""Corpus talk in feedback: "The text says the bird nests on the tree" is what an author writes when
the child has already met the bird. Defect #254: the child is told about a text they were never shown
as an object, so the line should state the fact.

Rewrites the mechanical forms — "The text says …", "Yes/No, the text says …", "The text says, …",
"because the text says …" — in the chapter sources that feed a pack, then prints every mention of
"the text" that is left so the few needing a human wording are visible instead of silently counted.

  python3 tools/text-talk.py english-g1          # rewrite that book's sources, print what is left
  python3 tools/text-talk.py --check english-g1  # read-only: exit 1 if "the text says" survives
  python3 tools/text-talk.py --self-test
"""
import glob
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = f'{ROOT}/work'
PACKS = f'{ROOT}/public/content/packs'


def _upper_first(s):
    for i, c in enumerate(s):
        if c.isalpha():
            return s[:i] + c.upper() + s[i + 1:]
    return s


def clean_text(raw):
    # Yes/No first: "Yes, the text says …" must not be hit by the sentence-initial rule.
    raw = re.sub(r'"(\s*)(Yes|No), the text says ', lambda m: '"' + m.group(1) + m.group(2) + ', ', raw)
    raw = re.sub(r'"(\s*)The text says, ', lambda m: '"' + m.group(1), raw)
    raw = re.sub(r'"(\s*)The text says ([\s\S])',
                 lambda m: '"' + m.group(1) + _upper_first(m.group(2)), raw)
    raw = re.sub(r'(because|since) the text says ', lambda m: m.group(1) + ' ', raw)
    return raw


def sources(book):
    for ch in sorted(glob.glob(f'{WORK}/{book}/ch*')):
        for pat in ('ship/*.json', 'deep.json', 'explore.json', 'facts.json'):
            yield from sorted(glob.glob(f'{ch}/{pat}'))


def fix(book):
    changed = 0
    for path in sources(book):
        raw = open(path, encoding='utf-8').read()
        n = len(re.findall(r'(?:the|The) text says', raw))
        if not n:
            continue
        out = clean_text(raw)
        if out != raw:
            open(path, 'w', encoding='utf-8').write(out)
            left = len(re.findall(r'(?:the|The) text says', out))
            print(f'{os.path.relpath(path, ROOT)}: {n} → {left} left')
            changed += 1
    print(f'{changed} files rewritten')
    return changed


def check(book):
    bad = 0
    targets = list(sources(book)) + [f'{PACKS}/{book}/pack.json']
    for path in targets:
        if not os.path.exists(path):
            continue
        raw = open(path, encoding='utf-8').read()
        for m in re.finditer(r'[^"\n]{0,70}(?:the|The) text says[^"\n]{0,90}', raw):
            bad += 1
            print(f'{os.path.relpath(path, ROOT)}: …{m.group(0).strip()}')
    print(f'the text says: {bad} left' if bad else 'the text says: none')
    return 0 if bad == 0 else 1


def self_test():
    cases = [
        ('"The text says the bird nests on the tree."', '"The bird nests on the tree."'),
        ('"Yes, the text says the squirrel runs up the tree."', '"Yes, the squirrel runs up the tree."'),
        ('"No, the text says the hen makes cluck-cluck here and there."', '"No, the hen makes cluck-cluck here and there."'),
        ('" The text says we get milk from cows."', '" We get milk from cows."'),
        ('"The text says \'I eat my food.\' Eat tells what you do."', '"\x27I eat my food.\x27 Eat tells what you do."'),
        ('"This is right because the text says Anandi was sleeping deeply."',
         '"This is right because Anandi was sleeping deeply."'),
        ('"a plain sentence with no text talk"', '"a plain sentence with no text talk"'),
        ('"The text says, \'One clothes word is cap.\' Which word?"', '"\x27One clothes word is cap.\x27 Which word?"'),
    ]
    ok = 0
    for before, want in cases:
        got = clean_text(before)
        flag = 'ok' if got == want else 'FAIL'
        ok += got == want
        print(f'  {flag}: {before!r} -> {got!r}' + ('' if got == want else f' (want {want!r})'))
    print(f'{ok}/{len(cases)}')
    return ok == len(cases)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--self-test' in sys.argv:
        sys.exit(0 if self_test() else 1)
    if not args:
        print('usage: text-talk.py [--check] <book>'); sys.exit(2)
    book = args[0]
    if '--check' in sys.argv:
        sys.exit(check(book))
    fix(book)
    check(book)
