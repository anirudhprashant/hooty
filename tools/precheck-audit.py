#!/usr/bin/env python3
"""The chapter pretest must ask about the chapter's ideas, never its masthead.

Before a chapter's first lesson the engine runs a three-question pretest: it takes
the first three `mcq`/`truefalse` activities of the chapter's challenge
(`public/engine/app.js screenLesson()`, `pool = boss.activities.filter(mcq|truefalse)
.slice(0, 3)`) and shows them under "Three quick questions first, just to see what
you already know. It is fine not to know yet!" — ungraded, no XP, no review card.
The chapter challenge at the end asks the same questions, and the learner screen
reports the before/after growth.

A "who wrote this poem?" question breaks that measure: before the chapter it can
only be guessed (the author is printed in a later lesson's masthead), and after the
chapter it is memory trivia — so the growth line says nothing about whether Hooty
taught the chapter. The same goes for a work's title, a collection, a birth year.
Those questions belong in the challenge; they must not be part of the pretest.

  python3 tools/precheck-audit.py                  # measure every pack; exit 1 if a pretest is trivia
  python3 tools/precheck-audit.py --book hindi-g6  # one book
  python3 tools/precheck-audit.py --json /tmp/precheck.json
  python3 tools/precheck-audit.py --apply          # reorder the boss sources, print what moved

`--apply` writes `work/<slug>/chNN/ship/boss.json` (and `lessons/boss.json` when it
carries the same activity ids). Only the order of `mcq`/`truefalse` activities
changes: the first three graded questions become the first three that are about the
chapter's own text, and the masthead ones move to the end of the challenge. Every
other activity keeps its place. Rebuild the book with
`SPARKLE_SUBJECT=<pack> python3 tools/assemble-pack.py` afterwards; this tool edits
sources, never `public/content/packs/**`.

Masthead patterns are deliberately narrow. Calibration on the catalogue (3 Dec): a
broad read of `लेखक|author|poet` flagged 25 pretest questions and most were
comprehension — "लेखक के अनुसार सभ्यता क्या है?", "In the author's childhood, anyone
wearing a half pant…", "The poet sees a brown roof above him." Only a question about
who the author is, what a work is called, or a date/collection from their life is
masthead; `लेखक` as the narrator of the chapter stays. Anything the patterns cannot
see goes in `work/qa/precheck-overrides.json` as {"<book>/<activity-id>": "why"},
keyed that way because boss ids repeat in every book (`ch6-boss-a2`).
"""
import argparse
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(HERE)

GRADED_POOL = ('mcq', 'truefalse')
OVERRIDES = 'work/qa/precheck-overrides.json'

MASTHEAD = [
    # "who is the poet of this poem", "this lesson was written by…"
    re.compile(r'(?:इस|उस)?\s*(?:कविता|पाठ|कहानी|गीत|रचना|निबंध|आत्मकथा|दोहा|एकांकी)\s*(?:के|की|का)\s*(?:लेखक|रचयिता|रचनाकार|कवि|कवयित्री)'),
    re.compile(r'(?:लेखक|रचयिता|रचनाकार|कवि|कवयित्री)\s*(?:कौन|किस नाम)'),
    re.compile(r'किसने\s*(?:लिखा|लिखी|रचा|रची)'),
    re.compile(r'किस\s*(?:लेखक|कवि|रचनाकार)\s*ने\s*(?:लिखा|लिखी|रचा|रची)'),
    # the work's own name, the author's autobiography
    re.compile(r'(?:रचना|कृति|आत्मकथा|पुस्तक|किताब)\s*(?:का|की)\s*नाम'),
    # the author's bibliography: collections, "his works", "which book is not his", "his most famous play"
    re.compile(r'(?:रचनाओं|रचनाएँ|रचनाएं|कृतियों|कृतियाँ|संग्रह|संकलन|काव्य संग्रह)'),
    re.compile(r'(?:का|की)\s*(?:सबसे\s*)?(?:मशहूर|प्रसिद्ध|लोकप्रिय|चर्चित)\s*(?:नाटक|उपन्यास|कहानी|रचना|कविता|पुस्तक|किताब)'),
    re.compile(r'\bwho\s+(?:wrote|is\s+the\s+(?:author|poet|writer)|was\s+the\s+(?:author|poet|writer))\b', re.I),
    re.compile(r'\b(?:author|poet|writer)\s+of\s+(?:this|the)\s+(?:poem|story|book|novel|chapter)\b', re.I),
    re.compile(r'\bname\s+of\s+the\s+(?:poem|story|book|novel|autobiography|chapter)\b', re.I),
    re.compile(r'\b(?:collection|collections)\s+of\s+(?:poems|stories)\b', re.I),
]


def overrides():
    if not os.path.exists(OVERRIDES):
        return {}
    return json.load(open(OVERRIDES, encoding='utf-8'))


def is_masthead(activity, book=None, ov=None):
    if ov is None:
        ov = overrides()
    aid = activity.get('id') or ''
    if book and f'{book}/{aid}' in ov:
        return True
    text = activity.get('prompt') or activity.get('title') or ''
    return any(p.search(text) for p in MASTHEAD)


def subjects():
    return json.load(open('tools/subjects.json', encoding='utf-8'))


def work_dir(pack_slug):
    """pack slug -> work/<slug> for the book (pack ids are not always the work slug)."""
    for _k, v in subjects().items():
        if v.get('pack') == pack_slug:
            return v.get('work') or f'work/{pack_slug}'
    return f'work/{pack_slug}'


def chapter_number(chapter_id):
    m = re.match(r'ch(\d+)', chapter_id or '')
    return int(m.group(1)) if m else None


def pool_of(boss):
    return [a for a in (boss.get('activities') or []) if a.get('type') in GRADED_POOL]


def reorder(boss, book, ov):
    """Every chapter-text question first (in its original order), then the masthead ones."""
    acts = list(boss.get('activities') or [])
    slots = [i for i, a in enumerate(acts) if a.get('type') in GRADED_POOL]
    seq = [acts[i] for i in slots]
    keep = [a for a in seq if not is_masthead(a, book, ov)]
    moved = [a for a in seq if is_masthead(a, book, ov)]
    new_seq = keep + moved
    out = list(acts)
    for i, a in zip(slots, new_seq):
        out[i] = a
    changed = [a.get('id') for a, b in zip(seq, new_seq) if a.get('id') != b.get('id')]
    boss = dict(boss)
    boss['activities'] = out
    return boss, changed


def read_json(path):
    raw = open(path, encoding='utf-8').read()
    return json.loads(raw), raw.endswith('\n')


def write_json(path, obj, newline):
    text = json.dumps(obj, ensure_ascii=False, indent=1)
    if newline:
        text += '\n'
    open(path, 'w', encoding='utf-8').write(text)


def scan(book_filter=None, apply=False, from_packs=False):
    """Measure the pretest a child is served. Sources decide what ships next, so
    they are read by default; `from_packs` reads the built pack a child gets now."""
    ov = overrides()
    findings = []
    for pack_path in sorted(glob.glob('public/content/packs/*/pack.json')):
        slug = os.path.basename(os.path.dirname(pack_path))
        if book_filter and slug != book_filter:
            continue
        pack = json.load(open(pack_path, encoding='utf-8'))
        for unit in pack.get('units', []):
            for chapter in unit.get('chapters', []):
                boss = chapter.get('boss')
                if not boss:
                    continue
                origin = 'pack'
                n = chapter_number(chapter.get('id'))
                src = os.path.join(work_dir(slug), f'ch{n:02d}', 'ship', 'boss.json') if n else None
                if not from_packs and src and os.path.exists(src):
                    boss = json.load(open(src, encoding='utf-8'))
                    origin = 'source'
                pack_pool = pool_of(chapter.get('boss') or {})
                pack_pre = [a.get('prompt') or a.get('title') for a in pack_pool[:3]]
                pool = pool_of(boss)
                pre = pool[:3]
                flags = [a for a in pre if is_masthead(a, slug, ov)]
                if not flags:
                    continue
                keep = [a for a in pool if not is_masthead(a, slug, ov)]
                findings.append({
                    'book': slug,
                    'chapter': chapter.get('id'),
                    'chapterTitle': chapter.get('title'),
                    'origin': origin,
                    'packPretest': pack_pre,
                    'pretest': [p.get('prompt') or p.get('title') for p in pre],
                    'flag': [{'id': f.get('id'), 'prompt': f.get('prompt') or f.get('title')} for f in flags],
                    'repairable': len(keep) >= 3,
                    'pool': len(pool),
                    'keep': len(keep),
                })
    if apply:
        for f in findings:
            if not f['repairable']:
                f['applied'] = False
                f['reason'] = ('fewer than three chapter-text graded questions in the challenge; '
                               'one new idea question has to be written by hand')
                continue
            n = chapter_number(f['chapter'])
            if not n:
                f['applied'] = False
                f['reason'] = 'chapter id carries no number'
                continue
            chdir = os.path.join(work_dir(f['book']), f'ch{n:02d}')
            ship = os.path.join(chdir, 'ship', 'boss.json')
            if not os.path.exists(ship):
                f['applied'] = False
                f['reason'] = f'missing {ship}'
                continue
            boss, newline = read_json(ship)
            before_pool = [a.get('prompt') or a.get('title') for a in pool_of(boss)[:3]]
            boss2, changed = reorder(boss, f['book'], ov)
            after_pool = [a.get('prompt') or a.get('title') for a in pool_of(boss2)[:3]]
            if before_pool == after_pool:
                f['applied'] = False
                f['reason'] = 'source already ordered (pack is stale: rebuild the book)'
                continue
            write_json(ship, boss2, newline)
            # lessons/boss.json is the same boss one stage earlier; keep the mirror in step
            less = os.path.join(chdir, 'lessons', 'boss.json')
            if os.path.exists(less):
                lb, ln = read_json(less)
                ids = [a.get('id') for a in (lb.get('activities') or [])]
                if ids == [a.get('id') for a in (boss.get('activities') or [])]:
                    lb2, _ = reorder(lb, f['book'], ov)
                    write_json(less, lb2, ln)
            f['applied'] = True
            f['changed'] = changed
            f['pretestAfter'] = after_pool
    return findings


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--book', help='one pack slug, e.g. hindi-g6')
    ap.add_argument('--apply', action='store_true', help='reorder the boss sources')
    ap.add_argument('--packs', action='store_true', help='measure the built packs instead of the sources')
    ap.add_argument('--json', help='write the full list here')
    args = ap.parse_args()

    findings = scan(args.book, args.apply, args.packs)
    if args.json:
        json.dump(findings, open(args.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    if not findings:
        where = 'built packs' if args.packs else 'chapter sources'
        print(f'precheck-audit: 0 chapters ask a masthead question in their pretest ({where})')
        return 0

    for f in findings:
        print(f"\n{f['book']} {f['chapter']}  {f['chapterTitle']}  [{f['origin']}]")
        for i, q in enumerate(f['pretest']):
            mark = 'FLAG' if any(q == x['prompt'] for x in f['flag']) else '    '
            print(f'  {mark} pre[{i}] {q}')
        if args.apply:
            if f.get('applied'):
                print(f"  moved: {', '.join(f['changed'])}")
                print(f"  now:  {f['pretestAfter']}")
            else:
                print(f"  NOT APPLIED: {f.get('reason')}")
        elif not f['repairable']:
            print(f"  note: only {f['keep']} chapter-text graded questions — needs one written by hand")

    left = [f for f in findings if args.apply and not f.get('applied')]
    print(f"\nprecheck-audit: {len(findings)} chapters with a masthead question in the pretest"
          + (f", {len(left)} not repaired" if args.apply else ''))
    return 0 if args.apply and not left else 1


if __name__ == '__main__':
    sys.exit(main())
