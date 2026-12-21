#!/usr/bin/env python3
"""Merge Muse's validated question fixes (origin/muse/critics) into main, with no approval tap.

Handover, 21 Dec 2026 (Anirudh's decision, sent through Muse):

  * The five subject critic lanes are Muse-owned. They write validated fix files to
    `work/qa/question-fixes/` on `muse/critics`; that branch is the only handoff and its head is the
    source of truth. Muse keeps `shipped.json` on its side; this tool never re-applies a fix file that
    is already on main, and never deletes one.
  * This box (Ella) is the shipper: fetch `muse/critics`, merge it into main after an integrator
    publish slot, push main. The integrator then applies the queue and publishes the site.
  * Only `work/qa/` comes from their branch. Their tools, `public/` changes and
    `cron-checkpoint-summary.md` are dropped: main's copies win, because main has moved on since the
    branch forked.
  * A collision is a fix file that exists on both sides with different text. Both rewrites are
    judged on quality (audit faults, per-option feedback, reason given, answer leakage, age fit,
    grounded facts) and the better one is kept. A tie keeps main's copy, to avoid churn.
  * Never merge while the publish lock is held or the repo lock (ella-lock) is taken; the integrator
    and tools/publish.py own the tree then.

  python3 tools/muse-ship.py --dry     # say what would change, touch nothing
  python3 tools/muse-ship.py           # merge, commit, push
  python3 tools/muse-ship.py --wait 15 # wait up to 15 minutes for the locks instead of skipping
"""
import argparse
import fcntl
import json
import os
import re
import subprocess
import sys
import time
import importlib.util

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = 'origin/muse/critics'
FIXES = 'work/qa/question-fixes/'
# Critic-owned notes and review JSONs that belong on main too; everything else under work/qa/ is
# taken only when main has not touched it since the fork (three-way rule).
CRITIC_OWNED = re.compile(
    r'^work/qa/(finds-critic-[a-z]+\.md|question-review-critic-[a-z]+\.json|muse-critics\.md)$')
# Never taken from their branch, whatever the three-way rule says.
PROTECTED = {
    'work/qa/kannada-overrides.json',  # text-repair lane owns it; main's copy is newer
    'work/qa/defects.json',
    'work/qa/defects.log',
    'work/qa/PLAYBOOK.md',
    'work/qa/TEAM.md',
    'work/qa/GAPS.md',
}
DECISIONS = 'work/qa/muse-ship-decisions.json'
LOG = 'work/qa/muse-ship.log'


def git(*args, check=True):
    r = subprocess.run(['git', '-C', ROOT] + list(args), capture_output=True, text=True)
    if check and r.returncode:
        raise SystemExit(f'git {" ".join(args)}: {r.stderr.strip()}')
    return r.stdout


def blob(ref, path):
    r = subprocess.run(['git', '-C', ROOT, 'show', f'{ref}:{path}'], capture_output=True)
    return r.stdout if r.returncode == 0 else None


def say(msg):
    with open(os.path.join(ROOT, LOG), 'a') as fh:
        fh.write(f'{time.strftime("%Y-%m-%d %H:%M")} UTC {msg}\n')


# ---------------------------------------------------------------- quality judge

def _audit():
    spec = importlib.util.spec_from_file_location('question_audit', f'{ROOT}/tools/question-audit.py')
    assert spec is not None and spec.loader is not None
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


_QA = None
_PACKS = {}
# A missing per-option line or a feedback that teaches nothing costs more than a card whose answer
# can be guessed from its length: QUESTION-BAR rule 3 (the wrong pick learns something) outranks
# rule 4 (guessable shape), and both are weighed ahead of cosmetic notes.
FAULT_WEIGHT = {
    'no-feedback': 20,
    'feedback-is-not-a-reason': 20,
    'feedback-ignores-the-answer': 15,
    'no-line-on-wrong-option': 15,
    'duplicate-options': 15,
    'options-are-permutations': 15,
    'no-answer-key': 20,
    'blank-option': 15,
    'answer-is-the-longest-option': 8,
    'too-long-for-the-grade': 8,
    'very-long-prompt': 6,
}


def lesson_text(book, lesson_id):
    if book not in _PACKS:
        path = f'{ROOT}/public/content/packs/{book}/pack.json'
        _PACKS[book] = json.load(open(path)) if os.path.exists(path) else None
    pack = _PACKS[book]
    if not pack:
        return ''
    for unit in pack.get('units', []):
        for chapter in unit.get('chapters', []):
            for lesson in chapter.get('lessons', []):
                if lesson.get('id') == lesson_id:
                    return json.dumps(lesson, ensure_ascii=False)
    return ''


def grade_of(book):
    m = re.search(r'g(\d+)', book or '')
    return m.group(1) if m else ''


def judge(fix, book, text):
    """Score one rewrite. Returns (score or None, faults, notes). None means 'no usable rewrite'."""
    global _QA
    if _QA is None:
        _QA = _audit()
    after = fix.get('after')
    if not isinstance(after, dict):
        return None, [], ['needs-source / no rewrite']
    act = {'type': 'mcq', 'prompt': after.get('prompt', ''), 'options': after.get('options') or [],
           'answer': after.get('answer'), 'explanation': after.get('explanation', ''),
           'why': after.get('why')}
    kind = 'mcq'
    if isinstance(after.get('answers'), list):      # fillblank record: answers list, no options
        kind = 'fillblank'
        act = {'type': 'fillblank', 'prompt': after.get('prompt', ''),
               'answers': after.get('answers') or [], 'hint': after.get('hint'),
               'explanation': after.get('explanation', '')}
    elif isinstance(after.get('answer'), bool):     # truefalse record: answer true/false, no options
        kind = 'truefalse'
        act = {'type': 'truefalse', 'prompt': after.get('prompt', ''),
               'answer': after.get('answer'), 'explanation': after.get('explanation', '')}
    faults = _QA.faults(act, grade_of(book))
    notes = []
    score = 100 - sum(FAULT_WEIGHT.get(f, 12) for f in faults)
    expl = (after.get('explanation') or '').strip()
    prompt = (after.get('prompt') or '').strip()
    opts = [str(o) for o in act['options']]
    ans = act['answer']
    # per-option feedback: the line a child meets when they pick a wrong option
    why = after.get('why')
    wrong_lines = 0
    if isinstance(why, dict):
        wrong_lines = sum(1 for i, o in enumerate(opts) if i != ans and (why.get(o) or '').strip())
    elif isinstance(why, list):
        wrong_lines = sum(1 for i in range(len(opts))
                          if i != ans and i < len(why) and (why[i] or '').strip())
    if wrong_lines:
        score += 8
        notes.append(f'why-lines:{wrong_lines}')
    if _QA.REASON.search(_QA.CIRCULAR.sub('', expl)):
        score += 6
        notes.append('reason-given')
    else:
        notes.append('no-reason')
    wc = len(re.findall(r'\S+', expl))
    if 15 <= wc <= 70:
        score += 4
    elif wc < 8:
        score -= 6
    kw = [k.lower() for k in re.findall(r'[A-Za-z\u0900-\u097F]{4,}',
                                        opts[ans] if isinstance(ans, int) and 0 <= ans < len(opts) else '')]
    if kw and any(k in expl.lower() for k in kw):
        score += 3
        notes.append('explains-answer')
    if isinstance(ans, int) and 0 <= ans < len(opts):
        others = [len(o) for i, o in enumerate(opts) if i != ans]
        if others and max(others) and len(opts[ans]) / max(others) > 1.25:
            score -= 8
            notes.append(f'leak:{len(opts[ans]) / max(others):.2f}')
    if prompt.endswith('?'):
        score += 2
    if kind != 'fillblank' and '___' in prompt:
        score -= 4
        notes.append('fill-blank')
    # grounding: numbers and units the explanation uses must be in the lesson (or the old prompt)
    before_prompt = str((fix.get('before') or {}).get('prompt') or '')
    missing = sorted(t for t in set(re.findall(r'\b\d+(?:\.\d+)?\b', expl))
                     if t not in text and t not in before_prompt)
    units = [u for u in ('dioptre', 'dioptres', 'volt', 'volts', 'joule', 'coulomb', 'ohm',
                         'ampere', 'watt')
             if u in expl.lower() and u not in text.lower()]
    if missing:
        notes.append('untraced-numbers:' + ','.join(missing))
        score -= 3 * len(missing)
    if units:
        notes.append('untraced-units:' + ','.join(units))
        score -= 2 * len(units)
    return score, faults, notes


def judge_collision(path, main_bytes, their_bytes):
    """Keep the better rewrite; a tie keeps main's copy."""
    try:
        m = json.loads(main_bytes)
        t = json.loads(their_bytes)
    except Exception as e:  # noqa: BLE001
        return 'main', {'why': f'unparseable json: {e}'}
    book = m.get('book') or t.get('book')
    text = lesson_text(book, m.get('lesson') or t.get('lesson'))
    ms, mf, mn = judge(m, book, text)
    ts, tf, tn = judge(t, book, text)
    rec = {'main': {'score': ms, 'faults': mf, 'notes': mn},
           'muse': {'score': ts, 'faults': tf, 'notes': tn}}
    if ms is None and ts is None:
        rec['verdict'] = 'main'
        rec['reason'] = 'neither side has a usable rewrite'
        return 'main', rec
    if ms is None:
        # Main refused to invent a question (needs-source). A rewrite beats that only if it is
        # audit-clean enough to be worth putting in front of a child: one fault at most.
        if tf is not None and len(tf) <= 1:
            rec['verdict'] = 'muse'
            rec['reason'] = f'main has no rewrite (needs-source); Muse rewrite passes the audit ({len(tf)} fault)'
            return 'muse', rec
        rec['verdict'] = 'main'
        rec['reason'] = (f'main needs-source; Muse rewrite still fails the audit '
                         f'({len(tf) if tf is not None else 0} faults) so the card waits for a clean fix')
        return 'main', rec
    if ts is None:
        rec['verdict'] = 'main'
        rec['reason'] = 'Muse has no usable rewrite'
        return 'main', rec
    if ts > ms:
        rec['verdict'] = 'muse'
        rec['reason'] = f'Muse scored higher ({ts} > {ms})'
        return 'muse', rec
    rec['verdict'] = 'main'
    rec['reason'] = 'tie keeps main' if ts == ms else f'main scored higher ({ms} > {ts})'
    return 'main', rec


# ---------------------------------------------------------------- locks

def publish_lock_free():
    path = os.path.join(ROOT, 'work/qa/.publish.lock')
    fh = os.open(path, os.O_RDWR | os.O_CREAT, 0o644)
    try:
        fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
        fcntl.flock(fh, fcntl.LOCK_UN)
        return True
    except BlockingIOError:
        return False
    finally:
        os.close(fh)


def repo_lock_free():
    r = subprocess.run(['bash', os.path.expanduser('~/agent-workspace/hooty-env/ella-lock.sh'),
                        'status'], capture_output=True, text=True)
    out = (r.stdout + r.stderr).strip().lower()
    return out.startswith('free')


def wait_for_locks(minutes):
    deadline = time.time() + minutes * 60
    while True:
        if publish_lock_free() and repo_lock_free():
            return True
        if time.time() >= deadline:
            return False
        time.sleep(30)


# ---------------------------------------------------------------- plan + merge

def plan_changes():
    base = git('merge-base', 'main', REF).strip()
    out = git('diff', '--name-status', base, REF)
    changes = []
    for line in out.splitlines():
        if not line.strip():
            continue
        status, path = line.split('\t', 1)
        if not path.startswith('work/qa/'):
            continue
        if path in PROTECTED:
            continue
        changes.append((status, path))
    return base, changes


def disk_bytes(path):
    """The copy on this box when git does not track it (bulk-sweep and lane output lives untracked)."""
    full = os.path.join(ROOT, path)
    if not os.path.isfile(full):
        return None
    with open(full, 'rb') as fh:
        return fh.read()


def classify(base, changes):
    """Sort every changed path into take / collision / skip, and list box-only files to stage.

    A fix file that exists only as an UNTRACKED file on this box is still the box's copy of that
    question id: git shows no `main` blob for it, and reading only git made it look absent, so the
    first ship overwrote 96 of them (2026-12-21) without judging. Any path present on disk counts as
    main's side; when main's copy wins it is force-added, so it is tracked and cannot be overwritten
    the same way again.
    """
    takes, collisions, skipped, stage_main = [], [], [], []
    for status, path in changes:
        their = blob(REF, path)
        if their is None:
            skipped.append((path, 'deleted on their branch'))
            continue
        mine = blob('main', path)
        from_disk = False
        if mine is None:
            mine = disk_bytes(path)
            from_disk = mine is not None
        if mine is None:
            takes.append(path)
            continue
        if mine == their:
            if from_disk:
                stage_main.append(path)
            continue
        if CRITIC_OWNED.match(path):
            takes.append(path)
            continue
        if not path.startswith(FIXES):
            # both sides changed something that is not the critic's -> main wins
            skipped.append((path, 'both changed; main kept'))
            continue
        # Both sides hold a rewrite for the same question id, and they differ: a collision, whoever
        # touched it last. Judge both and keep the better; a tie keeps main's copy.
        winner, rec = judge_collision(path, mine, their)
        rec['path'] = path
        if from_disk:
            rec['main_copy'] = 'untracked on disk'
        collisions.append(rec)
        if winner == 'muse':
            takes.append(path)
        else:
            if from_disk:
                stage_main.append(path)
            skipped.append((path, 'collision: main kept'))
    return takes, collisions, skipped, stage_main


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--wait', type=int, default=0, help='minutes to wait for the locks')
    args = ap.parse_args()

    # Terry's design/teach/fix drops (hooty-lanes) are collected and committed here, before the
    # critic merge, so both the shipper crons and the integrator's own call pick them up. The tool
    # checks its own locks and refuses to touch a dirty target, so a held lock just holds the drop.
    tc = subprocess.run([sys.executable, os.path.join(ROOT, 'tools/terry-lane-collect.py'),
                         '--wait', str(max(args.wait, 5))] + (['--dry'] if args.dry else []),
                        capture_output=True, text=True, cwd=ROOT)
    for line in (tc.stdout or '').splitlines():
        if line.strip() and 'drop is empty' not in line and 'no drop directory' not in line:
            print(line)
    if tc.returncode != 0 and (tc.stderr or '').strip():
        print('terry-lane-collect: ' + tc.stderr.strip().splitlines()[-1][:200])

    git('fetch', 'origin')
    if not publish_lock_free() or not repo_lock_free():
        if args.wait and wait_for_locks(args.wait):
            pass
        else:
            print('muse-ship: publish or repo lock held, holding the merge')
            return 0

    base, changes = plan_changes()
    takes, collisions, skipped, stage_main = classify(base, changes)
    total_fixes = sum(1 for p in takes if p.startswith(FIXES))
    judged = len(collisions)

    # Where main is already ahead of a file on their branch, their older copy is ignored silently.
    if not takes and not collisions and not stage_main:
        print('muse-ship: nothing new on muse/critics')
        return 0

    if args.dry:
        print(json.dumps({'would_take': len(takes), 'fix_files': total_fixes,
                          'collisions': collisions, 'skipped': skipped,
                          'stage_main_untracked': stage_main}, indent=1))
        return 0

    msg_lines = [
        'Critics: merge Muse validated question fixes (shipper)',
        '',
        f'{total_fixes} fix files taken from origin/muse/critics (head {git("rev-parse", "--short", REF).strip()}).',
        f'Collisions judged: {judged}; kept main: {sum(1 for c in collisions if c["verdict"] == "main")}; '
        f'kept Muse: {sum(1 for c in collisions if c["verdict"] == "muse")}.',
        'Only work/qa/ taken; main copies of tools/, public/ and cron-checkpoint-summary.md kept.',
        'Shipper merge per publish slot, no approval tap. PR #1 dropped: the branch is merged directly '
        'and this merge closes it.',
    ]
    # record state before merging so a failed merge never leaves a stray half-merge behind
    if os.path.exists(os.path.join(ROOT, '.git/MERGE_HEAD')):
        raise SystemExit('muse-ship: a merge is already in progress; resolve it first')

    git('merge', '--no-ff', '--no-commit', '-s', 'ours', REF)
    for path in takes:
        git('checkout', REF, '--', path)
    if stage_main:
        # main's copy won (or already matched): force-add a box-only file so it is tracked from now on
        git('add', '-f', '--', *stage_main)
    staged = [p for p in git('diff', '--cached', '--name-only').splitlines() if p]
    outside = [p for p in staged if not p.startswith('work/qa/')]
    if outside:
        git('merge', '--abort', check=False)
        raise SystemExit(f'muse-ship: refusing, merge would touch outside work/qa/: {outside[:5]}')
    missing = [p for p in takes if p not in staged]
    if missing:
        git('merge', '--abort', check=False)
        raise SystemExit(f'muse-ship: refusing, {len(missing)} taken files did not stage: {missing[:5]}')
    commit = git('commit', '-m', '\n'.join(msg_lines), '-m', f'Shipper: Ella (origin {REF})').strip()

    push = subprocess.run(['git', '-C', ROOT, 'push', 'origin', 'main'], capture_output=True, text=True)
    head = git('rev-parse', '--short', 'HEAD').strip()
    pushed = push.returncode == 0

    record = {'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'branch_head': git('rev-parse', REF).strip(),
              'merge_commit': head, 'fix_files': total_fixes, 'taken_total': len(takes),
              'collisions_judged': judged, 'collisions': collisions,
              'staged_main_untracked': len(stage_main),
              'skipped': [{'path': p, 'why': w} for p, w in skipped],
              'pushed': pushed}
    path = os.path.join(ROOT, DECISIONS)
    old = []
    if os.path.exists(path):
        try:
            old = json.load(open(path))
        except Exception:  # noqa: BLE001
            old = []
    if isinstance(old, dict):
        old = old.get('merges', [])
    old.append(record)
    json.dump(old[-30:], open(path, 'w'), indent=1)
    say(f'merged {head}: {total_fixes} fix files, {judged} collisions judged, pushed={pushed}')

    print(f'muse-ship: merged {head} — {total_fixes} fix files taken, {judged} collisions judged '
          f'(main kept {sum(1 for c in collisions if c["verdict"] == "main")}, '
          f'Muse kept {sum(1 for c in collisions if c["verdict"] == "muse")}), '
          f'push={"ok" if pushed else "FAILED"}')
    for c in collisions:
        print(f'  collision {c["path"]}: {c["reason"]}')
    return 0 if pushed else 1


if __name__ == '__main__':
    sys.exit(main())
