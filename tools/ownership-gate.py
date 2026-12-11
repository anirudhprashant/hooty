#!/usr/bin/env python3
"""Refuse to let one lane write another lane's files.

TEAM.md has said "one owner per file" since the first week, and it is enforced by good intentions. That held
until two lanes both edited `explorables.js` and the merge dropped half of one lane's work; later a wip commit
carried a tracked `node_modules` symlink into another project. A rule that lives only in prose is a rule the
next tired pass will break, so this reads the same table and checks it against real file paths.

  python3 tools/ownership-gate.py --lane design --files public/engine/app.js
  python3 tools/ownership-gate.py --lane design --staged          # what a commit would take with it
  git diff --name-only main...HEAD | python3 tools/ownership-gate.py --lane teach --stdin

Install as a pre-commit hook with:  python3 tools/ownership-gate.py --install-hook
The hook derives the lane from the branch name (`shift/design` -> design), so a lane cannot commit a foreign
file even if its instructions were ignored. Main and topic branches are not restricted: the integrator and Ella
work there.

Exit 0 when every path belongs to the lane or to nobody; 1 when a path belongs to another lane; 2 usage.
"""
import argparse
import fnmatch
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# The table from work/TEAM.md, in the order it appears there. A path matches the first pattern that fits, so
# the specific entries must come before the broad ones.
OWNERS = [
    ('fix', ['tools/hindi-scan.py', 'tools/hindi-repair.py', 'tools/text-gate.py',
             'work/qa/hindi-baseline.json', 'tools/english-scan.py', 'tools/cloze-repair.py',
             'tools/fix-escaped-unicode.py', 'tools/fix-lesson-wording.py']),
    ('teach', ['tools/assemble-pack.py', 'tools/lesson-audit.mjs', 'tools/distractor-why.py',
               'tools/apply-question-fixes.py', 'tools/checkpoint-match.py', 'tools/checkpoint_text.py',
               'work/*/ch*/**', 'work/*/deep.json',
               'work/*/sections.json', 'work/plain/**', 'work/funfacts/**']),
    ('design', ['public/engine/**', 'public/css/**', 'public/js/**', 'tools/design-audit.mjs']),
    ('critic-english', ['work/qa/question-fixes/english-*', 'work/qa/question-review-critic-english.json',
                        'work/qa/finds-critic-english.md']),
    ('critic-hindi', ['work/qa/question-fixes/hindi-*', 'work/qa/question-review-critic-hindi.json',
                      'work/qa/finds-critic-hindi.md']),
    ('critic-science', ['work/qa/question-fixes/science-*', 'work/qa/question-fixes/class6-science/**',
                        'work/qa/question-fixes/the-world-around-us-*',
                        'work/qa/question-review-critic-science.json', 'work/qa/finds-critic-science.md']),
    ('critic-maths', ['work/qa/question-fixes/mathematics-*',
                      'work/qa/question-review-critic-maths.json', 'work/qa/finds-critic-maths.md']),
    ('critic-sst', ['work/qa/question-fixes/social-science-*', 'work/qa/question-fixes/class6-sst/**',
                    'work/qa/question-fixes/class6-sst*',
                    'work/qa/question-review-critic-sst.json', 'work/qa/finds-critic-sst.md']),
    ('question critic', ['work/qa/question-fixes/**', 'work/qa/question-review.json']),
    ('text repair', ['tools/kannada-repair.py', 'work/qa/kannada-overrides.json']),
    ('nobody', ['tools/publish.py', 'tools/pack-counts.py', 'tools/lane-preflight.py',
                'tools/shift-watch.py', 'tools/ownership-gate.py', 'tools/merge-check.py',
                'tools/gap-audit.py', 'tools/progress-ledger.py', 'tools/lane-run.sh',
                'tools/play-lesson.mjs', 'tools/question-audit.py', 'tools/selfcheck.py',
                '.gitattributes', 'work/TEAM.md',
                'work/qa/defects.json', 'work/qa/QUESTION-BAR.md']),
]

BRANCHES = {'shift/design': 'design', 'shift/teach': 'teach', 'shift/fix': 'fix',
            'shift/critic-english': 'critic-english', 'shift/critic-hindi': 'critic-hindi',
            'shift/critic-science': 'critic-science', 'shift/critic-maths': 'critic-maths',
            'shift/critic-sst': 'critic-sst'}


def owner_of(path):
    for owner, patterns in OWNERS:
        for pattern in patterns:
            if fnmatch.fnmatch(path, pattern) or path == pattern.rstrip('/**'):
                return owner
    return None


def staged_files():
    out = subprocess.run(['git', 'diff', '--cached', '--name-only', '--diff-filter=ACMR'],
                         cwd=ROOT, capture_output=True, text=True).stdout
    return [p for p in out.splitlines() if p.strip()]


def branch_lane():
    out = subprocess.run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'],
                         cwd=ROOT, capture_output=True, text=True).stdout.strip()
    return BRANCHES.get(out)


def check(lane, files):
    bad = []
    for path in files:
        owner = owner_of(path)
        if owner is None or owner == lane:
            continue
        if lane not in BRANCHES.values() and lane != 'integrator':
            bad.append((path, owner, 'unknown lane'))
            continue
        bad.append((path, owner, ''))
    if not bad:
        return 0
    print(f'{lane}: {len(bad)} file(s) belong to someone else:', file=sys.stderr)
    for path, owner, note in bad:
        print(f'  {path}  ->  {owner} {note}', file=sys.stderr)
    print('Ask for the change in work/PLAYBOOK.md instead of editing it here.', file=sys.stderr)
    return 1


def install_hook():
    hook = f'{ROOT}/.git/hooks/pre-commit'
    body = f'''#!/bin/sh
# Installed by tools/ownership-gate.py: a lane may not commit another lane's files.
lane=$(git rev-parse --abbrev-ref HEAD | sed -n 's|^shift/||p')
[ -z "$lane" ] && exit 0
exec python3 {ROOT}/tools/ownership-gate.py --lane "$lane" --staged
'''
    open(hook, 'w').write(body)
    os.chmod(hook, 0o755)
    print(f'installed {hook}')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--lane', choices=sorted(set(BRANCHES.values())) + ['integrator'])
    parser.add_argument('--files', nargs='*')
    parser.add_argument('--staged', action='store_true')
    parser.add_argument('--stdin', action='store_true')
    parser.add_argument('--install-hook', action='store_true')
    args = parser.parse_args()
    if args.install_hook:
        install_hook()
        return 0
    lane = args.lane or branch_lane()
    if not lane:
        return 0
    files = list(args.files or [])
    if args.staged:
        files += staged_files()
    if args.stdin:
        files += [line.strip() for line in sys.stdin if line.strip()]
    sys.exit(check(lane, files))


if __name__ == '__main__':
    main()
