#!/usr/bin/env python3
"""merge-check.py - do the lane branches still hold only their own files?

The pre-commit hook stops a lane committing a foreign file, but a hook can be bypassed with
`--no-verify` (the fix lane did exactly that on 9 Dec for a design file: #325), and a lane that merged
main can carry a file it did not write. The integrator therefore checks every branch it is about to
merge, against the same OWNERS table, and refuses a branch that would move another lane's work.

  python3 tools/merge-check.py              # every lane branch ahead of main
  python3 tools/merge-check.py --branch shift/fix

Exit 0 when every branch is clean, 1 when one carries a foreign file, 2 on a git error.
"""
import argparse
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GATE = os.path.join(ROOT, 'tools', 'ownership-gate.py')
LANES = {'shift/design': 'design', 'shift/teach': 'teach', 'shift/fix': 'fix',
         'shift/critic-english': 'critic-english', 'shift/critic-hindi': 'critic-hindi',
         'shift/critic-science': 'critic-science', 'shift/critic-maths': 'critic-maths',
         'shift/critic-sst': 'critic-sst'}


def git(*args):
    return subprocess.run(['git', '-C', ROOT, *args], capture_output=True, text=True,
                          timeout=120, env={k: v for k, v in os.environ.items()
                                            if k not in ('GIT_DIR', 'GIT_WORK_TREE')})


def check(branch):
    ahead = git('rev-list', '--count', f'main..{branch}').stdout.strip()
    if not ahead or ahead == '0':
        return 'level', '', []
    files = [f for f in git('diff', '--name-only', f'main...{branch}').stdout.splitlines() if f]
    if not files:
        return 'level', f'{ahead} commits, no file change', []
    lane = LANES.get(branch, 'nobody')
    out = subprocess.run([sys.executable, GATE, '--lane', lane, '--stdin'],
                         input='\n'.join(files), capture_output=True, text=True, cwd=ROOT, timeout=120)
    # the gate writes its refusal to stderr, so read both streams
    text = (out.stdout or '') + (out.stderr or '')
    foreign = [l.strip() for l in text.splitlines() if '->' in l]
    return ('clean' if out.returncode == 0 else 'FOREIGN'), f'{ahead} commits, {len(files)} files', foreign


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--branch')
    a = ap.parse_args()
    branches = [a.branch] if a.branch else list(LANES)
    bad = 0
    for branch in branches:
        state, detail, foreign = check(branch)
        print(f'{branch:22} {state:8} {detail}')
        for f in foreign:
            print(f'    {f}')
        bad += 1 if state == 'FOREIGN' else 0
    if bad:
        print(f'\n{bad} branch(es) carry another lane\'s file. The integrator must not merge those as they '
              f'stand: send the file back to its owner lane (work/PLAYBOOK.md), or take it out of the branch.')
        return 1
    print('\nEvery branch holds only its own lane\'s files.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
