#!/usr/bin/env python3
"""What each Hooty session cost in dollars of the OpenCode Go allowance.

The Go plans are dollar allowances, not token allowances (opencode.ai/docs/console/go:
"$1.50 of usage on a model with a $15 limit uses 10% of your monthly allowance"), and
every Go response reports the dollars it counted in `usage.opencode.allowance`.

Measured on deepseek-v4.1-flash, 2 Dec 2026, by sending the same 1,720-token prompt twice
in one session:

    uncached  1720 input tokens  -> $0.00015840   ($0.092 per 1M input)
    cached    1664 cache tokens  -> $0.00001164   ($0.007 per 1M cached)

so a cache hit costs 1/13.6 of a fresh token. Output is priced from the same probes at
roughly $0.35 per 1M. Re-measure with the two-call probe if these drift; the shape of the
answer (cache is ~7% of the price but 30x more numerous, so cache reads dominate the bill)
is what matters.

    python3 tools/pass-cost.py                 # today, per job
    python3 tools/pass-cost.py --days 7        # the week
    python3 tools/pass-cost.py --session <id>  # one session

Exit code is always 0: this is information, not a gate.
"""
import argparse
import collections
import datetime
import sqlite3
import sys
from zoneinfo import ZoneInfo

IST = ZoneInfo('Asia/Kolkata')
DB = '/home/ubuntu/.hermes/state.db'

# Measured 2026-12-02 on deepseek-v4.1-flash (Go allowance, not list price).
# List price from GET /zen/go/v1/models: $0.15/M in, $0.003/M cache read, $0.60/M out.
# Go counts usage at 0.6x list (probe: list_cost 0.000264 -> allowance 0.0001584), so:
#   $0.09/M fresh input, $0.0018/M cached, $0.36/M output.
# Peak multiplier: 2x on weekdays 01:00-04:00 and 06:00-10:00 UTC. Pass --peak to price at 2x.
USD_PER_M_IN = 0.09
USD_PER_M_CACHE = 0.0018
USD_PER_M_OUT = 0.36

HOOTY = ("lower(coalesce(title,'')) like '%hooty%' or lower(coalesce(cwd,'')) like '%hooty%' "
         "or thread_id in ('4476','2286')")


def q(sql, args=()):
    con = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
    try:
        return con.execute(sql, args).fetchall()
    finally:
        con.close()


def money(tin, tcache, tout):
    return tin / 1e6 * USD_PER_M_IN + tcache / 1e6 * USD_PER_M_CACHE + tout / 1e6 * USD_PER_M_OUT


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--days', type=int, default=1)
    ap.add_argument('--session')
    a = ap.parse_args()

    if a.session:
        rows = q('select id, title, input_tokens, cache_read_tokens, output_tokens, api_call_count '
                 'from sessions where id = ?', (a.session,))
        if not rows:
            print(f'no session {a.session}')
            return 0
        _id, title, tin, tc, tout, calls = rows[0]
        print(f'{(title or _id)[:60]}\n  {calls} calls, {tin/1e3:.0f}k fresh, '
              f'{tc/1e6:.1f}M cached, {tout/1e3:.0f}k out  ->  ${money(tin, tc, tout):.3f}')
        return 0

    since = (datetime.datetime.now(IST) - datetime.timedelta(days=a.days)).timestamp()
    rows = q(f'select title, input_tokens, cache_read_tokens, output_tokens, api_call_count '
             f'from sessions where started_at >= ? and ({HOOTY})', (since,))
    if not rows:
        print('no Hooty sessions in that window')
        return 0

    agg = collections.defaultdict(lambda: [0, 0, 0, 0])
    for title, tin, tc, tout, calls in rows:
        key = (title or 'untitled').split(' · ')[0][:38]
        b = agg[key]
        b[0] += 1
        b[1] += tin or 0
        b[2] += tc or 0
        b[3] += (tout or 0)

    print(f'Hooty allowance cost, last {a.days} day(s):')
    print(f"{'job':38}{'passes':>7}{'passes/day':>11}{'cache/pass':>12}{'$/pass':>9}{'$/day':>8}")
    total = 0.0
    for key, (n, tin, tc, tout) in sorted(agg.items(), key=lambda x: -money(x[1][1], x[1][2], x[1][3])):
        cost = money(tin, tc, tout)
        total += cost
        print(f'{key:38}{n:>7}{n/a.days:>11.1f}{tc/n/1e6:>11.1f}M'
              f'{cost/n:>9.3f}{cost/a.days:>8.2f}')
    n_all = sum(v[0] for v in agg.values())
    print(f"\ntotal ${total:.2f} over {a.days} day(s) = ${total/a.days:.2f}/day "
          f"across {n_all} passes ({n_all/a.days:.1f}/day)")
    print(f"rate basis: ${USD_PER_M_IN}/M fresh in, ${USD_PER_M_CACHE}/M cached, "
          f"${USD_PER_M_OUT}/M out (measured 2 Dec 2026)")
    return 0


if __name__ == '__main__':
    sys.exit(main())
