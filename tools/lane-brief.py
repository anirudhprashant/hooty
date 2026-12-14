#!/usr/bin/env python3
"""Write a lane's pass brief: everything a pass needs to start work, and nothing else.

Why: a pass costs roughly calls x context, so every thousand tokens carried in context is paid
again on every call. PLAYBOOK.md is ~950 lines; reading it to find one item puts ~25k tokens in
context for the whole pass, which is the most expensive way to learn one line. This writes a
deterministic 3-6k-character brief instead: the last handoff, the lane's open defects, the gate
numbers it must not worsen, the budget left, and the queue head for that lane.

    python3 tools/lane-brief.py design          # writes work/qa/brief-design.md
    python3 tools/lane-brief.py teach --print   # to stdout instead

The brief is a summary, never the source of truth: if it does not name the item clearly, the lane
opens work/PLAYBOOK.md for the full text. Nothing here decides work; the queue does.
"""
import argparse
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QA = os.path.join(ROOT, 'work', 'qa')
PLAYBOOK = os.path.join(ROOT, 'work', 'PLAYBOOK.md')

# Which defect kinds a lane owns, and the audit numbers it must not make worse.
LANES = {
    'design':     {'kinds': ('design',), 'cares': 'design-audit 181/181, fold-audit 181/0',
                   'tools': 'tools/design-audit.mjs, tools/fold-audit.mjs, tools/play-lesson.mjs'},
    'teach':      {'kinds': ('teaching', 'text'), 'cares': 'lesson-audit 1,103 (823 same-shape / 616 no-interaction / 161 feedback-thin / 122 long-prompt, no-checkpoint 0), precheck-audit --packs 0',
                   'tools': 'tools/lesson-audit.mjs, tools/precheck-audit.py, tools/validate-pack.mjs'},
    'fix':        {'kinds': ('design', 'teaching', 'text'), 'cares': 'the same gate the verifier used for that item',
                   'tools': 'tools/play-lesson.mjs, and the tool the defect names'},
    'verify':     {'kinds': ('design', 'teaching', 'text', 'data', 'service'),
                   'cares': 'every open defect re-tested, live pack numbers',
                   'tools': 'tools/play-lesson.mjs, tools/design-audit.mjs, tools/lesson-audit.mjs'},
    'integrator': {'kinds': ('service', 'data'), 'cares': 'publish gates: text-gate, pack-counts, live check',
                   'tools': 'tools/publish.py, tools/pack-counts.py, tools/text-gate.py'},
}


def read(path, limit=None):
    try:
        with open(path, encoding='utf-8', errors='replace') as fh:
            text = fh.read()
    except OSError:
        return ''
    return text[:limit] if limit else text


QLABEL = re.compile(r'\*\*(Queue[^*\n]{0,60}?)\*\*\s*([^\n]*)')


def queue_line(paragraph):
    """The bold Queue line of a PLAYBOOK paragraph, label included, or ''."""
    m = QLABEL.search(paragraph or '')
    return (m.group(1) + ' ' + m.group(2)).strip() if m else ''


def queue_head(lane):
    """The newest queue paragraph from the top of PLAYBOOK matching the lane or Queue: line."""
    text = read(PLAYBOOK)
    if '## Queue, highest value first' in text:
        body_top, body_rest = text.split('## Queue, highest value first', 1)
    else:
        body_top, body_rest = text, ''
    top_paras = [p.strip() for p in re.split(r'\n\s*\n', body_top) if p.strip().startswith('**Added')]
    # The integrator's queue line has worn several bold shapes ("**Queue:** ...",
    # "**Queue, worst first: #423** ...", "**Queue next:** ..."); the old exact "**Queue:**" match
    # stopped finding any of them once the label grew words, so every lane's brief sat on the same
    # 13 Dec paragraph for two days. Read any bold label that starts with Queue, and judge the lane
    # on the clause that names it, so "remain teach's" in design's line is not read as teach's work.
    for p in top_paras:
        line = queue_line(p)
        if not line:
            continue
        for clause in line.split(';'):
            if not re.search(rf'\b{lane}\b', clause, re.I):
                continue
            if re.search(rf'\bremain\s+{lane}[’\']?s\b', clause, re.I):
                continue
            return p
    mine_top = [p for p in top_paras if re.search(rf'\({lane}\b', p, re.I)]
    if mine_top:
        return mine_top[0]
    with_q = [p for p in top_paras if '**Queue:' in p]
    if with_q:
        return with_q[0]
    if top_paras:
        return top_paras[0]
    paras = [p.strip() for p in re.split(r'\n\s*\n', body_rest) if p.strip().startswith('**Added')]
    mine = [p for p in paras if re.search(rf'\({lane}', p, re.I)] or paras
    return mine[0] if mine else ''


def defects_for(lane, limit=6):
    cfg = LANES[lane]
    entries = []
    try:
        data = json.load(open(os.path.join(QA, 'defects.json')))
        items = data['items'] if isinstance(data, dict) else data
    except (OSError, ValueError):
        return entries
    for it in items:
        if it.get('status') == 'open' and it.get('kind') in cfg['kinds']:
            entries.append(it)
    entries.sort(key=lambda i: i.get('found_at') or '')
    return entries[:limit]


def to_verify(limit=8):
    """Fixes marked fixed that no pass has confirmed on the live site yet, oldest first.

    The register had 49 of these sitting for two days or more (10 Dec): a fix enters 'fixed' and
    nothing brings it back to a live check, so the claim decays instead of closing. The integrator
    is the only pass allowed to mark 'verified', so the list goes in its brief every pass.
    """
    try:
        items = json.load(open(os.path.join(QA, 'defects.json')))['items']
    except (OSError, ValueError, KeyError):
        return []
    fixed = [i for i in items if i.get('status') == 'fixed']
    fixed.sort(key=lambda i: i.get('found_at') or '')
    return fixed[:limit]


def budget_line():
    try:
        out = subprocess.run(['/usr/bin/python3', os.path.join(ROOT, 'tools/hooty-budget.py'), '--json'],
                             capture_output=True, text=True, timeout=90).stdout.strip().splitlines()
        d = json.loads(out[-1])
        left = max(0.0, d['daily_usd'] - d['today_usd'])
        return (f"today ${d['today_usd']:.2f} of ${d['daily_usd']:.2f} used, "
                f"${left:.2f} left this slice; month ${d['month_usd']:.2f} of ${d['monthly_usd']:.2f}")
    except Exception:  # noqa: BLE001 - a missing number must not block a brief
        return 'budget number unavailable; run tools/hooty-budget.py before starting'


def handoff(lane, max_lines=90):
    text = read(os.path.join(QA, f'handoff-{lane}.md'))
    if not text:
        return '(no handoff yet)'
    lines = text.strip().splitlines()
    return '\n'.join(lines[:max_lines] + (['…'] if len(lines) > max_lines else []))


def build_brief(lane):
    cfg = LANES[lane]
    parts = [f'# {lane} brief\n',
             'Generated by `tools/lane-brief.py`. Start here, then open `work/PLAYBOOK.md` only '
             'for the full text of the item this names.\n',
             f'## Budget\n{budget_line()}\n',
             f'## What your lane must not worsen\n{cfg["cares"]}\nTools: {cfg["tools"]}\n']
    head = queue_head(lane)
    if head:
        qline = queue_line(head)
        block = '## Queue head for this lane (from PLAYBOOK)\n'
        if qline:
            # The paragraph's own first 900 chars are the integrator's narrative; the queue sentence
            # sits at its end and used to be cut off. Put the sentence first so it cannot be missed.
            block += 'Queue line: ' + qline[:600] + '\n\nExcerpt: '
        block += head[:900] + '\n'
        parts.append(block)
    defects = defects_for(lane)
    if defects:
        parts.append('## Open defects in your kinds, oldest first')
        for d in defects:
            parts.append(f"- #{d.get('id')} [{d.get('kind')}] {d.get('title','')[:140]}  @ {d.get('where','')[:90]}")
        parts.append('')
    if lane == 'integrator':
        waiting = to_verify()
        if waiting:
            parts.append('## Fixed, waiting on a live check (you are the only pass that can close these)')
            for d in waiting:
                parts.append(f"- #{d.get('id')} [{d.get('kind')}] {d.get('title','')[:120]}  @ {d.get('where','')[:80]}")
            parts.append('Verify from the live site and mark them `verified` with what you saw; if one is '
                         'still broken, `reopen` it with the reason. Eight a pass clears the pile.\n')
    if lane == 'integrator':
        parts.append('## Before you merge\n'
                     'Run `python3 tools/merge-check.py` and read it: a branch that carries another lane\'s file '
                     'is not merged as it stands (the pre-commit hook can be bypassed, and a lane that merged '
                     'main can carry a file it did not write). Send the file back to its owner via '
                     'work/PLAYBOOK.md, or take it out of the branch, and say which.\n')
        parts.append('## Prove the work moved something\n'
                     'After the publish, run `python3 tools/progress-ledger.py --record` and put the deltas it '
                     'reports for question faults and lesson flags in your report. A pass that leaves both flat '
                     'says so instead of implying progress.\n')
    parts.append(f'## Last handoff for this lane\n{handoff(lane)}\n')
    parts.append('## Rules that cost money\n'
                 '- Under ~50 tool calls and an hour: cost is calls x context, so the tail of a '
                 'long pass is the expensive part.\n'
                 '- One call that returns ten things, not ten calls that return one. Never paste a '
                 'whole pack or a whole audit log into the conversation.\n'
                 '- One item, finished, committed, handoff written. Half a card is worse than none.\n')
    return '\n'.join(parts)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('lane', choices=sorted(LANES))
    ap.add_argument('--print', dest='to_stdout', action='store_true')
    a = ap.parse_args()
    brief = build_brief(a.lane)
    if a.to_stdout:
        print(brief)
        return 0
    path = os.path.join(QA, f'brief-{a.lane}.md')
    os.makedirs(QA, exist_ok=True)
    with open(path, 'w') as fh:
        fh.write(brief)
    print(f'{path}  ({len(brief)} chars, about {len(brief)//4} tokens)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
