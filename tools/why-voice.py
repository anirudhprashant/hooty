#!/usr/bin/env python3
"""Take the page out of the wrong-answer lines it leaked into.

`distractor-why.py` writes a good line for a wrong option but it kept writing "…, but the page says X":
430 of the 482 lines it wrote in `the-world-around-us-g3` on 2026-12-07, against 3.7% of the 49,720
per-option lines already on the site. The child is not holding a document to consult; the fact should
stand on its own, the way the rest of the corpus speaks.

This reads every line that names the page/book/text/lesson and asks for the smallest edit that leaves
the fact alone. It never asks for a new fact, so it does not need the lesson body; the checks refuse a
reply that still names the source, changes the word count out of range, or trips the same banned-phrase
list `distractor-why.py` uses.

  python3 tools/why-voice.py the-world-around-us-g3 --dry
  python3 tools/why-voice.py the-world-around-us-g3 --chapter 1 --workers 3
"""
import argparse
import concurrent.futures
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import llm_route  # noqa: E402

META = re.compile(r'\b(the page|the book|the text|the lesson|the passage|the image|the picture)\b', re.I)
BANNED = re.compile(r'not quite|try again|try it again|incorrect|that is wrong|wrong answer|'
                    r'read (the page|the text|the lesson|it) again|you are wrong', re.I)
DEVA = re.compile(r'[\u0900-\u097F]')
SYSTEM = ('You are an experienced primary-school teacher editing the line a child reads after a wrong '
          'answer. You change as little as possible and never add a fact.')


def words(s):
    return len(re.findall(r"[A-Za-z\u0900-\u097F']+", s or ''))


def collect(book, chapter=None):
    files = sorted(glob.glob(f'{ROOT}/work/{book}/ch*/ship/*.json'))
    if chapter:
        files = [f for f in files if re.search(rf'/ch0*{chapter}/', f)]
    todo = []
    for path in files:
        lesson = json.load(open(path))
        hits = []
        for a in lesson.get('activities', []):
            why = a.get('why')
            if not isinstance(why, dict):
                continue
            for option, line in why.items():
                if isinstance(line, str) and META.search(line):
                    hits.append((a.get('id'), option, line))
        if hits:
            todo.append((path, lesson, hits))
    return todo


def prompt_for(items):
    items = [{'n': n, 'line': line} for n, line in items]
    return f"""These are the lines a child reads after choosing a wrong answer on a lesson page. Each one
names where the fact came from ("the page", "the text", "the book"). Rewrite each so the fact stands on
its own, as if the teacher were speaking.

Rules:
- Change the least you can. Delete or reword only the source reference; keep the child's mistake, the
  fact that settles it, and every number and name exactly.
- Do not add a fact, do not explain more, do not speak about the lesson at all.
- One sentence, 6 to 26 words, plain words for a young child.
- Never say not quite, try again, incorrect, wrong answer, or tell the child to read again.

{json.dumps(items, ensure_ascii=False, indent=1)}

Reply with ONLY a JSON object mapping each number to its rewritten line:
{{"1": "...", "2": "..."}}"""


def run_file(path, lesson, hits, hindi, tries=2):
    entry = {'path': path, 'lesson': lesson.get('id'), 'lines': 0, 'refused': []}
    pending = {i: h for i, h in enumerate(hits, 1)}
    for _ in range(tries):
        if not pending:
            break
        items = sorted((i, h[2]) for i, h in pending.items())
        text, _route = llm_route.chat([{'role': 'system', 'content': SYSTEM},
                                       {'role': 'user', 'content': prompt_for(items)}],
                                      max_tokens=4000, temperature=0.2, timeout=300)
        match = re.search(r'\{.*\}', text or '', re.S)
        if not match:
            entry['refused'].append(f'{len(pending)} lines: reply held no JSON')
            continue
        try:
            got = json.loads(match.group(0))
        except Exception as exc:  # noqa: BLE001 - a bad reply is a refusal, not a crash
            entry['refused'].append(f'{len(pending)} lines: not JSON ({exc})')
            continue
        for key in list(pending):
            new = (got.get(str(key)) or '').strip()
            old = pending[key][2]
            bad = []
            if not new:
                bad.append('no line')
            elif META.search(new):
                bad.append('still names the source')
            elif words(new) < 6:
                bad.append('too short')
            elif words(new) > 34 or len(new) > 200:
                bad.append('too long')
            elif BANNED.search(new):
                bad.append('banned phrase')
            elif new.rstrip('. ') == old.rstrip('. '):
                bad.append('unchanged')
            elif hindi and not DEVA.search(new):
                bad.append('not Devanagari')
            elif not hindi and DEVA.search(new):
                bad.append('Devanagari in an English line')
            if bad:
                entry['refused'].append(f'{pending[key][0]}: {bad[0]}')
                continue
            qid, option, _ = pending[key]
            for a in lesson['activities']:
                if a.get('id') == qid and isinstance(a.get('why'), dict):
                    a['why'][option] = new
            entry['lines'] += 1
            del pending[key]
    if entry['lines']:
        json.dump(lesson, open(path, 'w'), ensure_ascii=False, indent=1)
    return entry


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('book')
    ap.add_argument('--chapter', type=int, default=None)
    ap.add_argument('--workers', type=int, default=3)
    ap.add_argument('--dry', action='store_true')
    args = ap.parse_args()
    todo = collect(args.book, args.chapter)
    total = sum(len(h) for _p, _l, h in todo)
    print(f'{args.book}: {len(todo)} lessons, {total} lines name the source'
          f'{" (dry run)" if args.dry else f", {args.workers} workers"}', flush=True)
    if args.dry:
        for path, lesson, hits in todo[:1]:
            for _q, _o, line in hits[:5]:
                print(' -', line)
        if todo: print('\n--- prompt ---\n' + prompt_for(list(enumerate([h[2] for h in todo[0][2]], 1))))
        return 0
    hindi = args.book.startswith('hindi')
    entries = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {pool.submit(run_file, p, l, h, hindi): p for p, l, h in todo}
        for done, fut in enumerate(concurrent.futures.as_completed(futures), 1):
            e = fut.result()
            entries.append(e)
            print(f'{done}/{len(todo)} {os.path.basename(os.path.dirname(os.path.dirname(e["path"])))}: '
                  f'{e["lines"]} rewritten'
                  f'{" refused:%d" % len(e["refused"]) if e["refused"] else ""}', flush=True)
    report = f'{ROOT}/work/qa/why-voice-{args.book}.json'
    json.dump({'book': args.book, 'lessons': len(entries),
               'lines': sum(e['lines'] for e in entries), 'entries': entries},
              open(report, 'w'), ensure_ascii=False, indent=1)
    print(f'\n{sum(e["lines"] for e in entries)} lines rewritten, '
          f'{sum(len(e["refused"]) for e in entries)} refused\nreport: {report}')
    return 0 if not any(e['refused'] for e in entries) else 1


if __name__ == '__main__':
    sys.exit(main())
