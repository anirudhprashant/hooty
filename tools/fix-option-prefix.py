#!/usr/bin/env python3
"""Strip a generator's option label out of child-facing feedback: "Option 2: ..." -> "..."

A reason written for a reviewer, keyed to the option it explains, sometimes ships with the label still
attached. A child then reads "Option 2: An unfair election does not automatically remove constitutional
protection of rights." under a wrong pick. The label names a slot the sheet does not show; the sentence
after it is the reason and reads correctly on its own.

  python3 tools/fix-option-prefix.py --check          # exit 1 if any pack still carries a label
  python3 tools/fix-option-prefix.py --apply          # strip it in every pack
  python3 tools/fix-option-prefix.py --apply --book class6-science

The rewrite is textual (only the four characters of the label are removed), so the rest of the pack —
indentation, key order, every other string — is byte-identical and the diff shows exactly the strings
that changed. The source chapters do not always hold these strings: the 54 found on 3 Dec lived only in
the built packs, so they are repaired there and `--check` keeps them from coming back unnoticed.
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACKS = f'{ROOT}/public/content/packs'
LABEL = re.compile(r'"Option \d+: ')


def packs(only=None):
    paths = sorted(glob.glob(f'{PACKS}/*/pack.json'))
    if only:
        paths = [p for p in paths if p.split('/')[-2] == only]
    return paths


def count(text):
    return len(LABEL.findall(text))


def main():
    args = sys.argv[1:]
    apply = '--apply' in args
    only = args[args.index('--book') + 1] if '--book' in args else None
    total, touched = 0, 0
    for path in packs(only):
        book = path.split('/')[-2]
        text = open(path, encoding='utf-8').read()
        hits = count(text)
        if not hits:
            continue
        total += hits
        touched += 1
        if apply:
            fixed = LABEL.sub('"', text)
            json.loads(fixed)   # refuse to write a pack that no longer parses
            open(path, 'w', encoding='utf-8').write(fixed)
        print(f'  {book}: {hits} labelled {"stripped" if apply else "to strip"}')
    print(f'{"stripped" if apply else "found"}: {total} in {touched} packs')
    if not apply and total:
        sys.exit(1)


if __name__ == '__main__':
    main()
