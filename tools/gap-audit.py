#!/usr/bin/env python3
"""gap-audit.py - what the Hooty team leaves behind.

Every lane reports its own pass. None of them reports the work that falls between the
lanes: repairs outrunning discoveries, rewrites the apply queue refuses forever, chapters
built but never served, cards that exist in the source and not in the pack. This measures
those and nothing else, so the next pass can be aimed instead of guessed.

  python3 tools/gap-audit.py              ranked report to stdout, writes work/qa/GAPS.md
  python3 tools/gap-audit.py --json       also write work/qa/gaps.json
  python3 tools/gap-audit.py --brief      one line per gap, for a cron; empty when all clear

Exit 0 always: findings go to stdout, a non-zero exit would read as a crash in a no_agent job.
"""
import glob
import json
import os
import re
import subprocess
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QA = os.path.join(ROOT, 'work', 'qa')
PACKS = os.path.join(ROOT, 'public', 'content', 'packs')
NOW = datetime.now(timezone.utc)

GAPS = []          # (severity, key, headline, detail, owner)


def add(severity, key, headline, detail, owner):
    GAPS.append({'severity': severity, 'key': key, 'headline': headline,
                 'detail': detail, 'owner': owner})


def packs():
    out = {}
    for p in sorted(glob.glob(os.path.join(PACKS, '*', 'pack.json'))):
        book = os.path.basename(os.path.dirname(p))
        try:
            d = json.load(open(p, encoding='utf-8'))
        except (OSError, ValueError):
            continue
        chapters = []
        for u in d.get('units', []):
            for ch in u.get('chapters', []):
                lessons = ch.get('lessons', [])
                chapters.append({'id': ch.get('id') or '',
                                 'lessons': [{'id': l.get('id'),
                                              'cards': len(l.get('activities') or [] if isinstance(l.get('activities'), list) else [])} for l in lessons],
                                 'cards': sum(len(l.get('activities') or []) if isinstance(l.get('activities'), list) else 0 for l in lessons)})
        out[book] = {'chapters': chapters,
                     'lessons': sum(len(c['lessons']) for c in chapters),
                     'cards': sum(c['cards'] for c in chapters)}
    return out


# ---------------------------------------------------------------- A. the defect register
def check_register():
    path = os.path.join(QA, 'defects.json')
    try:
        items = json.load(open(path, encoding='utf-8'))['items']
    except (OSError, ValueError, KeyError) as e:
        add('high', 'register', 'The defect register cannot be read', str(e), 'integrator')
        return {}
    by = Counter(i.get('status') for i in items)

    def when(it):
        for k in ('found_at', 'at'):
            v = it.get(k)
            if not v:
                continue
            s = str(v).strip()
            for parse in (lambda x: datetime.fromisoformat(x.replace(' ', 'T')),
                          lambda x: datetime.strptime(x, '%Y-%m-%d %H:%M'),
                          lambda x: datetime.strptime(x, '%Y-%m-%d')):
                try:
                    d = parse(s)
                    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
                except ValueError:
                    continue
        return None

    open_items = [i for i in items if i.get('status') == 'open']
    ages = [(NOW - when(i)).days for i in open_items if when(i)]
    old = sorted((((NOW - when(i)).days, i.get('id'), (i.get('title') or '')[:60])
                  for i in open_items if when(i)), key=lambda x: x[0])[-5:]
    stale_fixed = []
    for i in items:
        if i.get('status') != 'fixed':
            continue
        stamp = when(i)
        if stamp and (NOW - stamp).days >= 2:
            stale_fixed.append((i.get('id'), (NOW - stamp).days, (i.get('title') or '')[:70]))

    if ages:
        add('high' if len(open_items) > 60 else 'medium', 'register-open',
            f"{len(open_items)} defects open, {by.get('fixed', 0)} fixed but unverified, "
            f"{by.get('verified', 0)} verified",
            (f"median open age {sorted(ages)[len(ages) // 2]}d, oldest "
             + ', '.join(f"#{i} {a}d" for a, i, _t in reversed(old))), 'fix lane')
    if stale_fixed:
        add('medium', 'register-unverified',
            f"{len(stale_fixed)} fixes have sat unverified for 2+ days",
            '; '.join(f"#{i} {a}d {t}" for i, a, t in stale_fixed[:6]), 'verify lane')
    return {'open': len(open_items), 'fixed': by.get('fixed', 0), 'verified': by.get('verified', 0),
            'open_age_days': sorted(ages)}


# ---------------------------------------------------------------- B. discovery vs repair
def check_flow():
    path = os.path.join(QA, 'defects.log')
    per = defaultdict(Counter)
    try:
        for line in open(path, encoding='utf-8', errors='replace'):
            m = re.match(r'(\d{4}-\d{2}-\d{2}) \d{2}:\d{2} (\w+) #(\d+)', line)
            if m:
                per[m.group(1)][m.group(2)] += 1
    except OSError:
        return {}
    days = sorted(per)[-7:]
    adds = sum(per[d]['add'] for d in days)
    fixes = sum(per[d]['fixed'] for d in days)
    verifies = sum(per[d]['verified'] for d in days)
    if adds > fixes:
        add('high', 'flow',
            f"the team finds faster than it repairs: {adds} filed vs {fixes} fixed "
            f"in the last {len(days)} days",
            f"{(adds - fixes) / max(len(days), 1):.1f} new defects a day net; "
            f"{verifies} verified, so {fixes - verifies} fixes are still waiting on a live check",
            'fix lane (capacity)')
    return {'days': len(days), 'filed': adds, 'fixed': fixes, 'verified': verifies}


# ---------------------------------------------------------------- C. the apply queue's residue
def check_queue():
    files = glob.glob(os.path.join(QA, 'question-fixes', '*', '*.json'))
    tally = {}
    try:
        out = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'apply-question-fixes.py'),
                              '--all', '--dry'], cwd=ROOT, capture_output=True, text=True, timeout=600)
        last = [l for l in out.stdout.strip().splitlines() if l.startswith('would apply')]
        if last:
            line = last[-1]
            for m in re.finditer(r'(would apply|already in place|needs source|missing|refused) (\d+)', line):
                tally[m.group(1)] = int(m.group(2))
    except (subprocess.SubprocessError, OSError) as e:
        add('medium', 'queue-run', 'the apply queue could not be dry-run', str(e), 'integrator')
    refused = tally.get('refused', 0)
    missing = tally.get('missing', 0)
    if refused or missing:
        add('high' if refused + missing > 40 else 'medium', 'queue-residue',
            f"{refused} queued rewrites are refused and {missing} point at nothing, every publish",
            f"{len(files)} fix files on disk; the same {refused} are re-refused every pass, so nobody has "
            f"read why they fail. They need one pass to classify and either repair the fix or close it.",
            'fix lane / critic')
    return {'files': len(files), **tally}


# ---------------------------------------------------------------- D. built vs served
def norm_chapter(cid):
    m = re.match(r'^(ch\d+)', cid or '')
    return m.group(1) if m else (cid or '')


def index_chapters(book):
    """The chapter numbers the source book actually has, or None when there is no index on disk.

    A `work/<book>/chNN` directory is not proof that the chapter exists: a failed attempt leaves one
    behind. hindi-g8 has nine chapters numbered 1,2,4..10 and hindi-g10 eleven numbered 1..8,10..12, so
    `ch03` and `ch09` were reported as "books short a chapter" for two days when nothing was missing.
    """
    path = os.path.join(ROOT, 'sources', book, 'index.json')
    if not os.path.exists(path):
        return None
    try:
        data = json.load(open(path))
    except (OSError, ValueError):
        return None
    return {f"ch{c['chapter']:02d}" for c in data.get('chapters', []) if c.get('chapter')}


def chapter_gaps(chdirs, listed, live):
    """Split chapter directories into real gaps and stray attempts, and add chapters never attempted.

    chdirs: directories present for the book; listed: chapter ids the source has (or None);
    live: chapter ids the published pack serves.
    """
    gaps, stray = [], []
    for c in chdirs:
        if norm_chapter(c) in live:
            continue
        if listed is not None and norm_chapter(c) not in listed:
            stray.append(c)                                  # the book has no such chapter
        else:
            gaps.append(c)
    if listed is not None:
        have = {norm_chapter(c) for c in chdirs}
        gaps += [c for c in sorted(listed) if c not in live and c not in have]
    return gaps, stray


def check_books(pk):
    rows, strays = [], []
    for wdir in sorted(glob.glob(os.path.join(ROOT, 'work', '*'))):
        book = os.path.basename(wdir)
        chdirs = sorted(os.path.basename(d) for d in glob.glob(os.path.join(wdir, 'ch*')) if os.path.isdir(d))
        if not chdirs or book not in pk:
            continue
        live = {norm_chapter(c['id']) for c in pk[book]['chapters']}
        missing, stray = chapter_gaps(chdirs, index_chapters(book), live)
        strays += [f'{book}/{c}' for c in stray]
        if not missing:
            continue
        why = []
        for c in missing:
            ship = glob.glob(os.path.join(wdir, c, 'ship', '*.json'))
            if not ship:
                log = os.path.join(wdir, f'run-{c}.log')
                tail = ''
                if os.path.exists(log):
                    tail = open(log, encoding='utf-8', errors='replace').read().strip().splitlines()[-1:]
                why.append(f"{c} never built ({tail[0][:90] if tail else 'no log'})")
            else:
                why.append(f"{c} built {len(ship)} lessons but not served")
        rows.append((book, missing, why))
    if rows:
        add('high', 'books',
            f"{len(rows)} books are served one or more chapters short",
            '; '.join(f"{b}: " + ', '.join(w) for b, _, w in rows[:6]), 'build runner / teach')
    if strays:
        add('low', 'stray-build-dirs',
            f"{len(strays)} build directories are for chapters the source book does not have",
            f"{', '.join(strays[:8])} - a failed attempt left them; they are not a content gap",
            'build runner')
    return [{'book': b, 'missing': m, 'why': w} for b, m, w in rows]


# ---------------------------------------------------------------- E. cards lost between source and pack
def check_card_loss(pk):
    losses = []
    for wdir in sorted(glob.glob(os.path.join(ROOT, 'work', '*'))):
        book = os.path.basename(wdir)
        if book not in pk:
            continue
        live_cards = {norm_chapter(c['id']): c['cards'] for c in pk[book]['chapters']}
        for cdir in sorted(glob.glob(os.path.join(wdir, 'ch*'))):
            cname = os.path.basename(cdir)
            if not os.path.isdir(cdir):
                continue
            total = 0
            for f in glob.glob(os.path.join(cdir, 'ship', '*.json')):
                try:
                    d = json.load(open(f, encoding='utf-8'))
                except (OSError, ValueError):
                    continue
                total += len(d.get('activities') or [])
            served = live_cards.get(norm_chapter(cname))
            if served is None or not total:
                continue
            if total - served >= 10:
                losses.append((book, cname, total, served))
    if losses:
        total_lost = sum(t - s for _, _, t, s in losses)
        add('high' if total_lost > 500 else 'medium', 'card-loss',
            f"{total_lost} cards written in the sources are not in any pack ({len(losses)} chapters)",
            '; '.join(f"{b}/{c}: {t} written, {s} served" for b, c, t, s in losses[:6]),
            'integrator (assembler trim)')
    return [{'book': b, 'chapter': c, 'written': t, 'served': s} for b, c, t, s in losses]


# ---------------------------------------------------------------- F. Kannada
def check_kannada():
    damaged = 0
    files = 0
    for p in glob.glob(os.path.join(ROOT, 'work', 'kannada*', 'kn', 'ch*.json')):
        try:
            d = json.load(open(p, encoding='utf-8'))
        except (OSError, ValueError):
            continue
        n = len(d.get('damaged') or [])
        if n:
            damaged += n
            files += 1
    if damaged:
        add('medium', 'kannada', f"{damaged} Kannada lines are still unreadable in {files} lesson files",
            'no Kannada lesson ships while its prose carries Latin-1 residue; the repair lane cannot '
            'reach zero without a rule for the torn word at a line end (defect #334)', 'text repair')
    return {'damaged_lines': damaged, 'files': files}


def check_ledger():
    """The ledger must carry the build that is live, or the 'is it better' answer is stale."""
    path = os.path.join(QA, 'progress.jsonl')
    try:
        rows = [json.loads(l) for l in open(path, encoding='utf-8') if l.strip()]
    except (OSError, ValueError):
        add('medium', 'ledger', 'no progress ledger at all', 'run tools/progress-ledger.py --record', 'integrator')
        return {}
    newest = rows[-1] if rows else {}
    try:
        import urllib.request
        req = urllib.request.Request('https://hooty.org/content/build.json',
                                     headers={'User-Agent': 'Mozilla/5.0'})
        live = json.load(urllib.request.urlopen(req, timeout=20))
    except Exception:                                  # noqa: BLE001 - offline is not a finding
        return {'rows': len(rows)}
    live_short = (live.get('commit') or '')[:8]
    if live_short and newest.get('build') != live_short:
        add('medium', 'ledger',
            f"the live build {live_short} has no ledger row (newest row is {newest.get('build') or 'none'})",
            'a publish went out without recording its numbers, so progress cannot be proved for it; '
            'run tools/progress-ledger.py --record', 'integrator')
    return {'rows': len(rows), 'live': live_short, 'newest': newest.get('build')}


def main():
    pk = packs()
    reg = check_register()
    flow = check_flow()
    queue = check_queue()
    books = check_books(pk)
    cards = check_card_loss(pk)
    kann = check_kannada()
    ledger = check_ledger()

    order = {'high': 0, 'medium': 1, 'low': 2}
    GAPS.sort(key=lambda g: order.get(g['severity'], 3))

    brief = '--brief' in sys.argv
    if brief:
        for g in GAPS:
            print(f"{g['severity'].upper()}: {g['headline']} [{g['owner']}]")
        return 0

    lines = ['# What the team leaves behind', '',
             f"Measured {NOW:%Y-%m-%d %H:%M} UTC from {len(pk)} live packs, the defect register, "
             f"the apply queue and the sources. Nothing here is a lane's own report.", '']
    if not GAPS:
        lines.append('No gaps: register clear, queue applies clean, every built chapter served, no card loss.')
    for g in GAPS:
        lines += [f"## {g['severity'].upper()} - {g['headline']}", '',
                  f"**Owner:** {g['owner']}", '', g['detail'], '']
    lines += ['## The numbers behind it', '',
              f"- register: {reg}", f"- flow, last week: {flow}", f"- apply queue: {queue}",
              f"- books short: {len(books)}", f"- card loss: {len(cards)} chapters",
              f"- Kannada: {kann}", f"- progress ledger: {ledger}", '']
    report = '\n'.join(lines)
    os.makedirs(QA, exist_ok=True)
    open(os.path.join(QA, 'GAPS.md'), 'w', encoding='utf-8').write(report)
    if '--json' in sys.argv:
        json.dump({'at': NOW.isoformat(), 'gaps': GAPS, 'numbers': {
            'register': reg, 'flow': flow, 'queue': queue, 'books': books,
            'card_loss': cards, 'kannada': kann, 'ledger': ledger}},
            open(os.path.join(QA, 'gaps.json'), 'w', encoding='utf-8'), indent=1)
    print(report)
    return 0


if __name__ == '__main__':
    sys.exit(main())
