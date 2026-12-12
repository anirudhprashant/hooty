#!/usr/bin/env python3
"""Count the circular answer tail "That is why it is the answer." in the sources and the built packs.

Why: tools/fix-right-why.py turned "This is right because <fact>" into "<fact>. That is why it is
the answer." to stop the sheet telling a child a wrong pick was right (#193). It kept a "reason" word
so the question audit would not flag the card, but the sentence is circular: it restates that the
answer is the answer. The 22:00 verify pass measured 1,514 of them live.

    python3 tools/answer-stub-scan.py              # sources + packs, per book
    python3 tools/answer-stub-scan.py --packs      # only what a child meets (public/content/packs)
    python3 tools/answer-stub-scan.py --book social-science-g7 --list

A card that already carries a reason word (because / so / this means / …) before the tail loses
nothing when the tail goes; a bare one needs the reason written. The split is printed so the repair
can be scoped honestly instead of counted as one number.
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAIL = 'That is why it is the answer.'
REASON = re.compile(r'\b(because|since|so that|this means|that means|which means|this is why|as a result|'
                    r'therefore|leads to|causes|so they|so it|so the|so we|so he|so she|makes it)\b', re.I)
FIELDS = ('explanation', 'why', 'takeaway')


def strings(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in FIELDS:
                yield from strings(v)
            elif isinstance(v, (dict, list)):
                yield from strings(v)
    elif isinstance(o, list):
        for v in o:
            yield from strings(v)
    elif isinstance(o, str):
        yield o


def scan_sources(book=None):
    out = {}
    pats = [f'{ROOT}/work/*/ch*/ship/*.json', f'{ROOT}/work/*/ch*/*.json']
    for pat in pats:
        for f in glob.glob(pat):
            parts = f[len(ROOT) + 6:].split('/')
            b = parts[0]
            if b in ('qa', 'archive', 'compare', 'art', 'draft-ch1', 'plain'):
                continue
            if book and b != book:
                continue
            try:
                d = json.load(open(f))
            except Exception:
                continue
            for s in strings(d):
                n = s.count(TAIL)
                if not n:
                    continue
                bare = sum(1 for _ in re.finditer(re.escape(TAIL), s)
                           if not REASON.search(s.split(TAIL)[0]))
                rec = out.setdefault(b, {'cards': 0, 'bare': 0, 'files': set()})
                rec['cards'] += n
                rec['bare'] += bare
                rec['files'].add(os.path.relpath(f, ROOT))
    return out


def scan_packs(book=None):
    out = {}
    for f in glob.glob(f'{ROOT}/public/content/packs/*/pack.json'):
        b = os.path.basename(os.path.dirname(f))
        if book and b != book:
            continue
        try:
            d = json.load(open(f))
        except Exception:
            continue
        n = bare = 0
        for s in strings(d):
            n += s.count(TAIL)
            if TAIL in s and not REASON.search(s.split(TAIL)[0]):
                bare += 1
        if n:
            out[b] = {'cards': n, 'bare': bare}
    return out


def main():
    args = sys.argv[1:]
    book = args[args.index('--book') + 1] if '--book' in args else None
    listing = '--list' in args
    data = scan_packs(book) if '--packs' in args else scan_sources(book)
    tot = sum(v['cards'] for v in data.values())
    bare = sum(v['bare'] for v in data.values())
    print(f"{len(data)} books, {tot} strings carry the tail, {bare} of them have no reason word before it")
    for b, v in sorted(data.items(), key=lambda kv: -kv[1]['cards']):
        print(f"  {b:26s} {v['cards']:5d}  bare {v['bare']:5d}")
        if listing:
            for f in sorted(v.get('files') or []):
                print(f"      {f}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
