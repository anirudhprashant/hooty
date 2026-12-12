#!/usr/bin/env python3
"""Find cards that ask a child to read values off a table or a list the app never draws.

The engine has no table widget and no activity type prints a table beside its prompt, so a card
that says "the table records..." or "the listed groups include..." and carries none of the
values is answerable only with the book open. This scanner separates the harmful ones from the
ones that merely name a table and then give its numbers ("the table shows 8 children for
Mathematics, 6 for Languages..." is fine: the data is on the card).

    python3 tools/table-ref-scan.py             # counts per book, worst lessons
    python3 tools/table-ref-scan.py --list      # every harmful card, id and text
    python3 tools/table-ref-scan.py --book mathematics-g4 --list

A card is HARMFUL when its prompt/body names a table or a list, the card shows no passage on
screen, and it carries fewer than two numbers and none of its own answers. Cards that name a
table and do give the numbers are counted as carrying, not listed.
"""
import json
import glob
import os
import re
import sys

WORK = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/content/packs')
# "the table of four" is a multiplication table, not a data table: it is taught by the card and
# needs nothing drawn, so it is excluded by name.
_NUM = r'(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)'
PAT = re.compile(r'\bthe table\b(?!\s+of\s+(?:' + _NUM + r'|_{2,}|\.{2,}))|\btable\s+(records|shows|lists|has|gives)\b|'
                 r'\bthe listed\b|recorded\s+(for|in)\s+(its|the)|\btable row\b|\bthe list\b', re.I)
TEXT_KEYS = ('prompt', 'body')


def answers(a):
    out = [str(x) for x in (a.get('answers') or [])]
    opts = a.get('options') or []
    idx = a.get('answer')
    if isinstance(idx, int) and 0 <= idx < len(opts):
        out.append(str(opts[idx]))
    if a.get('result') is not None:
        out.append(str(a['result']))
    return [x.strip().lower() for x in out if x and len(x) < 40]


def classify(a):
    text = ' '.join(str(a.get(k) or '') for k in TEXT_KEYS)
    if not text or not PAT.search(text):
        return None
    if a.get('passage') or re.search(r'-x\d+$', str(a.get('id') or '')):
        return 'passage'          # the table is named in a passage the child can read
    low = text.lower()
    nums = set(re.findall(r'\d+', text))
    carried = any(x in low for x in answers(a))
    if carried:
        return 'carrying'
    # A card that gives two addends and asks for their sum is arithmetic, not table reading: its
    # data is on the card. The harmful family is a card that points at a table's contents
    # ("the listed groups include...", "what does the table show", "the table records") and
    # prints none of them.
    pointing = re.search(r'\bthe listed\b|groups include|what does the table (show|record)|'
                         r'recorded for|table\s+(records|lists)\b|table row', text, re.I)
    if not pointing and len(nums) >= 2:
        return 'carrying'
    return 'harmful'


def scan_pack(pack_id):
    path = os.path.join(WORK, pack_id, 'pack.json')
    if not os.path.exists(path):
        return None
    pack = json.load(open(path, encoding='utf-8'))
    out = []
    for unit in pack.get('units') or []:
        for ch in unit.get('chapters') or []:
            for lesson in ch.get('lessons') or []:
                for i, a in enumerate(lesson.get('activities') or []):
                    kind = classify(a)
                    if kind:
                        out.append({'kind': kind, 'lesson': lesson.get('id') or '',
                                    'step': i, 'id': a.get('id'), 'type': a.get('type'),
                                    'text': ' '.join(str(a.get(k) or '') for k in TEXT_KEYS)[:150]})
    return out


def main(argv):
    only = argv[argv.index('--book') + 1] if '--book' in argv else None
    show_all = '--list' in argv
    packs = sorted(os.path.basename(os.path.dirname(p)) for p in glob.glob(os.path.join(WORK, '*', 'pack.json')))
    total = carrying = passage = 0
    per_book, lessons = [], {}
    for pid in packs:
        if only and pid != only:
            continue
        hits = scan_pack(pid) or []
        bad = [h for h in hits if h['kind'] == 'harmful']
        carrying += sum(1 for h in hits if h['kind'] == 'carrying')
        passage += sum(1 for h in hits if h['kind'] == 'passage')
        if not bad:
            continue
        total += len(bad)
        per_book.append((len(bad), pid, len({h['lesson'] for h in bad})))
        for h in bad:
            lessons.setdefault(h['lesson'], []).append(h)
    per_book.sort(reverse=True)
    print(f'harmful cards (name a table/list and carry no values): {total} in {len(per_book)} books, '
          f'{len(lessons)} lessons')
    print(f'named but carrying the numbers: {carrying}; named inside an on-screen passage: {passage}')
    print('\nper book (harmful cards / lessons):')
    for n, pid, nl in per_book:
        print(f'  {pid:24s} {n:3d} / {nl:3d}')
    print('\nworst lessons:')
    for lid, hs in sorted(lessons.items(), key=lambda kv: -len(kv[1]))[:12]:
        print(f'  {lid:34s} {len(hs):2d} cards')
    if show_all:
        print('\nevery harmful card:')
        for lid in sorted(lessons):
            for h in lessons[lid]:
                print(f'  {h["id"]} [{h["type"]}] {h["text"]}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
