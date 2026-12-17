#!/usr/bin/env python3
"""Off-peak bulk quality & Kannada build runner for Hooty (deepseek-v4.1-flash via OpenCode Go only).

Runs in three prioritized phases until --max-minutes expires or the budget cap triggers:
  1. bulk-explanations.py --direct --workers 6 + apply-question-fixes.py (clears no-reason-given)
  2. distractor-why.py --workers 6 (clears no-line-on-wrong-option)
  3. Kannada book chapters via new-chapter.py (LUMI_MODEL=go) + assemble-pack.py + register

Respects:
  * Single-instance lock: work/qa/.bulk-sweep.lock
  * OpenCode Go 2x peak windows (weekdays 01:00-04:00 & 06:00-10:00 UTC)
  * Daily budget gate: tools/hooty-budget.py --check
  * Publish lock (work/qa/.publish.lock) around apply-question-fixes.py / assemble-pack.py
"""
import argparse
import datetime
import fcntl
import glob
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
QA = f'{ROOT}/work/qa'
LOCK_PATH = f'{QA}/.bulk-sweep.lock'
PUB_LOCK = f'{QA}/.publish.lock'
STATE_PATH = f'{QA}/bulk-sweep-state.json'
LOG_PATH = f'{QA}/bulk-sweep.log'


def log(msg):
    line = f'[{time.strftime("%Y-%m-%d %H:%M:%S")}] {msg}'
    print(line, flush=True)
    with open(LOG_PATH, 'a') as fh:
        fh.write(line + '\n')


def is_peak_utc(now=None):
    now = now or datetime.datetime.now(datetime.timezone.utc)
    if now.weekday() >= 5:
        return False
    h = now.hour + now.minute / 60.0
    return (1.0 <= h < 4.0) or (6.0 <= h < 10.0)


def budget_ok():
    r = subprocess.run([sys.executable, f'{HERE}/hooty-budget.py', '--check'],
                       cwd=ROOT, capture_output=True, text=True)
    return r.returncode in (0, 1)


def load_state():
    if os.path.exists(STATE_PATH):
        try:
            return json.load(open(STATE_PATH))
        except Exception:
            pass
    return {'explanations_done': [], 'distractors_done': [], 'kannada_done': []}


def save_state(state):
    json.dump(state, open(STATE_PATH, 'w'), indent=2)


def ranked_books():
    """Sort live books by remaining no-reason + no-line-on-wrong-option faults descending."""
    qpath = f'{QA}/questions.json'
    if os.path.exists(qpath):
        data = json.load(open(qpath))
        books = sorted(
            data.get('books', []),
            key=lambda b: b.get('faults', {}).get('no-reason-given', 0) + b.get('faults', {}).get('no-line-on-wrong-option', 0),
            reverse=True,
        )
        return [b['book'] for b in books if not b['book'].startswith('kannada-')]
    return sorted(os.path.basename(os.path.dirname(p))
                  for p in glob.glob(f'{ROOT}/public/content/packs/*/pack.json'))


def with_publish_lock(fn):
    os.makedirs(QA, exist_ok=True)
    with open(PUB_LOCK, 'w') as lf:
        fcntl.flock(lf, fcntl.LOCK_EX)
        return fn()


def _timeout_left(deadline, grace=120):
    """Seconds a child may run: up to the sweep deadline plus a grace window for its final batch.

    Without this, one long book (social-science-g7 took 32 min on 13 Dec) outlived the cron's own
    script timeout and the whole run was killed before it could save state or exit cleanly.
    """
    return max(60, int(deadline - time.time()) + grace)


def run_explanations(book, workers, deadline):
    log(f'phase=explanations book={book} start')
    try:
        r = subprocess.run(
            [sys.executable, f'{HERE}/bulk-explanations.py', '--book', book, '--direct', '--workers', str(workers)],
            cwd=ROOT, text=True, timeout=_timeout_left(deadline),
        )
    except subprocess.TimeoutExpired:
        log(f'phase=explanations book={book} hit the sweep deadline; stopping this pass')
        return False
    if r.returncode != 0:
        log(f'phase=explanations book={book} exit={r.returncode}')
        return False
    def _apply():
        return subprocess.run([sys.executable, f'{HERE}/apply-question-fixes.py', book],
                              cwd=ROOT, capture_output=True, text=True)
    ar = with_publish_lock(_apply)
    tail = (ar.stdout or ar.stderr or '').strip().splitlines()
    log(f'phase=explanations book={book} applied exit={ar.returncode} msg={tail[-1][:120] if tail else ""}')
    return True


def run_distractors(book, workers, deadline):
    log(f'phase=distractors book={book} start')
    def _run():
        return subprocess.run(
            [sys.executable, f'{HERE}/distractor-why.py', book, '--workers', str(workers)],
            cwd=ROOT, text=True, timeout=_timeout_left(deadline),
        )
    try:
        r = with_publish_lock(_run)
    except subprocess.TimeoutExpired:
        log(f'phase=distractors book={book} hit the sweep deadline; stopping this pass')
        return False
    log(f'phase=distractors book={book} exit={r.returncode}')
    if r.returncode == 0:
        return True
    if r.returncode == 1:
        report_path = f'{QA}/distractor-why-{book}.json'
        if os.path.exists(report_path):
            try:
                rep = json.load(open(report_path))
                lessons = rep.get('lessons', 0)
                lines = rep.get('lines', 0)
                refused = rep.get('refused', 0)
                entries = rep.get('entries') or []
                has_val_refusals = any(
                    isinstance(ref, dict) and ('id' in ref or 'why' in ref)
                    for e in entries for ref in (e.get('refused') or [])
                )
                if lessons > 0 and (lines > 0 or has_val_refusals):
                    log(f'phase=distractors book={book} completed with refusals (lines={lines}, refused={refused}); advancing')
                    return True
            except Exception as exc:
                log(f'phase=distractors book={book} could not read report ({exc})')
    return False


def run_kannada_next(deadline):
    """Build remaining chapters for kannada-g3 first, then the remaining Kannada books."""
    priority = ['kannada-g3', 'kannada-g1', 'kannada-g2', 'kannada-g4', 'kannada-g5',
                'kannada-sl-g3', 'kannada-sl-g2', 'kannada-sl-g4', 'kannada-sl-g5',
                'kannada-g6', 'kannada-g7', 'kannada-g8', 'kannada-g9', 'kannada-g10',
                'kannada-sl-g6', 'kannada-sl-g7', 'kannada-sl-g8', 'kannada-sl-g9', 'kannada-sl-g10']
    env = {**os.environ, 'LUMI_MODEL': 'go'}
    for slug in priority:
        idx_path = f'{ROOT}/sources/{slug}/index.json'
        if not os.path.exists(idx_path):
            continue
        chapters = json.load(open(idx_path)).get('chapters', [])
        if not chapters:
            continue
        pending = [c['chapter'] for c in chapters
                   if not os.path.isdir(f'{ROOT}/work/{slug}/ch{c["chapter"]:02d}/ship')]
        if not pending:
            continue
        env['SPARKLE_SUBJECT'] = slug
        # Register subject so new-chapter.py + assemble-pack.py resolve it.
        subprocess.run([sys.executable, f'{HERE}/ktbs-export-sources.py', '--book', slug, '--register'],
                       cwd=ROOT, capture_output=True, text=True)
        for ch in pending:
            if time.time() >= deadline or not budget_ok() or is_peak_utc():
                return False
            log(f'phase=kannada book={slug} ch={ch} start')
            try:
                r = subprocess.run([sys.executable, f'{HERE}/new-chapter.py', str(ch)],
                                   cwd=ROOT, env=env, text=True, timeout=_timeout_left(deadline))
            except subprocess.TimeoutExpired:
                log(f'phase=kannada book={slug} ch={ch} hit the sweep deadline; stopping this pass')
                return False
            log(f'phase=kannada book={slug} ch={ch} exit={r.returncode}')
            if r.returncode != 0:
                return False
        # All chapters built: assemble pack under publish lock.
        def _asm():
            return subprocess.run([sys.executable, f'{HERE}/assemble-pack.py'],
                                  cwd=ROOT, env=env, capture_output=True, text=True)
        ar = with_publish_lock(_asm)
        log(f'phase=kannada book={slug} assembled exit={ar.returncode}')
        return True
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--max-minutes', type=int, default=50)
    ap.add_argument('--workers', type=int, default=8)
    ap.add_argument('--ignore-peak', action='store_true')
    args = ap.parse_args()

    os.makedirs(QA, exist_ok=True)
    lock_fh = open(LOCK_PATH, 'w')
    try:
        fcntl.flock(lock_fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        print('bulk-sweep-runner: already running')
        return 0

    if not args.ignore_peak and is_peak_utc():
        print('bulk-sweep-runner: inside OpenCode Go 2x peak window; skipping')
        return 0

    if not budget_ok():
        log('daily budget cap reached; skipping')
        return 0

    deadline = time.time() + args.max_minutes * 60
    state = load_state()
    books = ranked_books()

    # Phase 1: bulk explanations
    for book in books:
        if book in state['explanations_done']:
            continue
        if time.time() >= deadline - 120 or not budget_ok() or (not args.ignore_peak and is_peak_utc()):
            return 0
        if run_explanations(book, args.workers, deadline):
            state['explanations_done'].append(book)
            save_state(state)

    # Phase 2: per-option distractor why lines
    for book in books:
        if book in state['distractors_done']:
            continue
        if time.time() >= deadline - 120 or not budget_ok() or (not args.ignore_peak and is_peak_utc()):
            return 0
        if run_distractors(book, args.workers, deadline):
            state['distractors_done'].append(book)
            save_state(state)

    # Phase 3: remaining Kannada books
    while time.time() < deadline and budget_ok() and (args.ignore_peak or not is_peak_utc()):
        done = run_kannada_next(deadline)
        if not done:
            break
    return 0


if __name__ == '__main__':
    sys.exit(main())
