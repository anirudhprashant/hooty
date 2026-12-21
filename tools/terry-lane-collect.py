#!/usr/bin/env python3
"""Collect, gate and merge Terry's design / teach / fix / text-repair lane drops into main.

A drop is /home/terry/bridge/hooty-lanes/<batch-id>/ with manifest.json, files/<repo-path> and
notes.md (spec: work/qa/terry-lane-spec.md).  One drop carries full replacement files, so the
checks are closed and cheap:

  shape (manifest, sha256, bytes, batch id = directory name)
  ownership (tools/ownership-gate.py --lane <lane> --files ...)
  base still current (old_sha256 == sha256 of the file on main now; new files must be absent)
  real change (sha256 differs from old_sha256)
  no forbidden path (public/content, public/books, .git, another lane, work/qa/defects.json ...)

A batch that passes is written into the working tree, committed under its batch id and pushed.
The lane gate itself (design audit, lesson audit, text gate) is run by the integrator's publish
pass, not here: this tool only refuses what it can prove is wrong.  A file that fails one check
is rejected on its own; the rest of the batch is still taken, and the report says why.

  python3 tools/terry-lane-collect.py [--root DIR] [--dry] [--wait N]
"""
import argparse
import fcntl
import hashlib
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import time

ROOT = os.environ.get('TERRY_COLLECT_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DROP = os.environ.get('TERRY_LANE_DROP') or '/home/terry/bridge/hooty-lanes'
FORBIDDEN_PREFIXES = ('public/content/', 'public/books/', '.git/', 'work/qa/defects.json',
                      'work/TEAM.md', 'work/PLAYBOOK.md', 'work/qa/QUESTION-BAR.md',
                      'cron-checkpoint-summary.md')
LANES = ('design', 'teach', 'fix', 'text-repair')
# ownership-gate's owner name differs from the drop lane name for text-repair (space vs hyphen).
LANE_OWNER = {'design': 'design', 'teach': 'teach', 'fix': 'fix', 'text-repair': 'text repair'}
MAX_FILES = 12
MAX_BYTES = 5 * 1024 * 1024


def say(msg):
    print(msg, flush=True)


def git(*args, check=True):
    r = subprocess.run(['git', '-C', ROOT] + list(args), capture_output=True, text=True)
    if check and r.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr.strip()[:200]}")
    return r


def sha256_bytes(b):
    return hashlib.sha256(b).hexdigest()


def load_owner_gate():
    spec = importlib.util.spec_from_file_location('ownership_gate', os.path.join(ROOT, 'tools/ownership-gate.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def publish_lock_free():
    path = os.path.join(ROOT, 'work/qa/.publish.lock')
    if not os.path.exists(path):
        return True
    with open(path, 'a') as fh:
        try:
            fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
            fcntl.flock(fh, fcntl.LOCK_UN)
            return True
        except BlockingIOError:
            return False


def repo_lock_free():
    r = subprocess.run(['bash', os.path.expanduser('~/agent-workspace/hooty-env/ella-lock.sh'), 'status'],
                       capture_output=True, text=True)
    out = (r.stdout + r.stderr).lower()
    return 'held' not in out or 'free' in out


def wait_for_locks(minutes):
    end = time.time() + minutes * 60
    while time.time() < end:
        if publish_lock_free() and repo_lock_free():
            return True
        time.sleep(20)
    return False


def check_batch(bdir, owner_mod):
    """(ok_files, rejected) for one batch directory. Each item: dict(path, ...)."""
    name = os.path.basename(bdir.rstrip('/'))
    taken, rejected, notes = [], [], []
    mpath = os.path.join(bdir, 'manifest.json')
    if not os.path.exists(mpath):
        return [], [{'path': '*', 'why': 'no manifest.json'}], {'batch': name}
    try:
        man = json.load(open(mpath))
    except Exception as e:
        return [], [{'path': '*', 'why': f'manifest does not parse: {e}'}], {'batch': name}
    if man.get('batch_id') != name:
        return [], [{'path': '*', 'why': f"batch_id {man.get('batch_id')} != directory {name}"}], {'batch': name}
    lane = man.get('lane')
    if lane not in LANES:
        return [], [{'path': '*', 'why': f'lane {lane!r} not one of {LANES}'}], {'batch': name, 'lane': lane}
    files = man.get('files') or []
    if len(files) > MAX_FILES:
        return [], [{'path': '*', 'why': f'{len(files)} files, over the {MAX_FILES}-file cap'}], {'batch': name}
    total = 0
    for f in files:
        p = f.get('path') or ''
        rel = os.path.join('files', p)
        src = os.path.join(bdir, rel)
        if not os.path.exists(src):
            rejected.append({'path': p, 'why': 'file missing from drop'})
            continue
        raw = open(src, 'rb').read()
        total += len(raw)
        if f.get('sha256') != sha256_bytes(raw):
            rejected.append({'path': p, 'why': 'sha256 in manifest does not match the bytes'})
            continue
        if f.get('bytes') not in (None, len(raw)):
            rejected.append({'path': p, 'why': f"bytes {f.get('bytes')} != {len(raw)}"})
            continue
        if p.startswith('/') or '..' in p.split('/'):
            rejected.append({'path': p, 'why': 'path escapes the repo'})
            continue
        if any(p == pre or p.startswith(pre) for pre in FORBIDDEN_PREFIXES):
            rejected.append({'path': p, 'why': 'forbidden path'})
            continue
        owner = owner_mod.owner_of(p)
        if owner and owner != LANE_OWNER.get(lane, lane):
            # one documented exception: the fix lane may repair the single card's source
            if not (lane == 'fix' and p.startswith('work/') and '/ch' in p):
                rejected.append({'path': p, 'why': f'belongs to {owner}'})
                continue
        cur = os.path.join(ROOT, p)
        cur_bytes = open(cur, 'rb').read() if os.path.exists(cur) else None
        cur_sha = sha256_bytes(cur_bytes) if cur_bytes is not None else None
        if f.get('old_sha256') != cur_sha:
            rejected.append({'path': p, 'why': 'drift: old_sha256 is not the copy on main now'})
            continue
        if cur_sha == sha256_bytes(raw):
            rejected.append({'path': p, 'why': 'no change (same bytes as main)'})
            continue
        taken.append({'path': p, 'bytes': raw, 'notes': f.get('role', 'changed')})
    if total > MAX_BYTES:
        return [], [{'path': '*', 'why': f'{total} bytes, over the 5 MB cap'}], {'batch': name, 'lane': lane}
    return taken, rejected, {'batch': name, 'lane': lane, 'manifest': man}


def append_handoff(meta, bdir, taken_paths, sha, arrive):
    """Keep work/qa/handoff-<lane>.md the rolling pass report the integrator reads."""
    lane = meta.get('lane')
    if not lane:
        return None
    notes_path = os.path.join(bdir, 'notes.md')
    body = open(notes_path).read().strip() if os.path.exists(notes_path) else '(no notes.md in the drop)'
    dest = os.path.join(ROOT, f'work/qa/handoff-{lane}.md')
    block = [f"\n## Terry drop {meta['batch']} - {arrive} (commit {sha})",
             f"files: {', '.join(taken_paths)}", body, ""]
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, 'a') as fh:
        fh.write('\n'.join(block) + '\n')
    return dest


def write_report(batch, taken_paths, rejected, commit, arrive, tree_only=(), extra=()):
    out = os.path.join(DROP, '_collected', time.strftime('%Y%m%dT%H%M%SZ', time.gmtime()), batch)
    os.makedirs(out, exist_ok=True)
    lines = [f"# terry-lane-collect: {batch}", f"collected {arrive}", ""]
    lines.append(f"taken: {len(taken_paths)}")
    for p in taken_paths:
        lines.append(f"  {p}" + ("  (tree only: gitignored, not committed)" if p in tree_only else ""))
    lines.append(f"rejected: {len(rejected)}")
    for r in rejected:
        lines.append(f"  {r['path']} — {r['why']}")
    lines.append(f"commit: {commit or 'none'}")
    for line in extra:
        lines.append(line)
    open(os.path.join(out, 'REPORT.md'), 'w').write("\n".join(lines) + "\n")
    return out


def run_text_repair():
    """After a text-repair drop is in the tree: re-cut the Kannada books and apply the rules.

    Two scripts, no agent tokens. `ktbs-book --all` re-parses every book into lesson cuts, and
    `kannada-repair --apply` puts back every line the (possibly new) rules now convert. The cuts
    land under teach-owned, gitignored `work/<book>/kn/` paths and are never committed here.
    """
    out = []
    for cmd in (['tools/ktbs-book.py', '--all'], ['tools/kannada-repair.py', '--apply']):
        r = subprocess.run([sys.executable, os.path.join(ROOT, cmd[0])] + cmd[1:],
                           capture_output=True, text=True, cwd=ROOT)
        err = (r.stderr or '').strip().splitlines()
        stdout = (r.stdout or '').strip().splitlines()
        tail = (stdout[-1] if stdout else (err[-1] if err else ''))[:200]
        msg = f"{' '.join(cmd)}: rc={r.returncode} — {tail}"
        say('terry-lane-collect: text-repair ' + msg)
        out.append('text-repair step: ' + msg)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', default=DROP)
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--wait', type=int, default=0)
    args = ap.parse_args()

    if not os.path.isdir(args.root):
        say('terry-lane-collect: no drop directory at ' + args.root)
        return 0
    batches = sorted(d for d in os.listdir(args.root)
                     if os.path.isdir(os.path.join(args.root, d)) and not d.startswith('_') and not d.startswith('.'))
    if not batches:
        say('terry-lane-collect: drop is empty')
        return 0
    if os.environ.get('TERRY_COLLECT_NO_LOCKS') != '1' and (not publish_lock_free() or not repo_lock_free()):
        if not (args.wait and wait_for_locks(args.wait)):
            say('terry-lane-collect: publish or repo lock held, holding collection')
            return 0
    owner_mod = load_owner_gate()
    done = 0
    for b in batches:
        bdir = os.path.join(args.root, b)
        taken, rejected, meta = check_batch(bdir, owner_mod)
        arrive = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
        if not taken:
            say(f"terry-lane-collect: {b}: nothing taken ({len(rejected)} rejected)")
            for r in rejected:
                say(f"   {r['path']} — {r['why']}")
            if not args.dry:
                shutil.move(bdir, os.path.join(args.root, '_collected',
                                               time.strftime('%Y%m%dT%H%M%SZ', time.gmtime()), b))
            continue
        if args.dry:
            say(f"terry-lane-collect: {b}: would take {len(taken)}, reject {len(rejected)}")
            for t in taken:
                say(f"   take {t['path']}")
            for r in rejected:
                say(f"   reject {r['path']} — {r['why']}")
            continue
        # the paths we are about to overwrite must be clean, or we would clobber someone's edit
        dirty = git('status', '--porcelain', '--', *[t['path'] for t in taken]).stdout.strip()
        if dirty:
            say('terry-lane-collect: a target file has uncommitted changes, holding the batch')
            say('   ' + dirty.splitlines()[0][:120])
            continue
        for t in taken:
            dest = os.path.join(ROOT, t['path'])
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, 'wb') as fh:
                fh.write(t['bytes'])
        extra = run_text_repair() if meta.get('lane') == 'text-repair' else []
        paths = [t['path'] for t in taken]
        # work/ and sources/ are gitignored on purpose (NCERT copyright): a teach or fix drop edits
        # those sources in the tree and there is nothing in git to add for them. Commit only the
        # tracked paths; `git add` on an ignored path raises and used to lose the whole batch
        # (seen 21 Dec: work/science/ch11/explore.json written, add failed, retry then saw drift).
        tracked = [p for p in paths if git('check-ignore', '-q', '--', p, check=False).returncode != 0]
        if tracked:
            git(*(['add'] + tracked))
            msg = f"Terry drop {b}" + (f" (lane {meta.get('lane')})" if meta.get('lane') else "")
            git('commit', '-o', '-m', msg, '--', *tracked)
            sha = git('rev-parse', '--short', 'HEAD').stdout.strip()
            push = git('push', 'origin', 'main', check=False)
            if push.returncode != 0:
                say('terry-lane-collect: pushed? ' + push.stderr.strip()[:160])
        else:
            # tree-only batch: the sources live in this tree, not in GitHub
            sha = git('rev-parse', '--short', 'HEAD').stdout.strip()
        out = write_report(b, paths, rejected, sha, arrive, tree_only=[p for p in paths if p not in tracked],
                           extra=extra)
        append_handoff(meta, bdir, paths, sha, arrive)
        shutil.move(bdir, os.path.join(args.root, '_collected', sha))
        say(f"terry-lane-collect: {b}: taken {len(paths)}, rejected {len(rejected)}, commit {sha}")
        for r in rejected:
            say(f"   reject {r['path']} — {r['why']}")
        say('   report: ' + out)
        done += 1
    return 0 if done >= 0 else 1


if __name__ == '__main__':
    raise SystemExit(main())
