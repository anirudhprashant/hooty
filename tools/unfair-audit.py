#!/usr/bin/env python3
"""Measure and repair the graded questions `unfair()` drops before a child sees them.

`tools/assemble-pack.py` runs every activity through `unfair()` and silently discards whatever it
rejects, printing one `dropping invalid` line in a wall of build output. A rejected graded question
is teaching material that never reaches a child, and nothing else in the repo measures it.

The rules are not copied here: the function is lifted out of `assemble-pack.py` with `ast`, so this
tool cannot drift from the assembler that does the dropping.

  python3 tools/unfair-audit.py                 # every book and chapter, grouped by rule
  python3 tools/unfair-audit.py --json f.json   # the full list
  python3 tools/unfair-audit.py --book hindi-g6
  python3 tools/unfair-audit.py --show          # print prompt, options, answer for each

Repairs are deliberately conservative and per-rule (see `--fix`):
  longest-answer   shorten the answer at a clause boundary, or pad the longest distractor with the
                   page's own words — never invent a fact, never change which option is right.
  prompt-has-answer  replace the second occurrence of the answer in a fillblank prompt with the blank.
  no-blank         append a blank to a fillblank whose prompt forgot one.
  no-single-order  rewrite a dragorder prompt that asks for "logical/broad/detailed" order into the
                   concrete order the card actually has.
"""
import argparse, ast, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_unfair():
    src = (ROOT / 'tools' / 'assemble-pack.py').read_text()
    tree = ast.parse(src)
    fn = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == 'unfair')
    ns = {'re': re}
    exec(compile(ast.Module(body=[fn], type_ignores=[]), '<unfair>', 'exec'), ns)
    return ns['unfair']


FIXABLE = {'answer is the longest by far', 'prompt contains the answer', 'no blank', 'no single order'}
GRADED_NON = {'concept', 'hook', 'passage', 'media', 'worked', 'explore', 'explain'}


def activities(book_dir):
    """Every source activity a build reads for this book, with where it came from."""
    for p in sorted(book_dir.glob('ch*/ship/*.json')) + sorted(book_dir.glob('ch*/lessons/*.json')):
        try:
            d = json.loads(p.read_text())
        except Exception:
            continue
        acts = d if isinstance(d, list) else (d.get('activities') or [])
        boss = 'boss' in p.name
        for a in acts:
            if isinstance(a, dict) and a.get('type'):
                yield p, boss, a


def scan(books=None):
    unfair = load_unfair()
    rows = []
    for book_dir in sorted((ROOT / 'work').glob('*/ch*')):
        book_dir = book_dir.parent
    seen_books = set()
    for bd in sorted((ROOT / 'work').iterdir()):
        if not bd.is_dir() or not (bd / 'ch01').exists():
            continue
        if books and bd.name not in books:
            continue
        for p, boss, a in activities(bd):
            if a['type'] in GRADED_NON:
                continue
            why = unfair(a)
            if why:
                rows.append({'book': bd.name, 'file': str(p.relative_to(ROOT)), 'boss': boss,
                             'id': a.get('id'), 'type': a['type'], 'why': why,
                             'prompt': a.get('prompt') or '', 'options': a.get('options') or [],
                             'answer': a.get('answer'), 'answers': a.get('answers') or []})
    return rows


def apply_fixes(path):
    """Write a patch into every copy of the activity, then prove it passes the assembler's own rule."""
    unfair = load_unfair()
    groups = json.loads(path.read_text())
    fixes = [f for g in groups.values() for f in g]
    applied, failed = 0, []
    for f in fixes:
        bd = ROOT / 'work' / f['book']
        hit = 0
        for p in sorted(bd.glob('ch*/ship/*.json')) + sorted(bd.glob('ch*/lessons/*.json')):
            try:
                d = json.loads(p.read_text())
            except Exception:
                continue
            acts = d if isinstance(d, list) else (d.get('activities') or [])
            changed = False
            for act in acts:
                # An id is unique inside a lesson but a book's work dir keeps older copies (draft/,
                # lessons/, ship/). When the copies disagree on type (one truefalse, one mcq), a fix
                # meant for the mcq must not overwrite the truefalse card: name the type in the fix.
                if not isinstance(act, dict) or act.get('id') != f['id']:
                    continue
                if f.get('type') and act.get('type') != f['type']:
                    continue
                if f.get('file') and str(p.relative_to(ROOT)) != f['file']:
                    continue
                old_opts = list(act.get('options') or [])
                old_why = act.get('why') if isinstance(act.get('why'), dict) else None
                act.update(f['set'])
                if old_why is not None and 'options' in f['set']:
                    # `why` is keyed by the option's text, so replacing an option orphans its feedback.
                    # Re-key by position: a distractor that was lengthened keeps the line it had.
                    new_opts = act.get('options') or []
                    new_why = {}
                    for k, o in enumerate(new_opts):
                        if o in old_why:
                            new_why[o] = old_why[o]
                        elif k < len(old_opts) and old_opts[k] in old_why:
                            new_why[o] = old_why[old_opts[k]]
                    if new_why:
                        act['why'] = new_why
                    else:
                        act.pop('why', None)
                why = unfair(act)
                if why:
                    failed.append((f['book'], f['id'], why))
                changed = True
                hit += 1
            if changed:
                if isinstance(d, list):
                    p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
                else:
                    d['activities'] = acts
                    p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
        if not hit:
            failed.append((f['book'], f['id'], 'id not found'))
        applied += 1
    print(f"applied {applied} fixes, {len(failed)} problems")
    for b, i, w in failed:
        print(f"  STILL UNFAIR  {b}  {i}  {w}")
    return 1 if failed else 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--book')
    ap.add_argument('--json')
    ap.add_argument('--show', action='store_true')
    ap.add_argument('--boss-only', action='store_true')
    ap.add_argument('--apply', metavar='FIXFILE', help='apply a JSON patch of {group: [{book,id,set}]}')
    a = ap.parse_args()
    if a.apply:
        return apply_fixes(Path(a.apply))
    rows = scan([a.book] if a.book else None)
    if a.boss_only:
        rows = [r for r in rows if r['boss']]
    from collections import Counter
    c = Counter(r['why'] for r in rows)
    print(f"{len(rows)} graded questions dropped across {len({r['book'] for r in rows})} books")
    for k, n in c.most_common():
        print(f"  {n:4d}  {k}{'  [fixable]' if k in FIXABLE else ''}")
    if a.show:
        for r in rows:
            print(f"\n{r['book']}  {r['id']}  ({r['why']})\n  Q: {r['prompt']}")
            for i, o in enumerate(r['options']):
                print(f"   {'*' if i == r['answer'] else ' '} {o}")
            if r['answers']:
                print(f"   answers: {r['answers']}")
    if a.json:
        Path(a.json).write_text(json.dumps(rows, ensure_ascii=False, indent=1) + '\n')
    return 0


if __name__ == '__main__':
    sys.exit(main())
