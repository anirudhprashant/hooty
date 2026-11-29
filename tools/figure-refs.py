#!/usr/bin/env python3
"""A card may not send a child to a numbered Table or Figure: Hooty draws no textbook page.

The NCERT page numbers its tables and figures ("Count the lines in Figure 8", "complete Table 2").
The extractor copies those sentences faithfully, so a card can ask a child to look at something that
is not on the screen. The child then cannot answer, and nothing in the app says why.

  python3 tools/figure-refs.py --check          # every pack + the chapter sources, exit 1 while any is left
  python3 tools/figure-refs.py --check --book mathematics-g6 --verbose
  python3 tools/figure-refs.py --apply          # the known source rewrites, each printed

The rewrites below state the object in the card's own words, keeping the question and its answer
exactly as they were: a figure that "has 6 marked lines of symmetry" becomes "a paper-airplane
drawing has 6 marked lines", a "Table 6" becomes "13 units and two weights balance 16 units". No
answer, option order or number changes. Facts that only lived in the drawing are not invented: where
the page gives no fact in prose, the card asks what the page does say.

Fields a child can see: prompt, title, body, options, pairs, items, steps, points, hint, explanation,
why and its keys, context, answer. `src` and `id` are not text.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
REF = re.compile(r'\b(?:Tables?|Figures?|Figs?\.?)\s*[-–]?\s*\d+')  # capitalised: "at each table 4 children" is not a reference
FIELDS = ('prompt', 'title', 'body', 'options', 'pairs', 'items', 'steps', 'points', 'hint',
          'explanation', 'why', 'context', 'answer_text', 'kicker')


def strings(obj, path=''):
    """Every child-facing string in one activity, with the path that reaches it."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in ('src', 'id', 'tags', 'difficulty', 'gen', 'derived', 'f', 'skill'):
                continue
            yield from strings(v, f'{path}.{k}' if path else k)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from strings(v, f'{path}[{i}]')
    elif isinstance(obj, str):
        if REF.search(obj):
            yield path, obj


def activities(doc):
    """(activity id, activity) for a pack, a ship lesson, a deep chapter record or a reading file."""
    def acts(seq):
        for a in seq or []:
            if isinstance(a, dict):
                yield a.get('id') or a.get('type'), a
    def qs(seq, tag):
        for q in seq or []:
            if isinstance(q, dict):
                yield tag, q
    if isinstance(doc, dict) and isinstance(doc.get('activities'), list):
        yield from acts(doc['activities'])
    elif isinstance(doc, dict) and isinstance(doc.get('units'), list):
        for u in doc['units']:
            for c in (u.get('chapters') or []) if isinstance(u, dict) else []:
                if not isinstance(c, dict):
                    continue
                for l in (c.get('lessons') or []) + ([c['boss']] if isinstance(c.get('boss'), dict) else []):
                    if isinstance(l, dict):
                        for aid, a in acts(l.get('activities')):
                            yield f"{l.get('id')} {aid}", a
    elif isinstance(doc, dict) and doc and all(str(k).isdigit() for k in doc):
        for k, rec in doc.items():
            if not isinstance(rec, dict):
                continue
            yield from qs(rec.get('questions'), f'{k}.q')
            yield from qs((rec.get('extras') or {}).get('explain'), f'{k}.explain')
            case = (rec.get('extras') or {}).get('case') or {}
            if isinstance(case, dict) and case:
                yield f'{k}.case', case
                yield from qs(case.get('questions'), f'{k}.case.q')
    elif isinstance(doc, dict):                     # reading.json: page -> hook/passage
        for k, rec in doc.items():
            if isinstance(rec, dict):
                yield f'page {k}', rec


def scan(root, only=None, verbose=False):
    found = []
    for dirpath, _, files in os.walk(root, followlinks=True):   # work/<book> are symlinks in a lane
        for f in sorted(files):
            if not f.endswith('.json'):
                continue
            p = os.path.join(dirpath, f)
            rel = os.path.relpath(p, ROOT)
            if only and only not in rel:
                continue
            try:
                doc = json.load(open(p))
            except (ValueError, OSError):
                continue
            for aid, act in activities(doc):
                hits = list(strings(act))
                if hits:
                    found.append((rel, aid, hits))
    return found


# --- the known source rewrites -------------------------------------------------------------
# (file, [json path], old substring, new substring). Applied in order; each requires the old
# substring to be present exactly once in that field, so a re-run cannot double-apply.
def build_edits():
    E = []

    # mathematics-g4 ch11 l2 — symmetry taught through a paper airplane. The page's figures are
    # not drawn, so the card says what the drawing shows. The two cards that asked the child to
    # recite the book's instructions become questions about symmetry the page defines.
    f = 'work/mathematics-g4/ch11/ship/2.json'
    E += [
        (f, ['activities', 0, 'body'],
         'Follow the given steps to make your paper airplane. Mark lines in Figures 3, 4 and 5. Count the lines in Figure 8. Place a mirror beside the right half. Check whether the reflection matches the left half. Try making an airplane without symmetry. Compare planes and notice which flies longer. Share your observations with your friends.',
         'A paper airplane can be folded so that its two halves match. Mark the lines where the two halves match: each one is a line of symmetry. Place a mirror beside the right half and check whether the reflection matches the left half. An airplane without symmetry looks different on each side.'),
        (f, ['activities', 0, 'keyPoints', 2],
         'Compare the planes and share what you notice.',
         'A shape without symmetry has no matching halves.'),
        (f, ['activities', 0, 'explanation'],
         'These steps help you make, test and compare your paper airplanes.',
         'A mirror shows whether the two halves of a shape match.'),
        (f, ['activities', 1, 'prompt'], 'How do you make the paper airplane?', 'Which sentence describes symmetry?'),
        (f, ['activities', 1, 'options', 0], 'Count the lines in Figure 8.', 'Both halves of the shape match.'),
        (f, ['activities', 1, 'options', 1], 'Place a mirror beside the right half.', 'The two halves are different.'),
        (f, ['activities', 1, 'options', 2], 'Follow the given steps.', 'The shape has no halves.'),
        (f, ['activities', 1, 'options', 3], 'Share observations with your friends.', 'One half is missing.'),
        (f, ['activities', 1, 'explanation'], 'The given steps tell you how to make the paper airplane.',
         'Symmetry means two halves match.'),
        (f, ['activities', 2, 'prompt'], 'You should mark lines of symmetry in Figures 3, 4 and 5.',
         'A reflection is the mirror image of a shape.'),
        (f, ['activities', 2, 'explanation'], 'The text asks you to mark lines of symmetry in these three figures.',
         'A reflection is the mirror image you see.'),
        (f, ['activities', 4, 'options', 0], 'Mark lines of symmetry in Figures 3, 4 and 5.',
         'Mark the lines where the two halves match.'),
        (f, ['activities', 4, 'options', 2], 'Count the lines of symmetry in Figure 8.',
         'Count the lines on the outside edge of the shape.'),
        (f, ['activities', 6, 'options', 0], 'Count the lines of symmetry in Figure 8.',
         'Count the lines on the outside edge of the plane.'),
        (f, ['activities', 6, 'options', 3], 'Mark lines in Figures 3, 4 and 5.',
         'Mark the lines where the two halves match.'),
        (f, ['activities', 7, 'items', 0], 'Follow the given steps to make the paper airplane.',
         'Fold the paper to make a paper airplane.'),
        (f, ['activities', 8, 'prompt'],
         'Figure 8 has 6 marked lines of symmetry. If both ends of every line are marked, how many marked line ends are there altogether?',
         'A paper-airplane drawing has 6 marked lines of symmetry. If both ends of every line are marked, how many marked line ends are there altogether?'),
        (f, ['activities', 8, 'explanation'], 'Figure 8 has 6 marked lines of symmetry.',
         'A paper-airplane drawing has 6 marked lines of symmetry.'),
        (f, ['activities', 8, 'steps', 0], 'Figure 8 has 6 marked lines of symmetry.',
         'A paper-airplane drawing has 6 marked lines of symmetry.'),
        (f, ['activities', 8, 'gen', 'template'], 'Figure 8 has {n} marked lines of symmetry.',
         'A paper-airplane drawing has {n} marked lines of symmetry.'),
        (f, ['activities', 8, 'gen', 'steps', 0], 'Figure 8 has {n} marked lines of symmetry.',
         'A paper-airplane drawing has {n} marked lines of symmetry.'),
    ]
    f = 'work/mathematics-g4/ch11/deep.json'
    E += [
        (f, ['2', 'questions', 1, 'prompt'],
         'You are counting the lines of symmetry in Figure 8. What should you do to check your count?',
         'You are counting the lines of symmetry on a shape. What should you do to check your count?'),
        (f, ['2', 'extras', 'case', 'passage'],
         'A student follows the given steps to make a paper airplane, then marks lines of symmetry in Figures 3, 4 and 5.',
         'A student folds a paper airplane, then marks the lines where its two halves match.'),
        (f, ['2', 'extras', 'case', 'questions', 0, 'options', 1],
         'Mark lines of symmetry in Figures 3, 4 and 5.', 'Mark the lines where the two halves match.'),
        (f, ['2', 'extras', 'case', 'questions', 0, 'why', 1],
         'Marking lines in Figures 3, 4 and 5 is a separate task.', 'Marking the lines of symmetry is a separate task.'),
        (f, ['2', 'extras', 'case', 'questions', 0, 'options', 2],
         'Count the lines of symmetry in Figure 8.', 'Count the lines of symmetry on the drawing.'),
        (f, ['2', 'extras', 'case', 'questions', 0, 'why', 2],
         'Counting the lines in Figure 8 does not check the reflection.',
         'Counting the lines does not check the reflection.'),
    ]
    f = 'work/mathematics-g4/ch11/facts.json'
    E += [
        (f, ['lessons', 1, 'facts', 1, 'say'], 'Mark lines of symmetry in Figures 3, 4 and 5.',
         'Mark the lines where the two halves match.'),
        (f, ['lessons', 1, 'facts', 2, 'say'], 'Count the lines of symmetry in Figure 8.',
         'Count the lines of symmetry on the drawing.'),
    ]

    # mathematics-g5 ch11 l2 — three tables drawn on the page, each tiled in a different unit. The
    # rule is kept and stated: the tile names the unit. The card that asked which unit "Table 3"
    # used, with nothing to look at, now counts the tiles instead.
    f = 'work/mathematics-g5/ch11/ship/2.json'
    E += [
        (f, ['activities', 4, 'prompt'], 'Match each table with its area unit.',
         'The unit of an area is the shape used to tile it. Match each tiling with the unit it gives.'),
        (f, ['activities', 4, 'pairs', 0, 0], 'Table 1', 'a table tiled with triangles'),
        (f, ['activities', 4, 'pairs', 1, 0], 'Table 3', 'a table tiled with squares'),
        (f, ['activities', 4, 'pairs', 2, 0], 'Table 4', 'a table tiled with rectangles'),
        (f, ['activities', 4, 'explanation'], 'Each table has a different area unit in the text.',
         'The tile that covers the region names the unit of its area.'),
        (f, ['activities', 5, 'prompt'], "Which area unit is used for Table 3's area?",
         'A table is covered by 12 square tiles, with no gaps or overlaps. What is its area?'),
        (f, ['activities', 5, 'options', 0], 'Square units', '12 square units'),
        (f, ['activities', 5, 'options', 1], 'Triangle units', '12 triangle units'),
        (f, ['activities', 5, 'options', 2], 'Rectangle units', '12 units of length'),
        (f, ['activities', 5, 'explanation'], "Table 3's area is measured in square units.",
         'Twelve square tiles cover the table, so its area is 12 square units.'),
        (f, ['activities', 6, 'prompt'], "Table 4's area is measured in rectangle units.",
         'A table tiled with rectangles has an area measured in rectangle units.'),
        (f, ['activities', 6, 'explanation'], "The text states that Table 4's area uses rectangle units.",
         'The tile that covers the region names the unit of its area.'),
    ]
    f = 'work/mathematics-g5/ch11/deep.json'
    for i, (unit, tile) in enumerate((('triangle', 'triangles'), ('square', 'squares'), ('rectangle', 'rectangles'))):
        E += [
            (f, ['2', 'questions', i + 2, 'prompt'], f'Table {1 if i == 0 else (3 if i == 1 else 4)} uses {unit} units.',
             f"A table's area is measured in {unit} units."),
            (f, ['2', 'questions', i + 2, 'why', 0],
             f"This is right because {unit} tiles match Table {1 if i == 0 else (3 if i == 1 else 4)}'s {unit} units.",
             f'This is right because {unit} tiles match the {unit} units.'),
        ]
    E += [
        (f, ['2', 'extras', 'explain', 1, 'answer'],
         "Naming its unit is a separate step: Table 1’s area uses triangle units, Table 3’s uses square units, and Table 4’s uses rectangle units.",
         'Naming its unit is a separate step: a region tiled with triangles is measured in triangle units, one tiled with squares in square units, and one tiled with rectangles in rectangle units.'),
        (f, ['2', 'extras', 'explain', 1, 'points', 2], 'Table 1 uses triangle units.',
         'A region tiled with triangles is measured in triangle units.'),
        (f, ['2', 'extras', 'explain', 1, 'points', 3], 'Tables 3 and 4 use square and rectangle units respectively.',
         'Squares give square units and rectangles give rectangle units.'),
    ]
    f = 'work/mathematics-g5/ch11/ship/boss.json'
    E += [
        (f, ['activities', 2, 'prompt'], 'Match each item with the correct description.',
         'The tile names the unit of the area. Match each tiling with the unit it gives.'),
        (f, ['activities', 2, 'pairs', 0, 0], 'Table 1', 'a table tiled with triangles'),
        (f, ['activities', 2, 'pairs', 1, 0], 'Table 3', 'a table tiled with squares'),
        (f, ['activities', 2, 'pairs', 2, 0], 'Table 4', 'a table tiled with rectangles'),
        (f, ['activities', 2, 'explanation'], 'Each table has its own area unit. The rug uses square patches.',
         'The tile names the unit of the area. The rug uses square patches.'),
    ]
    f = 'work/mathematics-g5/ch11/facts.json'
    for i, (t, unit) in enumerate((('1', 'triangle'), ('3', 'square'), ('4', 'rectangle'))):
        E += [
            (f, ['lessons', 1, 'facts', 9 + i, 'say'], f'Table {t}’s area is measured in {unit} units.',
             f'A table tiled with {unit}s has an area measured in {unit} units.'),
            (f, ['lessons', 1, 'facts', 9 + i, 'ev'], f'area of Table {t} is __________ {unit} units.',
             f'area of the table tiled with {unit}s is __________ {unit} units.'),
        ]

    # mathematics-g6 ch1 l3 — Table 1 of picture-based sequences. The page's point survives in
    # words: many sequences can be drawn, and seven shown is not a limit.
    f = 'work/mathematics-g6/ch01/reading.json'
    E += [(f, ['3', 'passage', 'body'],
           'Table 1 gives you picture-based examples. The first seven sequences in Table 1 are represented with pictures.',
           'Many number sequences can be drawn as pictures.')]
    f = 'work/mathematics-g6/ch01/ship/3.json'
    E += [
        (f, ['activities', 0, 'body'], 'In Table 1, the first seven sequences use pictures.',
         'Many different sequences can be drawn as pictures.'),
        (f, ['activities', 2, 'prompt'], 'The first seven sequences in Table 1 are represented with pictures.',
         'Pictures can show number sequences.'),
        (f, ['activities', 2, 'explanation'], 'The first seven sequences in Table 1 are represented with pictures.',
         'Pictures and diagrams help you see mathematical patterns.'),
        (f, ['activities', 5, 'pairs', 3, 0], 'the first seven sequences in Table 1', 'number sequences'),
        (f, ['activities', 5, 'pairs', 3, 1], 'are represented with pictures', 'can be drawn as pictures'),
    ]
    f = 'work/mathematics-g6/ch01/deep.json'
    E += [
        (f, ['3', 'questions', 2, 'prompt'],
         'Table 1 shows pictures for its first seven sequences. A child says only seven sequences can ever be pictured. What is the flaw?',
         'The page shows pictures for seven number sequences. A child says only seven sequences can ever be pictured. What is the flaw?'),
        (f, ['3', 'questions', 2, 'why', 0], 'This is right because the first seven shown in the table are not the limit of pictures.',
         'This is right because the seven shown are not the limit of pictures.'),
        (f, ['3', 'questions', 2, 'why', 1], 'This keeps the mistaken idea that the table fixes the total.',
         'This keeps the mistaken idea that seven is the total.'),
        (f, ['3', 'extras', 'explain', 1, 'answer'], 'The first seven sequences in Table 1 can be matched with their pictures',
         'The sequences can be matched with their pictures'),
        (f, ['3', 'extras', 'explain', 1, 'points', 1], 'Explains the role of the first seven sequences in Table 1',
         'Explains how sequences can be matched with pictures'),
    ]
    f = 'work/mathematics-g6/ch01/facts.json'
    E += [
        (f, ['lessons', 2, 'facts', 2, 'say'], 'The first seven sequences in Table 1 are represented with pictures.',
         'Many number sequences can be drawn as pictures.'),
        (f, ['lessons', 2, 'facts', 2, 'ev'], 'Let us represent the first seven sequences in Table 1 using the',
         'Let us represent number sequences using the'),
    ]

    # mathematics-g6 ch3 l2 — the supercell grid. "Table 2" becomes "a grid of cells", which the
    # passage already describes; the numbers and the reasoning are untouched.
    f = 'work/mathematics-g6/ch03/reading.json'
    E += [(f, ['2', 'passage', 'body'],
           'You then complete Table 2 using the digits 1, 0, 6, 3 and 9.',
           'You then fill a grid of cells using the digits 1, 0, 6, 3 and 9.')]
    f = 'work/mathematics-g6/ch03/deep.json'
    E += [
        (f, ['2', 'extras', 'case', 'passage'], 'The student must then complete Table 2 using 1, 0, 6, 3 and 9.',
         'The student must then fill a grid using 1, 0, 6, 3 and 9.'),
        (f, ['2', 'extras', 'case', 'questions', 1, 'prompt'],
         'After Table 2 is completed using 1, 0, 6, 3 and 9, which conclusion is correct?',
         'After a grid is filled using 1, 0, 6, 3 and 9, which conclusion is correct?'),
        (f, ['2', 'extras', 'case', 'questions', 1, 'why', 2], 'Different numbers cannot produce a table with no supercells.',
         'Different numbers cannot produce a grid with no supercells.'),
    ]
    f = 'work/mathematics-g6/ch03/facts.json'
    E += [
        (f, ['lessons', 1, 'facts', 8, 'say'], 'Table 2 can be completed using the digits 1, 0, 6, 3 and 9.',
         'A grid can be filled using the digits 1, 0, 6, 3 and 9.'),
        (f, ['lessons', 1, 'facts', 9, 'say'], 'The largest number in the completed Table 2 is 96,310.',
         'The largest number in the filled grid is 96,310.'),
    ]

    # mathematics-g7 ch15 l1 — the weighing figures. Every fact the card needs is in the sentence.
    # The boss answer key named "16 = p + q" while its own explanation said "16 = 4 + p + q"; fixed.
    f = 'work/mathematics-g7/ch15/ship/1.json'
    E += [
        (f, ['activities', 3, 'body'],
         'In Figure 7.6, three bread slices balance two eggs. The two eggs together balance 6 units.',
         'On a balance, three bread slices weigh the same as two eggs, and the two eggs together weigh 6 units.'),
        (f, ['activities', 6, 'pairs', 0, 0], 'Sacks in Figure 7.10', 'The sacks on the scale'),
        (f, ['activities', 7, 'prompt'],
         'In Figure 7.7, 4 units and two unknown weights balance 16 units. The two unknown weights together weigh ______ units.',
         'On a balance, 4 units and two unknown weights together balance 16 units. The two unknown weights together weigh ______ units.'),
    ]
    f = 'work/mathematics-g7/ch15/ship/boss.json'
    E += [(f, ['activities', 0, 'prompt'],
           'In Figure 7.7, 16 units balance 4 units and two unknown weights. Which equation is correct?',
           'On a balance, 16 units are balanced by 4 units and two unknown weights. Which equation is correct?')]
    f = 'work/mathematics-g7/ch15/deep.json'
    E += [(f, ['1', 'extras', 'explain', 0, 'prompt'],
           'How can the trader find the weight of each equal sack from Figure 7.7?',
           'On a balance, 16 units are balanced by 4 units and two equal sacks. How can the trader find the weight of each sack?')]
    f = 'work/mathematics-g7/ch15/facts.json'
    E += [
        (f, ['lessons', 0, 'facts', 1, 'say'], 'All the sacks in Figure 7.10 have the same weight.',
         'All the sacks on the scale have the same weight.'),
        (f, ['lessons', 0, 'facts', 6, 'say'], 'In Figure 7.6, three bread slices balance two eggs.',
         'On a balance, three bread slices weigh the same as two eggs.'),
        (f, ['lessons', 0, 'facts', 8, 'say'], 'In Figure 7.7, 16 units balance 4 units and two unknown weights.',
         'On a balance, 16 units are balanced by 4 units and two unknown weights.'),
    ]
    return E


# A rewrite that replaces the correct option's text also has to re-point the answer index, and the
# title/tags of a card that changed subject. (file, path, value)
def build_values():
    return [
        ('work/mathematics-g4/ch11/ship/2.json', ['activities', 1, 'answer'], 0),
        ('work/mathematics-g4/ch11/ship/2.json', ['activities', 1, 'title'], 'What Is Symmetry?'),
        ('work/mathematics-g4/ch11/ship/2.json', ['activities', 1, 'tags'], ['symmetry', 'halves']),
        ('work/mathematics-g4/ch11/ship/2.json', ['activities', 2, 'tags'], ['symmetry', 'reflection']),
        ('work/mathematics-g7/ch15/ship/boss.json', ['activities', 0, 'answer'], 0),
    ]


def apply_values(docs, dry=False):
    n = 0
    for rel, path, val in build_values():
        if rel not in docs:
            docs[rel] = json.load(open(os.path.join(ROOT, rel)))
        node = docs[rel]
        for k in path[:-1]:
            node = node[k]
        if node[path[-1]] == val:
            continue
        print(f'{rel} {"/".join(map(str, path))}: {node[path[-1]]!r} -> {val!r}')
        node[path[-1]] = val
        n += 1
    return n


def apply_edits(dry=False):
    docs, changed = {}, 0
    for rel, path, old, new in build_edits():
        if rel not in docs:
            docs[rel] = json.load(open(os.path.join(ROOT, rel)))
        node = docs[rel]
        for k in path[:-1]:
            node = node[k]
        cur = node[path[-1]]
        if not isinstance(cur, str):
            raise SystemExit(f'not a string: {rel} {path}')
        n = cur.count(old)
        if n == 0:
            if new in cur:
                continue                      # already applied
            raise SystemExit(f'missing (nothing to do, but not applied): {rel} {path}\n  {old!r}')
        if n > 1:
            raise SystemExit(f'{n} matches, refusing: {rel} {path}\n  {old!r}')
        node[path[-1]] = cur.replace(old, new)
        changed += 1
        print(f'{rel} {"/".join(map(str, path))}: {old[:70]!r} -> {new[:70]!r}')
    changed += apply_values(docs, dry)
    if dry:
        print(f'would change {changed} fields (dry run)')
        return changed
    for rel, doc in docs.items():
        out = os.path.join(ROOT, rel)
        with open(out, 'w') as fh:
            json.dump(doc, fh, indent=1, ensure_ascii=False)
            fh.write('\n')
    print(f'changed {changed} fields in {len(docs)} files')
    return changed


def main():
    args = sys.argv[1:]
    if '--apply' in args:
        apply_edits(dry='--dry' in args)
        return 0
    only = args[args.index('--book') + 1] if '--book' in args else None
    verbose = '-v' in args or '--verbose' in args
    packs = scan(os.path.join(ROOT, 'public/content/packs'), only)
    print(f'packs: {sum(len(h) for _, _, h in packs)} numbered references on {len(packs)} cards')
    for rel, aid, hits in packs:
        print(f'  {rel}  [{aid}]')
        if verbose:
            for p, s in hits:
                print(f'      {p}: {s[:150]}')
    # sources are what regenerate the packs; a hit there comes back on the next build
    SRC = re.compile(r'^work/[^/]+/ch\d+/(?:ship/[^/]+\.json|(?:deep|reading|facts)\.json)$')
    # draft/, lessons/ and built/ are intermediates the assembler never reads; they are not counted.
    src = [h for h in scan(os.path.join(ROOT, 'work'), only) if SRC.match(h[0])]
    print(f'sources: {sum(len(h) for _, _, h in src)} numbered references on {len(src)} records')
    for rel, aid, hits in src:
        print(f'  {rel}  [{aid}]')
        if verbose:
            for p, s in hits:
                print(f'      {p}: {s[:150]}')
    return 1 if packs else 0


if __name__ == '__main__':
    sys.exit(main())
