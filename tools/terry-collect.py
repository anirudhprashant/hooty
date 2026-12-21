#!/usr/bin/env python3
"""Collect Terry's validated question-fix batches from the Oracle mailbox into main.

Handover, 21 Dec 2026 (Anirudh's decision, through Muse): Terry runs the five Hooty critic lanes off
this box's lanes and never pushes GitHub. He drops batches in his bridge mailbox:

    /home/terry/bridge/hooty-fixes/<batch-id>/manifest.json
    /home/terry/bridge/hooty-fixes/<batch-id>/question-fixes/<book>/<question-id>.json

(see work/qa/terry-critic-spec.md, copied to the mailbox as SPEC.md). This tool is the only reader
of that mailbox: it validates every file, writes the accepted ones into
`work/qa/question-fixes/<book>/<id>.json` on main, commits and pushes. The integrator's next pass
runs tools/apply-question-fixes.py --all and publishes.

Rules, same as the Muse shipper (tools/muse-ship.py):
  * a file whose id is not in the book's source, whose `before` no longer matches, or whose `after`
    the apply tool would refuse is rejected, not taken;
  * a file identical to main's copy is skipped; a file with a different rewrite for an id on main
    is a collision: both rewrites are judged on quality, the better is kept, a tie keeps main;
  * never runs while the publish lock or the repo lock is held, or while main is not level with
    origin/main;
  * read-only on the mailbox: nothing is moved or deleted there. A batch is recorded in
    work/qa/terry-collect-state.json and a REPORT.md is written to _collected/<utc>/<batch>/ (the
    only place this tool writes inside the mailbox).

  python3 tools/terry-collect.py --dry     # say what would happen, touch nothing
  python3 tools/terry-collect.py           # collect, commit, push
"""
import argparse
import hashlib
import importlib.util
import json
import os
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DROP = os.environ.get('TERRY_COLLECT_DROP', '/home/terry/bridge/hooty-fixes')
STATE = os.path.join(ROOT, 'work/qa/terry-collect-state.json')
LOG = os.path.join(ROOT, 'work/qa/terry-collect.log')
FIXES = 'work/qa/question-fixes'
REQUIRED = ('book', 'lesson', 'id', 'fails', 'before', 'after')


def _load(name, filename):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, 'tools', filename))
    assert spec is not None and spec.loader is not None, filename
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


APQ = _load('apply_question_fixes', 'apply-question-fixes.py')
SHIP = _load('muse_ship', 'muse-ship.py')


def say(msg):
    with open(LOG, 'a') as fh:
        fh.write(f'{time.strftime("%Y-%m-%d %H:%M")} UTC {msg}\n')


def read(path):
    with open(path, 'rb') as fh:
        return fh.read()


def pack_books():
    root = os.path.join(ROOT, 'public/content/packs')
    return {d for d in os.listdir(root) if os.path.isdir(os.path.join(root, d))}


def manifest_declared(batch_dir):
    """How many fix files the manifest says this batch holds, or None when it cannot be read.

    Terry writes manifest.json first and the fix files after it, so a watcher that fires on the
    manifest can see a batch with one file of twenty. A batch is only complete when every declared
    file is on disk with the count the manifest gives; a partial one is left for the next pass
    (the shipper cron runs this every slot) instead of being marked collected with a short count.
    """
    path = os.path.join(batch_dir, 'manifest.json')
    if not os.path.exists(path):
        return None
    try:
        man = json.load(open(path))
    except Exception:  # noqa: BLE001
        return None
    files = man.get('files') or []
    count = man.get('count')
    if isinstance(count, int) and count >= 0:
        return max(count, len(files))
    return None


def batches(books):
    """[(batch_id, [(book, stem, path), ...])] from the mailbox, batch layout or flat fallback."""
    out = []
    if not os.path.isdir(DROP):
        return out
    for name in sorted(os.listdir(DROP)):
        bdir = os.path.join(DROP, name)
        if name.startswith(('_', '.')) or not os.path.isdir(bdir):
            continue
        files = []
        qdir = os.path.join(bdir, 'question-fixes')
        if os.path.isdir(qdir):
            for book in sorted(os.listdir(qdir)):
                bsub = os.path.join(qdir, book)
                if not os.path.isdir(bsub):
                    continue
                for fn in sorted(os.listdir(bsub)):
                    if fn.endswith('.json') and not fn.startswith('.'):
                        files.append((book, fn[:-5], os.path.join(bsub, fn)))
        elif name in books:
            # flat fallback: the book folder itself holds the files
            for fn in sorted(os.listdir(bdir)):
                if fn.endswith('.json') and not fn.startswith('.'):
                    files.append((name, fn[:-5], os.path.join(bdir, fn)))
        elif os.path.exists(os.path.join(bdir, 'manifest.json')):
            pass  # empty batch, nothing to do
        if files:
            out.append((name, files))
    return out


def manifest_hashes(batch_dir):
    path = os.path.join(batch_dir, 'manifest.json')
    if not os.path.exists(path):
        return {}
    try:
        man = json.load(open(path))
    except Exception:  # noqa: BLE001
        return {}
    out = {}
    for item in man.get('files') or []:
        if isinstance(item, dict) and item.get('path') and item.get('sha256'):
            out[item['path']] = str(item['sha256']).lower()
    return out


def check(rec, book, stem, books):
    """Why this record cannot be taken, or None if it can."""
    if not isinstance(rec, dict):
        return 'not a JSON object'
    if rec.get('book') != book:
        return f"book field {rec.get('book')!r} is not the drop folder {book!r}"
    if rec.get('id') != stem:
        return f"id field {rec.get('id')!r} is not the file name {stem!r}"
    missing = [k for k in REQUIRED if k not in rec]
    if missing:
        return f"missing key(s): {', '.join(missing)}"
    if not isinstance(rec.get('fails'), list) or not rec['fails']:
        return 'fails must be a non-empty list'
    before = rec.get('before') or {}
    if not isinstance(before, dict) or not before.get('prompt'):
        return 'before.prompt missing'
    if rec.get('after') is not None:
        after = rec['after']
        if not isinstance(after, dict) or not after.get('prompt'):
            return 'after.prompt missing'
        bad = APQ.unfair_after(after)
        if bad:
            return f'after refused: {bad}'
        if APQ.after_kind(after) == 'mcq':
            opts = after.get('options') or []
            if len({str(o).strip().lower() for o in opts}) < len(opts):
                return 'after.options duplicated'
        if not str(after.get('explanation') or '').strip():
            return 'after.explanation empty'
    elif not rec.get('needs-source'):
        return 'after is null and no needs-source reason given'
    if book not in books:
        return f'book {book!r} is not a pack'
    try:
        state, detail = APQ.apply_fix(book, rec, dry=True)
    except SystemExit as e:  # apply_fix raises SystemExit on a malformed after.why
        return f'apply refused: {e}'
    if state in ('applied', 'already', 'needs-source'):
        return None
    return f'apply would not use it ({state}): {detail}'


def load_state():
    if not os.path.exists(STATE):
        return {}
    try:
        return json.load(open(STATE)).get('batches') or {}
    except Exception:  # noqa: BLE001
        return {}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry', action='store_true')
    args = ap.parse_args()

    if not os.path.isdir(DROP):
        print('terry-collect: no drop directory, nothing to collect')
        return 0

    books = pack_books()
    state = load_state()
    pending = []
    for b, f in batches(books):
        declared = manifest_declared(os.path.join(DROP, b))
        seen = (state.get(b) or {}).get('files', 0)
        if declared is not None and len(f) < declared:
            print(f'terry-collect: batch {b} incomplete ({len(f)} of {declared} files on disk), '
                  'leaving it for the next pass')
            continue
        if b in state and declared is not None and seen >= declared:
            continue
        if b in state and declared is None and seen >= len(f):
            continue
        pending.append((b, f))
    if not pending:
        print('terry-collect: drop is empty')
        return 0

    SHIP.git('fetch', 'origin')
    if not SHIP.publish_lock_free() or not SHIP.repo_lock_free():
        if not SHIP.wait_for_locks(20):
            print('terry-collect: publish or repo lock held, holding the collection')
            return 0
    if SHIP.git('rev-parse', 'HEAD').strip() != SHIP.git('rev-parse', 'origin/main').strip():
        print('terry-collect: main is not level with origin/main, holding the collection')
        return 0
    if [p for p in SHIP.git('diff', '--cached', '--name-only').splitlines() if p]:
        print('terry-collect: index is not clean, holding the collection')
        return 0

    takes, same, collisions, rejected, done = [], [], [], [], {}
    for batch_id, files in pending:
        bdir = os.path.join(DROP, batch_id)
        man = manifest_hashes(bdir)
        b_take = b_same = b_col = b_rej = 0
        for book, stem, path in files:
            raw = read(path)
            tag = f'{batch_id}/{book}/{stem}.json'
            rel_man = f'question-fixes/{book}/{stem}.json'
            if rel_man in man and hashlib.sha256(raw).hexdigest() != man[rel_man]:
                rejected.append((tag, 'sha256 does not match the manifest'))
                b_rej += 1
                continue
            try:
                rec = json.loads(raw)
            except Exception as e:  # noqa: BLE001
                rejected.append((tag, f'unparseable json: {e}'))
                b_rej += 1
                continue
            why = check(rec, book, stem, books)
            if why:
                rejected.append((tag, why))
                b_rej += 1
                continue
            rel = f'{FIXES}/{book}/{stem}.json'
            cur = os.path.join(ROOT, rel)
            if os.path.exists(cur):
                curraw = read(cur)
                if curraw == raw:
                    same.append(rel)
                    b_same += 1
                    continue
                winner, crec = SHIP.judge_collision(rel, curraw, raw)
                crec['path'] = rel
                crec['batch'] = batch_id
                collisions.append(crec)
                if winner != 'muse':
                    rejected.append((tag, f'collision: {crec.get("reason", "main kept")}'))
                    b_rej += 1
                    continue
            takes.append((rel, batch_id, raw))
            b_take += 1
        done[batch_id] = {'files': b_take + b_same + b_col + b_rej, 'taken': b_take,
                          'identical': b_same, 'rejected': b_rej,
                          'declared': manifest_declared(bdir)}

    if args.dry:
        for rel, batch_id, _r in takes:
            print(f'  would take {rel} ({batch_id})')
        print(f'terry-collect: would take {len(takes)} of {len(pending)} batch(es) pending '
              f'({len(same)} identical, {len(collisions)} collisions, {len(rejected)} rejected)')
        for c in collisions:
            print(f'  collision {c.get("path")}: {c.get("verdict")} — {c.get("reason")}')
        for tag, why in rejected:
            print(f'  reject {tag}: {why}')
        return 0

    head = None
    pushed = True
    if takes:
        for rel, _b, raw in takes:
            dest = os.path.join(ROOT, rel)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, 'wb') as fh:
                fh.write(raw)
        SHIP.git('add', '-f', '--', *[rel for rel, _b, _r in takes])
        staged = [p for p in SHIP.git('diff', '--cached', '--name-only').splitlines() if p]
        extra = [p for p in staged if p not in {rel for rel, _b, _r in takes}]
        if extra:
            SHIP.git('reset', '--', *staged, check=False)
            raise SystemExit(f'terry-collect: refusing, index holds other files: {extra[:5]}')
        msg = '\n'.join([
            'Critics: collect Terry validated question fixes (mailbox)',
            '',
            f'{len(takes)} fix files collected from {len(pending)} batch(es) in the Terry mailbox.',
            f'Identical on main: {len(same)}. Collisions judged: {len(collisions)}; '
            f'kept main: {sum(1 for c in collisions if c.get("verdict") == "main")}; '
            f'kept Terry: {sum(1 for c in collisions if c.get("verdict") == "muse")}. Rejected: {len(rejected)}.',
        ])
        SHIP.git('commit', '-m', msg, '-m', 'Collector: Ella (terry mailbox)')
        push = subprocess.run(['git', '-C', ROOT, 'push', 'origin', 'main'], capture_output=True, text=True)
        pushed = push.returncode == 0
        head = SHIP.git('rev-parse', '--short', 'HEAD').strip()
        if not pushed:
            print(push.stderr.strip()[:400])

    ts = time.strftime('%Y%m%dT%H%M%SZ', time.gmtime())
    lines = [f'# Terry drop {ts}', '', f'main {head or "(unchanged)"}, pushed={pushed}', '',
             f'- batches read: {len(pending)}', f'- taken: {len(takes)}', f'- identical: {len(same)}',
             f'- collisions: {len(collisions)}', f'- rejected: {len(rejected)}', '']
    for c in collisions:
        lines.append(f"- collision {c.get('path')}: {c.get('verdict')} — {c.get('reason')}")
    for tag, why in rejected:
        lines.append(f'- rejected {tag}: {why}')
    for batch_id in done:
        dest = os.path.join(DROP, '_collected', ts, batch_id)
        os.makedirs(dest, exist_ok=True)
        with open(os.path.join(dest, 'REPORT.md'), 'w') as fh:
            fh.write('\n'.join(lines) + '\n')
    if pushed:
        old = {'batches': state}
        old['batches'].update(done)
        json.dump(old, open(STATE, 'w'), indent=1)

    for line in lines:
        print(line)
    say(f'read {len(pending)} batch(es): {len(takes)} taken, {len(collisions)} collisions, '
        f'{len(rejected)} rejected, commit {head or "-"}, pushed={pushed}')
    print(f'terry-collect: {"collected " + str(len(takes)) + " files, commit " + str(head) if takes else "nothing taken"}, '
          f'push={"ok" if pushed else "not needed" if not takes else "FAILED"}')
    return 0 if pushed else 1


if __name__ == '__main__':
    sys.exit(main())
