#!/usr/bin/env python3
"""Keep the Hooty team inside its slice of the OpenCode Go allowance.

The facts this is built on (researched 2026-12-02 from GET /zen/go/v1/models and the Go docs):

  deepseek-v4.1-flash    $100/month Go allowance
  list price             $0.15/M input, $0.003/M cache read, $0.60/M output
  Go counts usage at     0.6x list  ->  $0.09 / $0.0018 / $0.36 per million
  peak multiplier        2x on weekdays 01:00-04:00 and 06:00-10:00 UTC

Anirudh shares that $100 across every project, so Hooty gets a slice, not the pot.

    python3 tools/hooty-budget.py              # today and this month, in dollars
    python3 tools/hooty-budget.py --check      # exit 1 when today's slice is spent
    python3 tools/hooty-budget.py --enforce    # pause/resume the team's cron jobs

`--enforce` is what the hourly cron runs: when today's spend reaches the daily cap it pauses
the team's lane jobs, and at the start of a new day (spend back to zero) it resumes exactly
the jobs it paused. State lives in ~/.hermes/state/hooty-budget.json so a resume never wakes
a job that was paused by hand.
"""
import argparse
import datetime
import json
import os
import sqlite3
import subprocess
import sys
from zoneinfo import ZoneInfo

IST = ZoneInfo('Asia/Kolkata')
UTC = datetime.timezone.utc
DB = '/home/ubuntu/.hermes/state.db'
PROFILES = '/home/ubuntu/.hermes/profiles'
CONFIG = os.path.expanduser('~/agent-workspace/hooty-build/work/qa/budget.json')
STATE = os.path.expanduser('~/.hermes/state/hooty-budget.json')

# measured 2026-12-02
USD_IN, USD_CACHE, USD_OUT = 0.09, 0.0018, 0.36

# The team's jobs. Kept here rather than discovered, so a new job is a conscious decision.
LANES = {
    # 'bef7b64d4018': 'design',  # moved to Terry
    # '9c70c69f3991': 'teach',   # moved to Terry
    # 'f227a039aaf7': 'critic maths',   # moved to Muse
    'd5fbe248bac5': 'verify',
    # '49f1cfb63689': 'fix',    # moved to Terry
    # '3253cdd96942': 'critic english', # moved to Muse
    # '1ca54ea61826': 'critic hindi',   # moved to Muse
    # '73d17efb105b': 'critic science', # moved to Muse
    # '42b512ee4440': 'critic sst',     # moved to Muse
}

HOOTY = ("(lower(coalesce(cwd,'')) like '%hooty%' "
         "or lower(coalesce(title,'')) like 'hooty team%' "
         "or lower(coalesce(title,'')) like 'hooty short%') "
         "and coalesce(billing_base_url,'') not like '%open-design%' "
         "and coalesce(billing_base_url,'') not like '%freeai.com%' ")


def load_config():
    cfg = {'daily_usd': 1.00, 'monthly_usd': 30.0, 'note': 'Hooty slice of the $100 Go allowance'}
    try:
        with open(CONFIG) as fh:
            cfg.update(json.load(fh))
    except (OSError, ValueError):
        pass
    return cfg


def peak_factor(when):
    """2x on weekdays 01:00-04:00 and 06:00-10:00 UTC."""
    if when.weekday() >= 5:
        return 1.0
    hour = when.hour + when.minute / 60
    if 1 <= hour < 4 or 6 <= hour < 10:
        return 2.0
    return 1.0


def sessions_since(lo):
    """Every Hooty session on this box since lo, across profiles."""
    rows = []
    dbs = [DB] + [os.path.join(PROFILES, p, 'state.db') for p in sorted(os.listdir(PROFILES))] \
        if os.path.isdir(PROFILES) else [DB]
    for path in dbs:
        if not os.path.exists(path):
            continue
        try:
            con = sqlite3.connect(f'file:{path}?mode=ro', uri=True)
            got = con.execute(
                f'select title, input_tokens, cache_read_tokens, output_tokens, started_at '
                f'from sessions where started_at >= ? and ({HOOTY})', (lo,)).fetchall()
            con.close()
        except sqlite3.Error:
            continue
        for title, tin, tc, tout, started in got:
            when = datetime.datetime.fromtimestamp(started or 0, UTC)
            cost = ((tin or 0) / 1e6 * USD_IN + (tc or 0) / 1e6 * USD_CACHE
                    + (tout or 0) / 1e6 * USD_OUT) * peak_factor(when)
            rows.append({'title': title or 'untitled', 'at': when, 'cost': cost,
                         'cache': tc or 0, 'fresh': tin or 0, 'out': tout or 0})
    return rows


def spend(rows):
    return sum(r['cost'] for r in rows)


def day_bounds():
    now = datetime.datetime.now(IST)
    start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    return start, now


def month_start():
    now = datetime.datetime.now(IST)
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def report(cfg, quiet=False):
    start, now = day_bounds()
    today = sessions_since(start.timestamp())
    month = sessions_since(month_start().timestamp())
    d, m = spend(today), spend(month)
    dc, mc = cfg['daily_usd'], cfg['monthly_usd']
    if quiet:
        return d, m
    print(f'Hooty allowance, {now:%d %b %Y %H:%M} IST')
    print(f'  today   ${d:.3f} of ${dc:.2f}   ({len(today)} sessions'
          f'{", " + str(round(100*d/dc)) + "% of the daily slice" if dc else ""})')
    print(f'  month   ${m:.2f} of ${mc:.2f}   ({len(month)} sessions, {round(100*m/mc) if mc else 0}% of the monthly slice)')
    print(f'  rates   ${USD_IN}/M fresh, ${USD_CACHE}/M cached, ${USD_OUT}/M out, 2x in peak hours')
    top = sorted(today, key=lambda r: -r['cost'])[:5]
    if top:
        print('  biggest today:')
        for r in top:
            print(f'    ${r["cost"]:.3f}  {r["at"]:%H:%M}  {r["title"][:52]}  ({r["cache"]/1e6:.1f}M cache)')
    return d, m


def load_state():
    try:
        return json.load(open(STATE))
    except (OSError, ValueError):
        return {'paused': []}


def save_state(s):
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    tmp = STATE + '.tmp'
    with open(tmp, 'w') as fh:
        json.dump(s, fh, indent=1)
    os.replace(tmp, STATE)


def cron(cmd, job_id):
    import shutil
    hermes_bin = shutil.which('hermes') or '/home/ubuntu/.local/bin/hermes'
    return subprocess.run([hermes_bin, 'cron', cmd, job_id], capture_output=True, text=True, timeout=120)


def enforce(cfg):
    d, m = report(cfg, quiet=True)
    state = load_state()
    over = d >= cfg['daily_usd'] or m >= cfg['monthly_usd']
    why = (f'${d:.2f} of ${cfg["daily_usd"]:.2f} today' if d >= cfg['daily_usd']
           else f'${m:.2f} of ${cfg["monthly_usd"]:.2f} this month')
    notes = []
    if over:
        for job_id, lane in LANES.items():
            r = cron('pause', job_id)
            if r.returncode == 0 and lane not in [x.split(':')[0] for x in state['paused']]:
                state['paused'].append(f'{lane}:{job_id}')
                notes.append(f'paused {lane}')
        if notes:
            save_state(state)
            print(f'Hooty budget: {why} spent - ' + ', '.join(notes))
    else:
        if state['paused']:
            kept = []
            for entry in state['paused']:
                lane, _, job_id = entry.partition(':')
                r = cron('resume', job_id)
                if r.returncode == 0:
                    notes.append(f'resumed {lane}')
                else:
                    kept.append(entry)
            state['paused'] = kept
            save_state(state)
            if notes:
                print(f'Hooty budget: new day, ${d:.2f} spent - ' + ', '.join(notes))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--enforce', action='store_true')
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()

    cfg = load_config()
    if a.enforce:
        return enforce(cfg)
    d, m = report(cfg)
    if a.json:
        print(json.dumps({'today_usd': round(d, 4), 'month_usd': round(m, 4), **cfg}))
    if a.check and d >= cfg['daily_usd']:
        print(f'Hooty budget: DAILY SLICE SPENT (${d:.2f} of ${cfg["daily_usd"]:.2f}). '
              f'Do nothing further today; hand over what you have.')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
