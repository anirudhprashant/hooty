#!/usr/bin/env python3
"""progress-ledger.py - is the app measurably better than it was?

A pass reports what it changed. That is not the same as the app improving. This records one row per
build with the numbers the audits actually measure, so "better" is a diff and not a claim:

  python3 tools/progress-ledger.py            # the table, with the change since the last row and 7 days ago
  python3 tools/progress-ledger.py --record   # measure now and append a row if this build is new
  python3 tools/progress-ledger.py --record --force

Rows live in work/qa/progress.jsonl, one JSON object per line, keyed by the live build commit. Reading
the audits takes about ten seconds; nothing here writes to the site.
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys
import urllib.request
from collections import Counter
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QA = os.path.join(ROOT, 'work', 'qa')
LEDGER = os.path.join(QA, 'progress.jsonl')
QUESTION_TYPES = ('mcq', 'truefalse', 'fillblank', 'matchpairs', 'dragorder')
SKIP_NET = '--record' in sys.argv and '--offline' in sys.argv


def sh(args, timeout=300):
    return subprocess.run(args, cwd=ROOT, capture_output=True, text=True, timeout=timeout)


def live_build():
    if SKIP_NET:
        return {}
    try:
        req = urllib.request.Request('https://hooty.org/content/build.json',
                                     headers={'User-Agent': 'Mozilla/5.0'})
        return json.load(urllib.request.urlopen(req, timeout=20))
    except Exception:                                    # noqa: BLE001 - a missing build must not stop a row
        return {}


def content_numbers():
    books = chapters = lessons = cards = questions = 0
    for p in sorted(glob.glob(os.path.join(ROOT, 'public', 'content', 'packs', '*', 'pack.json'))):
        try:
            d = json.load(open(p, encoding='utf-8'))
        except (OSError, ValueError):
            continue
        books += 1
        for u in d.get('units', []):
            for ch in u.get('chapters', []):
                chapters += 1
                for ls in ch.get('lessons', []):
                    lessons += 1
                    acts = ls.get('activities') or []
                    cards += len(acts)
                    questions += sum(1 for a in acts if (a.get('type') in QUESTION_TYPES
                                                         or str(a.get('id', '')).endswith(('-a1', '-a2', '-a3',
                                                                                          '-a4', '-a5', '-a6', '-a7',
                                                                                          '-a8', '-a9'))))
    return {'books': books, 'chapters': chapters, 'lessons': lessons, 'cards': cards, 'questions': questions}


def question_numbers():
    tmp = os.path.join('/tmp', 'ledger-questions.json')
    try:
        sh([sys.executable, os.path.join(ROOT, 'tools', 'question-audit.py'), '--json', tmp])
        d = json.load(open(tmp))
    except (OSError, ValueError, subprocess.SubprocessError):
        return {}
    totals = d.get('totals') or {}
    return {'q_faults': sum(totals.values()),
            'q_by_fault': dict(sorted(totals.items(), key=lambda kv: -kv[1])[:4])}


def lesson_numbers():
    try:
        out = sh(['node', os.path.join(ROOT, 'tools', 'lesson-audit.mjs')]).stdout
    except (OSError, subprocess.SubprocessError):
        return {}
    m = re.search(r'lessons with at least one flag:\s*(\d+)\s*of\s*(\d+)', out)
    checks = {name: int(count) for count, name in re.findall(r'^\s+(\d+)\s{2,}([a-z][a-z-]+)\s*$', out, re.M)}
    return {'lesson_flagged': int(m.group(1)) if m else None,
            'lesson_scanned': int(m.group(2)) if m else None,
            'lesson_by_check': checks}


def defect_numbers():
    try:
        items = json.load(open(os.path.join(QA, 'defects.json'), encoding='utf-8'))['items']
    except (OSError, ValueError, KeyError):
        return {}
    c = Counter(i.get('status') for i in items)
    return {'defects_open': c.get('open', 0), 'defects_fixed': c.get('fixed', 0),
            'defects_verified': c.get('verified', 0)}


def measure():
    row = {'at': datetime.now(timezone.utc).isoformat(timespec='seconds')}
    row.update(content_numbers())
    row.update(question_numbers())
    row.update(lesson_numbers())
    row.update(defect_numbers())
    b = live_build()
    try:
        q = json.load(open(os.path.join(QA, 'quality-baseline.json'), encoding='utf-8'))
        if isinstance(q.get('questions'), int):
            row['questions'] = q['questions']
    except (OSError, ValueError):
        pass
    row['build'] = (b.get('commit') or '')[:8]
    row['built_at'] = b.get('built_at')
    # the check counts come back keyed the other way round from the regex; store them plainly
    if row.get('lesson_by_check'):
        row['lesson_by_check'] = {k: v for k, v in row['lesson_by_check'].items()}
    return row


def rows():
    try:
        return [json.loads(l) for l in open(LEDGER, encoding='utf-8') if l.strip()]
    except (OSError, ValueError):
        return []


def pick(reference, back_days=None, back_rows=1):
    """The row to compare against: N rows back, or the newest row at least N days older."""
    if not reference:
        return None
    if back_days is None:
        return reference[-back_rows] if len(reference) > back_rows else None
    cutoff = datetime.fromisoformat(reference[-1]['at']) - timedelta(days=back_days)
    older = [r for r in reference if datetime.fromisoformat(r['at']) <= cutoff]
    return older[-1] if older else None


def line(label, now, prev, week):
    def fmt(v):
        if v is None:
            return '-'
        return f'{v:,}' if isinstance(v, int) else str(v)

    def delta(a, b):
        if not isinstance(a, int) or not isinstance(b, int):
            return ''
        d = a - b
        if d == 0:
            return '  ='
        return f'{d:+,}'

    return f'{label:22} {fmt(now):>10} {fmt(prev):>10} {fmt(week):>10}   {delta(now, prev):>7} {delta(now, week):>7}'


def report():
    data = rows()
    if not data:
        print('No ledger rows yet. Run with --record.')
        return 0
    now = data[-1]
    prev = data[-2] if len(data) > 1 else None
    week = pick(data, back_days=7, back_rows=None)
    if week is None and len(data) > 1:
        week = data[0]                      # oldest point we have, whatever its age
    week_label = week['at'][5:10] if week else '-'
    print(f"Progress ledger - {len(data)} rows, newest {now['at'][:16].replace('T', ' ')} UTC, "
          f"build {now.get('build') or 'unknown'}")
    print('-' * 78)
    print(f"{'metric':22} {'now':>10} {'prev':>10} {week_label:>10}   {'d prev':>7} {'d base':>7}")
    for key, label in (('books', 'books'), ('chapters', 'chapters'), ('lessons', 'lessons'),
                       ('cards', 'cards'), ('questions', 'questions'),
                       ('q_faults', 'question faults'), ('lesson_flagged', 'lesson flags'),
                       ('defects_open', 'defects open'), ('defects_verified', 'defects verified')):
        print(line(label, now.get(key), (prev or {}).get(key), (week or {}).get(key)))
    if week:
        bits = []
        for key, label in (('q_faults', 'question faults'), ('lesson_flagged', 'lesson flags'),
                           ('cards', 'cards'), ('defects_verified', 'defects verified')):
            a, b = now.get(key), week.get(key)
            if isinstance(a, int) and isinstance(b, int) and b:
                bits.append(f"{label} {a - b:+,} ({(a - b) / b * 100:+.1f}%)")
        if bits:
            print(f"\nsince {week['at'][:10]}: " + '; '.join(bits))
    top = now.get('q_by_fault')
    if top:
        print('worst question faults now: ' + ', '.join(f'{k} {v:,}' for k, v in top.items()))
    return 0


def record(force=False):
    data = rows()
    row = measure()
    if data and not force and data[-1].get('build') == row.get('build') and \
            data[-1].get('built_at') == row.get('built_at'):
        print(f"No new build since the last row ({row.get('build') or 'unknown'}); nothing recorded. "
              f"Use --force to record anyway.")
        return 0
    os.makedirs(QA, exist_ok=True)
    with open(LEDGER, 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(row, ensure_ascii=False) + '\n')
    print(f"Recorded: {row['at']} build {row.get('build') or '?'} "
          f"{row['lessons']:,} lessons, {row['q_faults']:,} question faults, "
          f"{row['lesson_flagged']:,} lesson flags, {row['defects_open']} defects open")
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--record', action='store_true')
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--offline', action='store_true')
    a = ap.parse_args()
    return record(a.force) if a.record else report()


if __name__ == '__main__':
    sys.exit(main())
