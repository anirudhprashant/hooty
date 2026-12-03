#!/usr/bin/env python3
"""Refuse to publish a build whose questions got worse than the last published one.

The text gate stops unreadable Hindi; the pack-count gate stops a book that quietly lost lessons.
Neither looks at the questions themselves, so a pass could in principle ship a card with no answer
key, feedback that never says why, or four options that are the same product reordered. This runs
tools/question-audit.py (every question, ~40k, about 3 seconds) and tools/option-tone-audit.py and
compares their rates against work/qa/quality-baseline.json.

Rate, not count: adding a new book raises every count, which is not a regression, so each class is
compared per 1,000 questions with a small tolerance. Coverage is compared as a count and may not
shrink — a book that lost questions fails before the fault rates are even read.

    python3 tools/quality-gate.py                  # exit 1 if anything got worse
    python3 tools/quality-gate.py --update-baseline  # what is live now becomes the new floor
    python3 tools/quality-gate.py --json
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BASELINE = os.path.join(ROOT, 'work/qa/quality-baseline.json')
TOLERANCE_PER_1000 = 0.5      # allow half a fault per thousand questions of noise either way
CLASSES = [
    'no-answer-key', 'no-feedback', 'feedback-is-not-a-reason', 'feedback-ignores-the-answer',
    'no-reason-given', 'evidence-only', 'recall-only', 'too-long-for-the-grade', 'very-long-prompt',
    'answer-is-the-longest-option', 'duplicate-options', 'blank-option', 'options-are-permutations',
    'repeated-prompt', 'answer-slot-bias',
]


def run(cmd):
    return subprocess.run([sys.executable, *cmd], capture_output=True, text=True, cwd=ROOT)


def measure():
    fd, path = tempfile.mkstemp(suffix='.json')
    os.close(fd)
    try:
        r = run([f'{HERE}/question-audit.py', '--json', path])
        if r.returncode:
            raise SystemExit(f'question-audit failed:\n{(r.stderr or r.stdout)[-800:]}')
        data = json.load(open(path))
    finally:
        os.unlink(path)
    rows = data['books'] if isinstance(data, dict) else data
    faults = dict((data.get('totals') or {})) if isinstance(data, dict) else {}
    if not faults:
        for row in rows:
            for name, n in (row.get('faults') or {}).items():
                faults[name] = faults.get(name, 0) + n
    # question-audit prints its totals above; the per-book rows are the same numbers grouped by book.
    questions = sum(int(row.get('questions') or 0) for row in rows)

    fd, path = tempfile.mkstemp(suffix='.json')
    os.close(fd)
    try:
        r = run([f'{HERE}/option-tone-audit.py', '--json', path])
        tone = json.load(open(path)) if r.returncode in (0, 1) and os.path.getsize(path) else {}
    except Exception:  # noqa: BLE001 - the tone audit is a second opinion, never the gate's only leg
        tone = {}
    finally:
        if os.path.exists(path):
            os.unlink(path)
    leaks = tone.get('leak') if isinstance(tone, dict) else None
    return {'questions': questions, 'faults': faults, 'option_tone_leaks': leaks}


def per_1000(n, questions):
    return (n / questions * 1000) if questions else 0.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--update-baseline', action='store_true')
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()

    now = measure()
    if a.update_baseline:
        os.makedirs(os.path.dirname(BASELINE), exist_ok=True)
        json.dump(now, open(BASELINE, 'w'), indent=1, sort_keys=True)
        print(f"quality baseline written: {now['questions']} questions, "
              f"{sum(now['faults'].values())} faults")
        return 0

    if not os.path.exists(BASELINE):
        print('quality gate: no baseline yet, so nothing to compare; run --update-baseline after a publish')
        return 0
    was = json.load(open(BASELINE))

    problems = []
    if now['questions'] < was['questions']:
        problems.append(f"coverage shrank: {now['questions']} questions, was {was['questions']}")
    if now['option_tone_leaks'] is not None and was.get('option_tone_leaks') is not None:
        now_rate = per_1000(now['option_tone_leaks'], now['questions'])
        was_rate = per_1000(was['option_tone_leaks'], was['questions'])
        if now_rate > was_rate + TOLERANCE_PER_1000:
            problems.append(f"absolute-qualifier options rose: {now_rate:.1f} per 1,000, was {was_rate:.1f}")
    moved = []
    for name in CLASSES:
        before = per_1000(was['faults'].get(name, 0), was['questions'])
        after = per_1000(now['faults'].get(name, 0), now['questions'])
        if after > before + TOLERANCE_PER_1000:
            moved.append(f"{name}: {after:.1f} per 1,000, was {before:.1f}")
    problems.extend(moved)

    if a.json:
        print(json.dumps({'ok': not problems, 'problems': problems, 'now': now, 'baseline': was}))
        return 1 if problems else 0
    if problems:
        print('PUBLISH REFUSED: this build\'s questions are worse than the last published build.')
        for p in problems:
            print(f'  {p}')
        print('Fix that class, or if the rise is real and acceptable, say why and run --update-baseline.')
        return 1
    print(f"quality gate: {now['questions']} questions, no class worse than the last published build")
    return 0


if __name__ == '__main__':
    sys.exit(main())
