#!/usr/bin/env python3
"""Drawer notation in a maths prompt: `3^2` is what an author types, `3²` is what a child can read.

Defect #246: 24 live prompts printed raw carets (`10^53`, `3x^2 + 5x + 4`) because nothing converted
the authoring form. This tool converts `^<digits>` to Unicode superscripts in the chapter sources that
feed the packs (ship/, deep.json, facts.json), and `--check` fails if any caret survives in the sources
or the built packs.

  python3 tools/carets.py            # rewrite the maths sources in place, report what changed
  python3 tools/carets.py --check    # read-only: exit 1 if a child-visible string still carries ^
  python3 tools/carets.py --self-test
"""
import glob
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = f'{ROOT}/work'
PACKS = f'{ROOT}/public/content/packs'

SUP = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
CARET = re.compile(r'\^\{?(\d+)\}?')

BOOKS = ['mathematics-g8', 'mathematics-g9', 'mathematics-g10']


def sources():
    """Every chapter source assemble-pack reads. built/, lessons/, draft/ are earlier build artefacts
    and review/*.md is for a human, so none of those belong to the child-visible chain."""
    for book in BOOKS:
        for ch in sorted(glob.glob(f'{WORK}/{book}/ch*')):
            for pat in ('ship/*.json', 'deep.json', 'facts.json'):
                yield from sorted(glob.glob(f'{ch}/{pat}'))


def convert(text):
    # The caret only ever appears inside string values here; a raw-text replace keeps the file's own
    # indentation intact, so the diff is the notation and nothing else.
    return CARET.sub(lambda m: m.group(1).translate(SUP), text)


def fix():
    changed = 0
    for path in sources():
        raw = open(path, encoding='utf-8').read()
        hits = CARET.findall(raw)
        if not hits:
            continue
        out = convert(raw)
        if out != raw:
            open(path, 'w', encoding='utf-8').write(out)
            print(f'{os.path.relpath(path, ROOT)}: {len(hits)} carets → superscripts')
            changed += 1
    print(f'{changed} files rewritten')
    return changed


def check(verbose=True):
    bad = 0
    targets = list(sources()) + sorted(glob.glob(f'{PACKS}/*/pack.json')) + sorted(glob.glob(f'{WORK}/*/glossary.json'))
    for path in targets:
        raw = open(path, encoding='utf-8').read()
        hits = [m.group(0) for m in CARET.finditer(raw)]
        if hits:
            bad += 1
            if verbose:
                print(f'{os.path.relpath(path, ROOT)}: {len(hits)} e.g. {hits[0]}')
    if verbose:
        print('carets in child-visible text:', f'{bad} files' if bad else 'none')
    return 0 if bad == 0 else 1


def self_test():
    cases = [
        ('3x^2 + 5x + 4', '3x² + 5x + 4'),
        ('10^53', '10⁵³'),
        ('cm^2', 'cm²'),
        ('(5x + 2y)^2', '(5x + 2y)²'),
        ('3^{7}', '3⁷'),
        ('a plain sentence', 'a plain sentence'),
        ('rate 5^ per hour', 'rate 5^ per hour'),
    ]
    ok = 0
    for before, want in cases:
        got = convert(before)
        flag = 'ok' if got == want else 'FAIL'
        ok += got == want
        print(f'  {flag}: {before!r} -> {got!r}' + ('' if got == want else f' (want {want!r})'))
    print(f'{ok}/{len(cases)}')
    return ok == len(cases)


if __name__ == '__main__':
    if '--self-test' in sys.argv:
        sys.exit(0 if self_test() else 1)
    if '--check' in sys.argv:
        sys.exit(check())
    fix()
    check()
