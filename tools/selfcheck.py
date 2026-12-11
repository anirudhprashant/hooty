#!/usr/bin/env python3
"""Prove the machinery around the Hooty team still works, before it is needed.

Everything here is an assertion about a thing that has already broken once somewhere else: a cron
that quietly stopped, a key rotator that spent one account to zero, a budget gate that would pause
the team and never resume it, a schedule that drifted into the 2x peak window. It runs daily and
prints nothing when everything is healthy, so a message from it always means something real.

    python3 tools/selfcheck.py            # silent when green, prints failures, exit 1 on any
    python3 tools/selfcheck.py --verbose  # print every check and its evidence

Checks:
  1  budget.json parses and the caps make sense
  2  tools/hooty-budget.py answers with today <= month, both non-negative
  3  the hourly gate wrapper exists and is executable
  4  all seven lane jobs exist, are enabled, and none is scheduled inside a 2x window
  5  the rotator spreads sessions across both keys when both are available
  6  the rotator never sends a session to a cooling key while another is free
  7  a key whose cooldown has passed comes back into rotation (the 9 Dec case)
  8  the rotator service is up and answers /rotator/health
  9  the allowance endpoint answers for at least one key, and reports its windows
 10  both hourly crons (budget gate, allowance meter) are present and enabled
"""
import datetime
import importlib.util
import json
import glob
import os
import re
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JOBS = '/home/ubuntu/.hermes/cron/jobs.json'
ROTATOR = '/home/ubuntu/apps/opencode-rotator/rotator.py'
KEYS = os.path.expanduser('~/.hermes/opencode-keys.env')
LANE_IDS = {
    'design': 'bef7b64d4018', 'teach': '9c70c69f3991', 'critic-maths': 'f227a039aaf7',
    'critic-english': '3253cdd96942', 'critic-hindi': '1ca54ea61826',
    'critic-science': '73d17efb105b', 'critic-sst': '42b512ee4440',
    'repair': '4d1dd81d7117', 'verify': 'd5fbe248bac5', 'fix': '49f1cfb63689',
    'integrator': '5d42a68983a6',
}
OPTIONAL_PAUSED = {'repair'}
PEAK = ((1, 4), (6, 10))          # UTC hour ranges that bill 2x on weekdays

results = []


def check(name, fn):
    try:
        ok, detail = fn()
    except Exception as exc:  # noqa: BLE001 - a crash is a failed check, with its reason
        ok, detail = False, f'{type(exc).__name__}: {exc}'
    results.append((name, ok, detail))
    return ok


def load_jobs():
    raw = json.load(open(JOBS))
    jobs = raw if isinstance(raw, list) else raw.get('jobs', [])
    return {j.get('id') or j.get('job_id'): j for j in jobs}


def key_map():
    out = {}
    for line in open(KEYS):
        line = line.strip()
        if '=' in line and not line.startswith('#'):
            k, _, v = line.partition('=')
            out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def load_rotator():
    spec = importlib.util.spec_from_file_location('rotator_under_test', ROTATOR)
    if spec is None or spec.loader is None:
        raise RuntimeError(f'cannot load {ROTATOR}')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# --------------------------------------------------------------------------- checks
def c_budget_file():
    cfg = json.load(open(os.path.join(ROOT, 'work/qa/budget.json')))
    ok = 0 < cfg['daily_usd'] <= cfg['monthly_usd']
    return ok, f"daily ${cfg['daily_usd']:.2f}, monthly ${cfg['monthly_usd']:.2f}"


def c_budget_tool():
    r = subprocess.run(['/usr/bin/python3', os.path.join(ROOT, 'tools/hooty-budget.py'), '--json'],
                       capture_output=True, text=True, timeout=120)
    d = json.loads(r.stdout.strip().splitlines()[-1])
    ok = 0 <= d['today_usd'] <= d['month_usd'] + 0.01
    return ok, f"today ${d['today_usd']:.3f}, month ${d['month_usd']:.2f}"


def c_gate_wrapper():
    p = os.path.expanduser('~/.hermes/scripts/hooty_budget_enforce.sh')
    ok = os.path.isfile(p) and os.access(p, os.X_OK)
    return ok, p


def utc_hours(minute, hours_field):
    """Cron runs in IST; peak windows are UTC. Convert each listed hour, carrying the half hour."""
    out = []
    for h in hours_field.split(','):
        h = h.strip()
        if not h.isdigit():
            continue
        total = (int(h) * 60 + minute) - (5 * 60 + 30)      # IST -> UTC
        total %= 24 * 60
        out.append((total // 60, total % 60))
    return out


def c_schedules():
    jobs = load_jobs()
    problems, seen = [], []
    for lane, jid in LANE_IDS.items():
        j = jobs.get(jid)
        if not j:
            problems.append(f'{lane} job missing')
            continue
        if not j.get('enabled'):
            if lane in OPTIONAL_PAUSED:
                seen.append(f'{lane} (paused)')
                continue
            problems.append(f'{lane} is paused')
        expr = (j.get('schedule') or {}).get('expr') if isinstance(j.get('schedule'), dict) else j.get('schedule')
        m = re.match(r'^(\d+)\s+(\S+)\s', expr or '')
        if not m:
            problems.append(f'{lane} schedule unreadable: {expr}')
            continue
        minute, hours_field = int(m.group(1)), m.group(2)
        if hours_field == '*':
            problems.append(f'{lane} runs every hour')
            continue
        for uh, um in utc_hours(minute, hours_field):
            for lo, hi in PEAK:
                if lo <= uh < hi:
                    problems.append(f'{lane} at {uh:02d}:{um:02d} UTC is inside the 2x window')
        seen.append(f"{lane} {[(f'{h:02d}:{m:02d}') for h, m in utc_hours(minute, hours_field)]}UTC")
    return not problems, '; '.join(problems) or ', '.join(seen)


def c_rotation_spreads():
    mod = load_rotator()
    keys = [{'id': 1, 'key': 'a', 'label': 'k1', 'tail': 'a'},
            {'id': 2, 'key': 'b', 'label': 'k2', 'tail': 'b'}]
    saved = dict(mod.STATE.get('cooldown') or {})
    mod.STATE['cooldown'] = {}
    try:
        firsts = {mod.order_keys(keys, f'session-{i}')[0]['id'] for i in range(40)}
        # stickiness: one session must always land on the same key
        picks = {mod.order_keys(keys, 'stable-session')[0]['id'] for _ in range(10)}
    finally:
        mod.STATE['cooldown'] = saved
    ok = firsts == {1, 2} and len(picks) == 1
    return ok, f'first choices across 40 sessions: {sorted(firsts)}; sticky={len(picks) == 1}'


def c_rotation_respects_cooldown():
    mod = load_rotator()
    keys = [{'id': 1, 'key': 'a', 'label': 'k1', 'tail': 'a'},
            {'id': 2, 'key': 'b', 'label': 'k2', 'tail': 'b'}]
    saved = dict(mod.STATE.get('cooldown') or {})
    future = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=1)).isoformat()
    mod.STATE['cooldown'] = {'2': future}
    try:
        choices = {mod.order_keys(keys, f's{i}')[0]['id'] for i in range(20)}
    finally:
        mod.STATE['cooldown'] = saved
    return choices == {1}, f'with key 2 cooling, first choice was {sorted(choices)}'


def c_rotation_recovers():
    """The 9 Dec case: once a cooldown has passed, that key must come back by itself."""
    mod = load_rotator()
    keys = [{'id': 1, 'key': 'a', 'label': 'k1', 'tail': 'a'},
            {'id': 2, 'key': 'b', 'label': 'k2', 'tail': 'b'}]
    saved = dict(mod.STATE.get('cooldown') or {})
    past = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=1)).isoformat()
    mod.STATE['cooldown'] = {'2': past}
    try:
        # an expired cooldown must not bench the key
        available = mod._cooling(2) is None
        firsts = {mod.order_keys(keys, f's{i}')[0]['id'] for i in range(40)}
    finally:
        mod.STATE['cooldown'] = saved
    return available and firsts == {1, 2}, f'expired cooldown ignored={available}, first choices {sorted(firsts)}'


def c_rotator_service():
    with urllib.request.urlopen('http://127.0.0.1:8238/rotator/health', timeout=10) as r:
        d = json.loads(r.read())
    return d.get('ok') is True and d.get('keys', 0) >= 1, f"{d}"


def c_allowance_endpoint():
    """At least one key must answer /usage; report what the windows say either way."""
    keys = key_map()
    lines, any_ok = [], False
    for i in (1, 2):
        k = keys.get(f'OPENCODE_GO_KEY_{i}')
        if not k:
            continue
        req = urllib.request.Request(
            'https://opencode.ai/inference/go/v1/usage',
            headers={'Authorization': f'Bearer {k}', 'Accept': 'application/json',
                     'User-Agent': 'hermes-selfcheck/1.0'})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                u = json.loads(r.read())['usage']
        except Exception as exc:  # noqa: BLE001
            lines.append(f'key{i}: {type(exc).__name__}')
            continue
        any_ok = True
        lines.append(f"key{i}: monthly {u['monthly']['percent']}% {u['monthly']['status']}, "
                     f"weekly {u['weekly']['percent']}%")
    return any_ok, '; '.join(lines) or 'no keys configured'


def c_hourly_crons():
    jobs = load_jobs()
    want = {'adb82185afb2': 'budget gate', '6664960dae98': 'allowance meter'}
    missing = [n for jid, n in want.items() if jid not in jobs or not jobs[jid].get('enabled')]
    return not missing, 'both enabled' if not missing else f'missing or paused: {missing}'


def c_brief_scripts():
    """Every lane that reads the playbook must get its brief injected by its own job."""
    jobs = load_jobs()
    want = {'bef7b64d4018': 'design', '9c70c69f3991': 'teach', '49f1cfb63689': 'fix',
            'd5fbe248bac5': 'verify', '5d42a68983a6': 'integrator'}
    problems = []
    for jid, lane in want.items():
        j = jobs.get(jid) or {}
        script = str(j.get('script') or '')
        if f'hooty_brief_{lane}' not in script:
            problems.append(f'{lane} has no brief script ({script or "none"})')
            continue
        wrapper = os.path.expanduser(f'~/.hermes/scripts/hooty_brief_{lane}.sh')
        if not (os.path.isfile(wrapper) and os.access(wrapper, os.X_OK)):
            problems.append(f'{lane} wrapper missing or not executable')
    briefs = [f for f in os.listdir(os.path.join(ROOT, 'work/qa')) if f.startswith('brief-')]
    if len(briefs) < 5:
        problems.append(f'only {len(briefs)} briefs written')
    return not problems, '; '.join(problems) or f'5 lanes wired, {len(briefs)} briefs on disk'


def c_quality_gate():
    """A publish must refuse a build whose questions got worse; prove the wiring, not the intention."""
    gate = os.path.join(ROOT, 'tools/quality-gate.py')
    publish = open(os.path.join(ROOT, 'tools/publish.py')).read()
    baseline = os.path.join(ROOT, 'work/qa/quality-baseline.json')
    problems = []
    if not os.path.isfile(gate):
        problems.append('quality-gate.py missing')
    if 'quality-gate.py' not in publish:
        problems.append('publish.py does not call the quality gate')
    if not os.path.isfile(baseline):
        problems.append('no quality baseline')
    else:
        b = json.load(open(baseline))
        if not b.get('questions'):
            problems.append('baseline has no questions')
    return not problems, '; '.join(problems) or 'publish refuses a worse build, baseline present'


def _lane_rail(jobs, want):
    """Return (rail, problems): which provider the seven lanes actually share."""
    rails, problems = set(), []
    for jid, tier in want.items():
        j = jobs.get(jid) or {}
        prov = str(j.get('provider') or '')
        model = str(j.get('model') or '')
        rails.add(prov)
        if prov == 'opendesign':
            need = 'deepseek-v4.1-flash-eco' if tier == 'eco' else 'deepseek-v4.1-flash'
        elif prov == 'opencode-go':
            need = 'deepseek-v4.1-flash'
        else:
            problems.append(f'{jid} on unexpected provider {prov or "(none)"}')
            continue
        if model != need:
            problems.append(f'{jid} should be {need} on {prov}, is {model}')
    if len(rails) > 1:
        problems.append(f'lanes split across {sorted(rails)}')
    return (rails.pop() if len(rails) == 1 else None), problems


def c_opendesign():
    """The lane rail must be wired, correctly split, and actually answering.

    opendesign is the intended dedicated home, but its wallet is empty (402) and
    the eco model is not entitled (403); on 2026-12-07 the lanes moved to the
    shared opencode-go rotator to keep publishing. Either rail passes, and a dead
    rail fails. A note records when opendesign is the reason.
    """
    import urllib.request
    problems, note = [], ''
    cfg = open(os.path.expanduser('~/.hermes/config.yaml')).read()
    for frag in ('opendesign:', 'amr-link.open-design.ai/v1', 'opencode-go:'):
        if frag not in cfg:
            problems.append(f'config missing {frag}')
    env = {}
    for line in open(os.path.expanduser('~/.hermes/.env')):
        if '=' in line and not line.strip().startswith('#'):
            k, v = line.split('=', 1)
            env[k.strip()] = v.strip()
    want = {'bef7b64d4018': 'eco', '4d1dd81d7117': 'eco', '49f1cfb63689': 'eco',
            '9c70c69f3991': 'eco', 'f227a039aaf7': 'flash', 'd5fbe248bac5': 'flash',
            '5d42a68983a6': 'flash'}
    rail, probs = _lane_rail(load_jobs(), want)
    problems += probs
    od_key = env.get('OPENDESIGN_API_KEY')
    if rail == 'opendesign' and not od_key:
        problems.append('OPENDESIGN_API_KEY unset')
    live = 'not tested'
    if rail and not problems:
        url = 'http://127.0.0.1:8238/v1/chat/completions' if rail == 'opencode-go' \
            else 'https://amr-link.open-design.ai/v1/chat/completions'
        key = (env.get('OPENCODE_GO_API_KEY') if rail == 'opencode-go' else od_key) or ''
        body = json.dumps({'model': 'deepseek-v4.1-flash',
                           'messages': [{'role': 'user', 'content': 'ok'}],
                           'max_tokens': 8}).encode()
        req = urllib.request.Request(
            url, data=body,
            headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json',
                     'x-opencode-session': 'rot-selfcheck', 'User-Agent': 'hermes-selfcheck/1.0'})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                live = f'live {r.status} on {rail}'
                if r.status != 200:
                    problems.append(f'{rail} answered {r.status}')
        except Exception as e:
            problems.append(f'{rail} call failed: {type(e).__name__} {str(e)[:80]}')
        if rail != 'opendesign':
            note = '; opendesign unfunded (402), lanes on shared opencode-go rail'
        # opendesign funding is a cost signal, not a lane fault
        if od_key and rail == 'opencode-go':
            od = urllib.request.Request(
                'https://amr-link.open-design.ai/v1/chat/completions', data=body,
                headers={'Authorization': 'Bearer ' + od_key, 'Content-Type': 'application/json',
                         'User-Agent': 'hermes-selfcheck/1.0'})
            try:
                urllib.request.urlopen(od, timeout=15)
                note = '; opendesign funded again — move lanes back when convenient'
            except Exception:
                pass
    return not problems, '; '.join(problems) or f'7 lanes split eco/flash, {live}{note}'




def c_lanes_isolated():
    """No two passes may touch the same checkout, and the gate that enforces it must be installed.

    Two agents editing one tree is how a working file is replaced by a half-finished one; the
    ownership hook was silently off for a week because ~/.gitconfig pointed core.hooksPath at a
    directory that does not exist (found 9 Dec). This asserts the layout rather than trusting it.
    """
    problems = []
    try:
        env = {k: v for k, v in os.environ.items() if k not in ('GIT_DIR', 'GIT_WORK_TREE')}
        out = subprocess.run(['git', '-C', ROOT, 'worktree', 'list', '--porcelain'],
                             capture_output=True, text=True, timeout=20, env=env).stdout
    except (OSError, subprocess.SubprocessError) as e:
        return False, f'could not list worktrees: {e}'
    cur, pairs = None, []
    for line in out.splitlines():
        if line.startswith('worktree '):
            cur = line.split(' ', 1)[1].strip()
        elif line.startswith('branch ') and cur:
            pairs.append((cur, line.split(' ', 1)[1].strip().replace('refs/heads/', '')))
    for index, (path, branch) in enumerate(pairs):
        m = re.search(r'hooty-wt/([\w-]+)$', path)
        if not m:
            # git lists the main worktree first; anything else without a lane name is a stray checkout
            if index == 0 and branch != 'main':
                problems.append(f'the main worktree is on {branch}, not main')
            elif index:
                problems.append(f'{path} is not a lane worktree but sits on {branch}')
            continue
        want = f'shift/{m.group(1)}'
        if branch != want:
            problems.append(f'{m.group(1)} is on {branch}, not {want}')
    seen = {}
    for _path, branch in pairs:
        seen[branch] = seen.get(branch, 0) + 1
    for branch, n in seen.items():
        if n > 1:
            problems.append(f'{n} worktrees are on {branch}')
    try:
        hooks = subprocess.run(['git', '-C', ROOT, 'config', '--get', 'core.hooksPath'],
                               capture_output=True, text=True, timeout=10, env=env).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        hooks = ''
    if hooks and not hooks.endswith('.git/hooks'):
        problems.append(f'core.hooksPath is {hooks}: the ownership gate never runs')
    if not os.path.exists(os.path.join(ROOT, '.git', 'hooks', 'pre-commit')):
        problems.append('no pre-commit ownership hook installed')
    return not problems, '; '.join(problems) or f'{len(pairs)} worktrees isolated, ownership gate installed'


DOUBLED_MATRA = re.compile(r'([\u093E-\u094C\u0962-\u0963])\1+')


def doubled_matras_in(text):
    """Every place a Hindi vowel sign is doubled, which is never a correct spelling.

    "हरी-भरीी" shipped in the hindi-g8 Haridwar summary and no gate looked inside a word: hindi-scan wants a
    whole broken shape and text-gate compares against the baseline, so a doubled ी in an otherwise real
    word passed both. The summary is carried over from the previous pack, so it stayed.
    """
    return DOUBLED_MATRA.findall(text or '')


def c_no_doubled_matras():
    packs = sorted(glob.glob(os.path.join(ROOT, 'public', 'content', 'packs', '*', 'pack.json')))
    if not packs:
        return False, 'no packs on disk to scan'
    bad = []
    for path in packs:
        try:
            text = open(path, encoding='utf-8').read()
        except OSError as e:
            bad.append(f'{os.path.basename(os.path.dirname(path))}: {e}')
            continue
        hits = doubled_matras_in(text)
        if hits:
            bad.append(f'{os.path.basename(os.path.dirname(path))}: {len(hits)} doubled vowel signs')
    return not bad, '; '.join(bad) or f'{len(packs)} packs, no doubled vowel sign anywhere'


def _shared_owner_problems(touched):
    """touched: {path: {lanes}} -> complaints about a file two lanes may both write."""
    import importlib.util
    spec = importlib.util.spec_from_file_location(
        'ownership_gate', os.path.join(ROOT, 'tools', 'ownership-gate.py'))
    if spec is None or spec.loader is None:
        raise RuntimeError('cannot load tools/ownership-gate.py')
    gate = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gate)
    problems = []
    for path, lanes in sorted(touched.items()):
        if len(lanes) < 2:
            continue
        owner = gate.owner_of(path)
        if owner is None:
            problems.append(f'{path} is written by {", ".join(sorted(lanes))} and has no owner')
        elif owner in lanes:
            others = ', '.join(sorted(lanes - {owner}))
            problems.append(f'{path} is owned by {owner} and also written by {others}')
    return problems


def c_shared_files_owned():
    """No file may be editable by two lanes unless the ownership table names one of them as owner.

    Found 10 Dec: tools/play-lesson.mjs, checkpoint-match.py and checkpoint_text.py had no owner, and
    every lane that runs the walker is free to edit it, so two passes could rewrite the same helper with
    nothing to stop them. Only a lane's own commits count (merging main in is not authorship).
    """
    env = {k: v for k, v in os.environ.items() if k not in ('GIT_DIR', 'GIT_WORK_TREE')}

    def git(*args, timeout=30):
        return subprocess.run(['git', '-C', ROOT, *args], capture_output=True, text=True,
                              timeout=timeout, env=env).stdout

    branches = [b for b in git('for-each-ref', '--format=%(refname:short)', 'refs/heads').split()
                if b.startswith('shift/')]
    touched = {}
    for branch in branches:
        lane = branch.split('/', 1)[1]
        for line in git('log', '--no-merges', '--name-only', '--pretty=format:', branch,
                        '--not', 'main').splitlines():
            path = line.strip()
            if path.startswith(('tools/', 'public/')):
                touched.setdefault(path, set()).add(lane)
    problems = _shared_owner_problems(touched)
    if not touched:
        # Every lane branch is level with main: after a merge there is nothing unmerged to audit, and calling
        # that a failure made this check red for hours while the tree was correct.
        return True, 'every lane is level with main, nothing unmerged to audit'
    return not problems, '; '.join(problems) or f'{len(touched)} lane-owned files, no file shared without an owner'


CHECKS = [
    ('budget.json sane', c_budget_file),
    ('budget tool answers', c_budget_tool),
    ('gate wrapper executable', c_gate_wrapper),
    ('lane schedules enabled and off-peak', c_schedules),
    ('rotation spreads sessions', c_rotation_spreads),
    ('rotation respects cooldowns', c_rotation_respects_cooldown),
    ('rotation recovers after reset', c_rotation_recovers),
    ('rotator service up', c_rotator_service),
    ('allowance endpoint answers', c_allowance_endpoint),
    ('hourly crons present', c_hourly_crons),
    ('lane briefs wired', c_brief_scripts),
    ('publish refuses worse questions', c_quality_gate),
    ('opendesign lanes answer', c_opendesign),
    ('lanes isolated, ownership gate installed', c_lanes_isolated),
    ('no file shared without an owner', c_shared_files_owned),
    ('no doubled Hindi vowel sign in a pack', c_no_doubled_matras),
]


def main():
    verbose = '--verbose' in sys.argv
    for name, fn in CHECKS:
        check(name, fn)
    bad = [(n, d) for n, ok, d in results if not ok]
    if verbose:
        for n, ok, d in results:
            print(f"{'PASS' if ok else 'FAIL'}  {n}: {d}")
        return 1 if bad else 0
    if bad:
        print('Hooty selfcheck FAILED:')
        for n, d in bad:
            print(f'  {n}: {d}')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
