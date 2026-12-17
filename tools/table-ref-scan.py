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
    python3 tools/table-ref-scan.py --self-test # prove the classifier still sees the harmful shapes

A card is HARMFUL when its prompt/body asks something about a data table or a list, the card
shows no passage on screen, and it carries none of the table's content. The classifier ignores:
  * a physical table (on/at/under the table, the table's corners or length, the table fits,
    "a table has legs"): the word is furniture, not data;
  * multiplication tables ("table of four", "match each table with the table used to make it");
  * values written as words (six plates, eight for Mathematics): counted like digits;
  * a list/table whose contents are enumerated on the card ("the list includes A, B, C and D");
  * a mention that does not point at the table's contents (no "what does the table show",
    "the table gives/records/lists", "table row/column/heading", "the listed ...", "use the
    table to check", ...): the card answers from its own words.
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
PAT = re.compile(r'\bthe table\b(?!\s+of\s+(?:' + _NUM + r'|_{2,}|\.{2,}))|'
                 r'\btable\s+(records|shows|lists|has|gives)\b|'
                 r'\bthe listed\b|recorded\s+(for|in)\s+(its|the)|\btable row\b|\bthe list\b', re.I)
TEXT_KEYS = ('prompt', 'body')

# Number words count as values on the card just like digits ("six plates, three pieces").
# "one" is left out: it is almost always a pronoun ("each one"), not a quantity.
NUMWORDS = set('two three four five six seven eight nine ten eleven twelve thirteen fourteen '
               'fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty '
               'seventy eighty ninety hundred'.split())

# A physical table is furniture or a named object, not a data source. Each phrase is stripped
# before deciding whether the card still mentions a table/list; when nothing is left, the card
# is not about a data table at all.
PHYSICAL = [
    r'\b(?:on|onto|under|at|beside|near|around|along|from|to|across|over|off|into)\s+'
    r'(?:the\s+|a\s+|an\s+|one\s+|his\s+|her\s+|their\s+|its\s+|that\s+|this\s+)?(?:\w+\s+){0,2}tables?\b',
    r"\btables?'?\s+(?:corners?|legs?|length|breadth|width|edges?|surface|top|mat)\b",
    r'\bthe\s+table\s+(?:is|was|fits|goes|passes|will|can|too|are|have)\b',
    r'\b(?:a|the)\s+table\s+has\s+(?:legs?|corners?|hands?)\b',
    r'\bthe table\s*_{2,}',
    r'\btable\s+mat\b',
    r'\b(?:rectangular|square|round|food|snack|long)\s+tables?\b',
    r'\btables?\s+for\s+the\b',
]
MULT = re.compile(r'\bmatch each table\b|'
                  r'\btables? of (?:two|three|four|five|six|seven|eight|nine|ten|\d)\b', re.I)
# A list/table enumerated on the card carries its own content.
ENUM = re.compile(r'\b(?:includes?|are|is|has|contains?|holds|lists?)\b'
                  r'(?:\s+[^.,;]{1,25}){0,6}?(?:,\s*[^.,;]{1,25}){2,}', re.I)
# Asking about a table/list's contents rather than naming it in passing.
POINT = re.compile('|'.join([
    r'what\s+(?:does|do|is|are)\s+(?:the|this)\s+(?:table|list)\b',
    r'what\s+information\s+does\s+the\s+(?:table|list)\b',
    r'what\s+does\s+the\s+list\s+show\b',
    r'\bthe\s+(?:table|list)\s+(?:shows?|records?|lists?|gives?|includes?|contains?|asks?|separates?|pairs?|helps?|uses?|has|needs?)\b',
    r'\bthis\s+(?:table|list)\s+(?:shows?|records?|lists?|gives?|includes?|contains?|asks?|separates?|pairs?|helps?|uses?|has)\b',
    r'(?:table|list)(?:\'s|s\')?\s+(?:two\s+|three\s+|four\s+|five\s+)?(?:rows?|columns?|headings?)',
    r'\b(?:rows?|columns?|headings?|table row|row for)\b',
    r'\bthe listed\b',
    r'\busing\s+(?:the\s+)?(?:listed|table)\b',
    r'\brecorded\s+(?:for|in)\b',
    r'\b(?:from|in|on|according to|based on|look at|check [^.]{0,25}against)\s+(?:the|this)\s+(?:table|list)\b',
    r'\buse\s+the\s+table\b',
    r'\bcan\s+[^.]{0,30}\s+use\s+the\s+table\b',
    r'\bthe\s+(?:table|list)\s+to\s+(?:check|show|see)\b',
    r'\bexplain\s+how\s+the\s+table\b',
]), re.I)


def answers(a):
    out = [str(x) for x in (a.get('answers') or [])]
    opts = a.get('options') or []
    idx = a.get('answer')
    if isinstance(idx, int) and 0 <= idx < len(opts):
        out.append(str(opts[idx]))
    if a.get('result') is not None:
        out.append(str(a['result']))
    return [x.strip().lower() for x in out if x and len(x) < 40]


def _strip_physical(text):
    t = text
    for rx in PHYSICAL:
        t = re.sub(rx, ' ', t, flags=re.I)
    return t


def classify(a):
    text = ' '.join(str(a.get(k) or '') for k in TEXT_KEYS)
    if not text or not PAT.search(text):
        return None
    if a.get('passage') or re.search(r'-x\d+$', str(a.get('id') or '')):
        return 'passage'          # the table is named in a passage the child can read
    low = text.lower()
    carried = any(x in low for x in answers(a))
    if carried:
        return 'carrying'
    toks = re.findall(r'\d+', text) + [w.lower() for w in re.findall(r'[A-Za-z]+', text)
                                       if w.lower() in NUMWORDS]
    if len(toks) >= 2:
        return 'carrying'         # the data is on the card, in digits or in words
    if ENUM.search(text) and not re.search(r'\d', text):
        return 'carrying'         # the list/table is spelled out on the card
    stripped = _strip_physical(text)
    if not re.search(r'\btable|\blist', stripped, re.I):
        return None               # physical table only (furniture), no data reference
    if MULT.search(text):
        return None               # multiplication tables
    if not POINT.search(stripped):
        return None               # names a table/list without asking for its contents
    return 'harmful'


def self_test():
    cases = [
        ({'prompt': 'What does the table show?', 'options': ['Children for each subject']}, 'harmful'),
        ({'prompt': 'Compare a cube and a cone. What belongs in each table row?'}, 'harmful'),
        ({'prompt': 'A perfect number has factors whose sum is twice the number. Using the listed factors of 24, is it perfect?'}, 'harmful'),
        ({'prompt': 'Explain how repeated folding produces the listed thicknesses.'}, 'harmful'),
        ({'prompt': 'The table gives only each group\'s frequency. What is the best reply?'}, 'harmful'),
        ({'prompt': 'What information does the table give?', 'options': ['The TV hours and child numbers']}, 'harmful'),
        ({'prompt': 'The table is made of wood. Which pair fits: "The table ___ made of wood"?'}, None),
        ({'prompt': 'A cat is on the mat. It jumps up onto the table. Where is the cat now?'}, None),
        ({'prompt': 'The table shows eight for Mathematics and six for Languages.'}, 'carrying'),
        ({'prompt': 'A snack table has six plates. Each plate holds three jalebi pieces.'}, 'carrying'),
        ({'prompt': 'The list includes canals, lizards, the main road, trees, a mango grove, and paddy fields.'}, 'carrying'),
        ({'prompt': 'Match each table with the table or tables used to make it.'}, None),
        ({'prompt': 'A data table shows how often each value appears.'}, None),
        ({'prompt': 'Look at the table.', 'passage': 'The table shows the counts.'}, 'passage'),
    ]
    bad = []
    for card, want in cases:
        got = classify(card)
        if got != want:
            bad.append((card.get('prompt'), want, got))
    for prompt, want, got in bad:
        print(f'SELF-TEST FAIL want={want} got={got}: {prompt}')
    print(f'self-test: {len(cases) - len(bad)}/{len(cases)} cases pass')
    return 1 if bad else 0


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
    if '--self-test' in argv:
        return self_test()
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
