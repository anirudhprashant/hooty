#!/bin/bash
# lane-run.sh <lane> [--check] - start a lane's cron pass, but never two at once.
#
# On 10 Dec this exact mistake ran two teach passes in the same worktree for 28 minutes: the 12:00
# scheduled run was still alive but the scheduler had marked it 'unknown' after a gateway hiccup, so a
# manual `hermes cron run` looked safe. A lane has no lock of its own (only the integrator takes the
# repo lock), so the only guard is to look before starting.
#
#   bash tools/lane-run.sh teach --check     # say whether a pass could start, change nothing
#   bash tools/lane-run.sh teach             # start it in the background if clear
set -u
LANE=${1:-}
case "$LANE" in
  design)     JOB=bef7b64d4018 ;;
  teach)      JOB=9c70c69f3991 ;;
  verify)     JOB=d5fbe248bac5 ;;
  fix)        JOB=49f1cfb63689 ;;
  integrator) JOB=5d42a68983a6 ;;
  critic)     JOB=f227a039aaf7 ;;
  critic-hindi)   JOB=1ca54ea61826 ;;
  critic-english) JOB=3253cdd96942 ;;
  critic-science) JOB=73d17efb105b ;;
  critic-maths)   JOB=f227a039aaf7 ;;
  critic-sst)     JOB=42b512ee4440 ;;
  text-repair)    JOB=4d1dd81d7117 ;;
  *) echo "usage: lane-run.sh <design|teach|verify|fix|integrator|critic|critic-hindi|critic-english|critic-science|critic-maths|critic-sst|text-repair> [--check]"; exit 2 ;;
esac

# 1. the ledger: a run that is running, or one the scheduler lost track of, is a live run
LIVE=$(DB=${LANE_RUN_DB:-$HOME/.hermes/cron/executions.db} JOB=$JOB python3 - <<'PY'
import datetime, os, sqlite3, sys
db, job = os.environ['DB'], os.environ['JOB']
try:
    con = sqlite3.connect(f'file:{db}?mode=ro', uri=True)
    cut = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).isoformat()
    rows = con.execute("select status, started_at from executions where job_id = ? and status in "
                       "('running','unknown') and started_at > ? order by started_at desc",
                       (job, cut)).fetchall()
    print(f'{rows[0][0]} since {rows[0][1][:16]}' if rows else '')
except Exception as e:                                    # noqa: BLE001
    print(f'cannot read the ledger: {e}')
PY
)

# 2. an agent process whose working directory is the lane worktree is a live pass even when the ledger
#    is wrong. Only python/node/hermes count: a leftover interactive shell sitting in the directory is
#    not a pass (and checking every process's cwd caught exactly that on the first run).
for cwd in /proc/[0-9]*/cwd; do
  pid=${cwd#/proc/}; pid=${pid%/cwd}
  [ "$(readlink "$cwd" 2>/dev/null)" = "$HOME/agent-workspace/hooty-wt/$LANE" ] || continue
  # a tool host (the code kernel, the terminal wrapper) is not an agent pass, even though it is python
  tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null | grep -q 'hermes_kernel_runner\|hermes_tools' && continue
  case "$(cat /proc/$pid/comm 2>/dev/null)" in
    python*|node|hermes*) LIVE="${LIVE:+$LIVE; }process $pid working in hooty-wt/$LANE"; break ;;
  esac
done

if [ -n "$LIVE" ]; then
  echo "refusing to start $LANE: $LIVE"
  exit 1
fi
if [ "${2:-}" = "--check" ]; then
  echo "$LANE is clear to start (job $JOB)"
  exit 0
fi
echo "starting $LANE (job $JOB) in the background"
setsid hermes cron run "$JOB" >/tmp/lane-run-$LANE.log 2>&1 &
echo "pid $! log /tmp/lane-run-$LANE.log"
