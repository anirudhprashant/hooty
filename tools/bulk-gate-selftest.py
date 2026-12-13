#!/usr/bin/env python3
"""Self-test for the bulk explanation gate (#407).

Two claims, measured without a model call:

  1. the ten lines the 13 Dec pass kept and shipped still pass every mechanical rule, so the tightened
     gate did not make the good lines unshippable;
  2. the circular shapes that passed the old second read are refused, and assertion-reason cards (whose
     "right answer" is a verdict on A and R) are not offered to the writer at all.

Run it after any edit to `tools/bulk-explanations.py`; exit 1 means the gate regressed and #407 is open
again.

  python3 tools/bulk-gate-selftest.py
"""
import glob
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))


def load_bulk():
    spec = importlib.util.spec_from_file_location('bulk_explanations', os.path.join(ROOT, 'tools', 'bulk-explanations.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# The lines kept in the 13 Dec pass that still meet the tightened bar. All ten were shipped, but seven of
# them restate the right answer or the question's own premise, which the tightened judge now refuses; this
# list is the three that name a mechanism from the page plus two synthetic cases. They are live now, so a
# gate change must still accept them.
KEPT = [
    ('social-science-g7', 'social-science-g7-ch8-l3-x1'),
    ('social-science-g7', 'social-science-g7-ch8-l5-x1'),
    ('social-science-g10', 'social-science-g10-ch16-l2-x1'),
]

# Shown, not asserted: the other seven lines the old gate shipped. Printed with the tightened gate's
# verdict so a reader can see what the old bar let through (#407's evidence), without freezing today's
# judgement as a permanent rule.
REPORT_ONLY = [
    ('social-science-g7', 'social-science-g7-ch10-l1-x1'),
    ('social-science-g7', 'social-science-g7-ch10-l1-x3'),
    ('social-science-g7', 'social-science-g7-ch10-l3-x1'),
    ('social-science-g7', 'social-science-g7-ch8-l2-x1'),
    ('social-science-g7', 'social-science-g7-ch8-l4-x1'),
    ('social-science-g7', 'social-science-g7-ch8-l4-x2'),
    ('social-science-g10', 'social-science-g10-ch7-l1-x2'),
]

# The circular line that passed the old second read on 13 Dec and must now be refused mechanically. The
# "lower incomes can decline" shape has no mechanically visible defect (its reason is a fragment of the
# question's premise), so the tightened second read is measured by tools/bulk-gate-judge-test.py instead.
CIRCULAR = [
    ('social-science-g10', 'social-science-g10-ch7-l2-r2',
     'Pipelines cost much to lay but little to run. This is because pipelines cost much to lay but little to run.'),
]


def index_packs():
    """id -> (lesson, chapter_lessons, book_slug) across every pack in this worktree."""
    where = {}
    for path in sorted(glob.glob(os.path.join(ROOT, 'public', 'content', 'packs', '*', 'pack.json'))):
        book = os.path.basename(os.path.dirname(path))
        pack = json.load(open(path))
        for unit in pack.get('units', []):
            for chapter in unit.get('chapters', []):
                lessons = chapter.get('lessons', [])
                for lesson in lessons:
                    for activity in lesson.get('activities', []):
                        where[activity['id']] = (lesson, lessons, book)
    return where


def question_of(activity):
    return {'id': activity['id'], 'prompt': activity.get('prompt'),
            'options': activity.get('options'), 'answer': activity.get('answer'),
            'explanation': activity.get('explanation')}


def main():
    be = load_bulk()
    where = index_packs()
    failures = []

    kept_bad = []
    for book, qid in KEPT:
        fix_path = os.path.join(ROOT, 'work', 'qa', 'question-fixes', book, qid + '.json')
        if not os.path.exists(fix_path):
            failures.append(f'{qid}: fix file missing at {fix_path}')
            continue
        fix = json.load(open(fix_path))
        text = fix['after']['explanation']
        if qid not in where:
            failures.append(f'{qid}: not in any pack')
            continue
        lesson, lessons, _ = where[qid]
        page = be.page_of(lesson, None, lessons)
        # Judge the rewrite against the card as it was when the writer saw it: the pack now carries the
        # applied line, so the old prompt/options/explanation come from the fix file's `before`.
        original = dict(fix['before'], id=qid)
        why, _ = be.acceptable(original, text, page)
        if why:
            kept_bad.append((qid, why, text[:90]))
    print(f'kept lines still accepted: {len(KEPT) - len(kept_bad)}/{len(KEPT)}')
    for qid, why, text in kept_bad:
        print(f'  REFUSED {qid}: {why}: {text}')
        failures.append(f'gate refuses a kept line: {qid} ({why})')

    reported = []
    for book, qid in REPORT_ONLY:
        fix_path = os.path.join(ROOT, 'work', 'qa', 'question-fixes', book, qid + '.json')
        if not os.path.exists(fix_path) or qid not in where:
            continue
        fix = json.load(open(fix_path))
        lesson, lessons, _ = where[qid]
        page = be.page_of(lesson, None, lessons)
        original = dict(fix['before'], id=qid)
        why, _ = be.acceptable(original, fix['after']['explanation'], page)
        reported.append((qid, why))
    print(f'report-only shipped lines: {sum(1 for _, w in reported if w)} of {len(reported)} now refused '
          f'(expected: the restatement shapes)')
    for qid, why in reported:
        if why:
            print(f'  {qid}: {why}')

    circular_seen = []
    for book, qid, line in CIRCULAR:
        if qid not in where:
            failures.append(f'{qid}: not in any pack')
            continue
        lesson, lessons, _ = where[qid]
        page = be.page_of(lesson, None, lessons)
        activity = next(a for a in lesson['activities'] if a['id'] == qid)
        why, _ = be.acceptable(question_of(activity), line, page)
        circular_seen.append((qid, why))
        if why != 'circular':
            failures.append(f'circular line not refused mechanically: {qid} ({why})')
    for qid, why in circular_seen:
        print(f'circular line {qid}: {why}')

    # A synthetic exact repeat must also be refused, and an honest reason in the same shape must pass.
    base = {'id': 'synthetic', 'prompt': 'Why does ice float on a pond?',
            'options': ['Ice is less dense than liquid water.', 'Ice is colder than water.'],
            'answer': 0, 'explanation': 'Ice floats because it is light.'}
    repeat = 'Ice floats on the surface of a pond. This is because ice floats on the surface of a pond.'
    why, _ = be.acceptable(base, repeat, 'Water expands when it freezes and becomes less dense than liquid water, so ice floats.')
    print(f'synthetic repeat: {why}')
    if why != 'circular':
        failures.append('synthetic exact repeat not refused')

    honest = ('Ice floats on the surface of a pond. This is because water expands when it freezes and '
              'becomes less dense than the liquid water below it.')
    why, _ = be.acceptable(base, honest, 'Water expands when it freezes and becomes less dense than liquid water, so ice floats.')
    print(f'synthetic honest reason: {why or "accepted"}')
    if why:
        failures.append(f'synthetic honest reason refused: {why}')

    # Assertion-reason cards are no longer offered to the writer; an ordinary card still is.
    r_activity = {'id': 'social-science-g10-ch7-l2-r2', 'type': 'mcq', 'prompt': 'Assertion (A): x. Reason (R): y.',
                  'options': ['A is true but R is false.', 'A is false but R is true.'], 'answer': 1,
                  'explanation': 'Some explanation with no reason word at all.'}
    x_activity = {'id': 'social-science-g10-ch7-l2-x2', 'type': 'mcq', 'prompt': 'A question',
                  'options': ['right', 'wrong'], 'answer': 0,
                  'explanation': 'Some plain explanation without any connective here.'}
    r_offered = be.needs_reason(r_activity)
    x_offered = be.needs_reason(x_activity)
    print(f'needs_reason: -r card {r_offered} (want False), -x card {x_offered} (want True)')
    if r_offered:
        failures.append('assertion-reason card still offered to the writer')
    if not x_offered:
        failures.append('ordinary no-reason card no longer offered')

    if failures:
        print('\nFAIL')
        for line in failures:
            print(' -', line)
        return 1
    print('\nPASS: kept lines accepted, circular shapes refused, A/R cards skipped')
    return 0


if __name__ == '__main__':
    sys.exit(main())
