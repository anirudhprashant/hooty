#!/usr/bin/env python3
"""Rewrite every picture credit on disk so the line under the picture is attribution, not a cut file name.

    python3 tools/credit-repair.py --check           # what would change, worst first, writes nothing
    python3 tools/credit-repair.py --apply           # rewrite work/<book>/chNN/images.json in place
    python3 tools/credit-repair.py --apply --book english-g1

Before: "Marines teach English to Okinawa students through song, play during ne by Lance Cpl. Diamond Peden,
Public domain, via Wikimedia Commons" — a Commons file name cut inside a word by `[:70]`.
After:  "Lance Cpl. Diamond Peden, Public domain, via Wikimedia Commons" — the attribution, two lines at
1rem on a phone, with the work's own title kept in `credit.title` for the grown-ups' page.

Pictures that Hooty drew itself ("Diagram drawn for Hooty…", no url) are left alone. Re-run it as often as
you like: it is idempotent, and a credit already in the new shape comes back unchanged.
"""
import argparse, glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import credits as C

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = f'{ROOT}/work'


def entries(book=''):
    for f in sorted(glob.glob(f'{WORK}/{"*" if not book else book}/ch*/images.json')):
        yield f


def repair(f, apply=False):
    data = json.load(open(f))
    changed = []
    for key, val in data.items():
        if not isinstance(val, dict):
            continue
        credit = val.get('credit')
        if not credit or not (credit.get('url') or credit.get('creator')):
            continue                     # drawn for Hooty: no attribution to rebuild
        if C._squash(credit.get('text') or '').startswith('Diagram drawn'):
            continue
        new = C.normalise(credit)
        keep = {k: v for k, v in credit.items() if k not in ('text', 'creator', 'license', 'title')}
        keep['text'], keep['creator'], keep['license'] = new['text'], new['creator'], new['license']
        if new.get('title'):
            keep['title'] = new['title']
        if keep != credit:
            changed.append((key, credit.get('text', ''), keep['text'], len(credit.get('text', '')), len(keep['text'])))
            data[key]['credit'] = keep
    if apply and changed:
        tmp = f + '.tmp'
        json.dump(data, open(tmp, 'w'), indent=1, ensure_ascii=False)
        os.replace(tmp, f)
    return changed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--book', default='')
    ap.add_argument('--show', type=int, default=12)
    a = ap.parse_args()
    if not (a.check or a.apply):
        ap.error('one of --check or --apply')
    files = list(entries(a.book))
    total = short = 0
    worst = []
    by_book = {}
    for f in files:
        for key, before, after, lb, la in repair(f, apply=a.apply):
            total += 1
            if la < lb:
                short += 1
            by_book[f.split('/work/')[1].split('/')[0]] = by_book.get(f.split('/work/')[1].split('/')[0], 0) + 1
            worst.append((lb - la, f.split('/work/')[1], key, before, after))
    worst.sort(reverse=True)
    for d, f, key, before, after in worst[:a.show]:
        print(f'-{d:>3}ch {f} [{key}]\n   before: {before}\n   after:  {after}')
    print(f'\n{"wrote" if a.apply else "would change"}: {total} credits in {len(by_book)} books '
          f'({short} shorter, {total - short} same length); {len(files)} chapter files scanned')
    before_lens = sorted(len(w[3]) for w in worst)
    after_lens = sorted(len(w[4]) for w in worst)
    if before_lens:
        print(f'length before: median {before_lens[len(before_lens)//2]}, max {max(before_lens)}')
        print(f'length after:  median {after_lens[len(after_lens)//2]}, max {max(after_lens)}')
        over = sum(1 for n in after_lens if n > 66)
        print(f'over 66 chars after: {over} of {len(after_lens)}')


if __name__ == '__main__':
    main()
