#!/usr/bin/env python3
"""Drawer notation in a maths prompt: `3^2` is what an author types, `3²` is what a child can read.

Defect #246: 24 live prompts printed raw carets (`10^53`, `3x^2 + 5x + 4`) because nothing converted
the authoring form. This tool converts `^<digits>` (and `^-<digits>`) to Unicode superscripts in the
chapter sources that feed the packs (ship/, deep.json, facts.json).

The first pass only caught `^<digits>`, so `2^-6` and `3^(2 × 5)` survived — #246 was reopened. A
parenthesised exponent has no Unicode superscript form, so it has to be rewritten by hand as a
readable expression; `--check` now fails on ANY caret left in the sources or the built packs, with
the line it sits on, so nothing can slip through a second time.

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

SUP = {ord(c): s for c, s in zip('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')}
SUP_MINUS = '\u207b'  # SUPERSCRIPT MINUS
CARET = re.compile(r'\^\{?(-?)(\d+)\}?')
ANY_CARET = re.compile(r'\^')

BOOKS = ['mathematics-g8', 'mathematics-g9', 'mathematics-g10']


def sources():
    """Every chapter source assemble-pack reads. built/, lessons/, draft/ are earlier build artefacts
    and review/*.md is for a human, so none of those belong to the child-visible chain."""
    for book in BOOKS:
        for ch in sorted(glob.glob(f'{WORK}/{book}/ch*')):
            for pat in ('ship/*.json', 'deep.json', 'facts.json'):
                yield from sorted(glob.glob(f'{ch}/{pat}'))


def _sup(m):
    sign, digits = m.group(1), m.group(2)
    return (SUP_MINUS if sign else '') + digits.translate(SUP)


def convert(text):
    # The caret only ever appears inside string values here; a raw-text replace keeps the file's own
    # indentation intact, so the diff is the notation and nothing else.
    return CARET.sub(_sup, text)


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
    """One target list, one rule: no caret anywhere a child can read it. The earlier check used the
    same narrow pattern it converted with, so it could not fail on the carets it had missed."""
    bad = 0
    targets = list(sources()) + [f'{PACKS}/{b}/pack.json' for b in BOOKS] + [f'{WORK}/{b}/glossary.json' for b in BOOKS]
    for path in targets:
        if not os.path.exists(path):
            continue
        lines = open(path, encoding='utf-8').read().splitlines()
        for n, line in enumerate(lines, 1):
            if ANY_CARET.search(line):
                bad += 1
                if verbose:
                    print(f'{os.path.relpath(path, ROOT)}:{n}: {line.strip()[:160]}')
                break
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
        ('2^-6', '2⁻⁶'),
        ('10^-3 and 7^-2', '10⁻³ and 7⁻²'),
        ('a plain sentence', 'a plain sentence'),
        ('rate 5^ per hour', 'rate 5^ per hour'),
    ]
    ok = 0
    for before, want in cases:
        got = convert(before)
        flag = 'ok' if got == want else 'FAIL'
        ok += got == want
        print(f'  {flag}: {before!r} -> {got!r}' + ('' if got == want else f' (want {want!r})'))
    # The checker must see what the converter cannot: a caret before a bracket or a word.
    checker_sees = bool(ANY_CARET.search('3^(2 × 5)')) and bool(ANY_CARET.search('rate 5^ per hour'))
    print(f'  {"ok" if checker_sees else "FAIL"}: --check still fails on unconvertible carets')
    ok += checker_sees
    print(f'{ok}/{len(cases) + 1}')
    return ok == len(cases) + 1


if __name__ == '__main__':
    if '--self-test' in sys.argv:
        sys.exit(0 if self_test() else 1)
    if '--check' in sys.argv:
        sys.exit(check())
    fix()
    check()
