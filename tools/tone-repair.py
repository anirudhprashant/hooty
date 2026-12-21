#!/usr/bin/env python3
"""Repair the absolute-qualifier leak in a book's multiple-choice options.

`tools/option-tone-audit.py` measures the leak: an MCQ leaks when the correct option carries no
absolute ("only", "every", "must", "always", "without", "never") and at least one wrong option does.
A child who never read the chapter can often pick the one option that reads like a normal sentence.
The rule (work/PLAYBOOK.md, 28 Nov) is that no option, right or wrong, carries an absolute unless
the absolute is the point of the question. Deleting the word is NOT a repair — "Only iron nails
can sink" becomes the true claim "Iron nails can sink" — so every replacement is a different wrong
belief a child could hold, which the page rules out.

This is authoring, one chapter at a time: the model reads the chapter's own pages and rewrites only
the leaking distractors; a second read judges every new distractor against the same pages and drops
anything it cannot defend back to the original. It edits `work/<book>/chNN/ship/N.json` and
`chNN/deep.json` only (never `public/content/packs`), and every before/after is written to
`work/qa/tone-repair-<book>.json`.

  python3 tools/tone-repair.py social-science-g7 --dry
  python3 tools/tone-repair.py social-science-g7 --chapter 2 --workers 2
  python3 tools/tone-repair.py social-science-g7 --workers 4
"""
import argparse
import concurrent.futures
import glob
import json
import os
import re
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK_DIR = {'class6-science': 'science', 'class6-sst': 'sst6'}
import llm_route  # noqa: E402
from meta_questions import is_meta  # noqa: E402

ABS = re.compile(r'\b(only|every|must|always|without|never)\b', re.I)
BANNED = re.compile(r'not quite|try again|try it again|incorrect|that is wrong|wrong answer|'
                    r'read (the page|the text|the lesson|it) again|you are wrong', re.I)
BANNED_WHY = re.compile(r'\b(the page|the text|the book|the lesson|according to the page)\b', re.I)
SYSTEM = ('You are an experienced NCERT teacher rewriting wrong options of multiple-choice questions. '
          'You never invent a fact and you never make a wrong option true.')
RETRY_NOTE = (
    "\n\nNOTE: your previous answer for these questions was rejected because a `why` line named "
    "its source (\"the lesson says ...\", \"the text says ...\"). A child should read the fact itself, "
    "not where it came from. Answer these questions again: in EVERY `why` line do not use the words "
    "page, text, book, lesson or chapter, and never \"according to\"; state the fact directly, e.g. "
    "\"People turn materials into resources using technology\", not \"the lesson says people turn ...\"."
)

FIELDS = ('id', 'prompt', 'options', 'answer', 'flag', 'why')


def words(s):
    return len(re.findall(r"[A-Za-z\u0900-\u097F']+", s or ''))


def leaks(options, answer):
    """The indexes of wrong options that carry an absolute, when the key carries none."""
    if not isinstance(options, list) or len(options) < 3:
        return []
    if not isinstance(answer, int) or not (0 <= answer < len(options)):
        return []
    key = options[answer]
    if not isinstance(key, str) or ABS.search(key):
        return []
    return [i for i, o in enumerate(options) if i != answer and isinstance(o, str) and ABS.search(o)]


def page_text(lesson):
    return '\n\n'.join((a.get('body') or a.get('text') or '').strip()
                       for a in (lesson.get('activities') or [])
                       if a.get('type') in ('concept', 'hook', 'passage') and (a.get('body') or a.get('text')))


def chapter_pages(chdir):
    """The chapter's own teaching text, lesson by lesson, the one source a question may use."""
    out = []
    for f in sorted(glob.glob(f'{chdir}/ship/[0-9]*.json')):
        L = json.load(open(f))
        body = page_text(L)
        out.append(f"### Lesson {os.path.basename(f)[:-5]} — {L.get('title', '')}\n{body}")
    return '\n\n'.join(out)


def why_map(a):
    """The wrong-option -> line map, from either the ship dict or the deep aligned list."""
    w = a.get('why')
    opts, ans = a.get('options') or [], a.get('answer')
    if isinstance(w, dict):
        return {o: (w.get(o) or '').strip() for i, o in enumerate(opts) if i != ans and isinstance(o, str)}
    if isinstance(w, list):
        return {o: (w[i] if i < len(w) and isinstance(w[i], str) else '').strip()
                for i, o in enumerate(opts) if i != ans and isinstance(o, str)}
    return {}


def load_targets(book, work):
    """Every leaking mcq in the book's chapter sources, with where its text lives."""
    targets = []
    for chdir in sorted(glob.glob(f'{ROOT}/work/{work}/ch*')):
        m = re.search(r'/ch(\d+)$', chdir)
        if not m:
            continue
        ch = int(m.group(1))
        cn = f'ch{ch}'
        for f in sorted(glob.glob(f'{chdir}/ship/*.json')):
            try:
                L = json.load(open(f))
            except Exception:
                continue
            for ai, a in enumerate(L.get('activities') or []):
                if a.get('type') != 'mcq':
                    continue
                flag = leaks(a.get('options'), a.get('answer'))
                if not flag or is_meta(a.get('prompt')):
                    continue
                targets.append({
                    'chapter': ch, 'id': f"{book}-{a.get('id')}", 'prompt': a.get('prompt') or '',
                    'options': list(a['options']), 'answer': a['answer'], 'flag': flag,
                    'why': why_map(a), 'chapter_label': cn,
                    'ref': {'kind': 'ship', 'file': f, 'act': ai}, 'passage': '',
                })
        dp = f'{chdir}/deep.json'
        if not os.path.exists(dp):
            continue
        D = json.load(open(dp))
        for k, rec in D.items():
            if not isinstance(rec, dict):
                continue
            lid = f'{book}-ch{ch}-l{k}'
            for qi, q in enumerate(rec.get('questions') or []):
                if not isinstance(q, dict):
                    continue
                flag = leaks(q.get('options'), q.get('answer'))
                if not flag or is_meta(q.get('prompt')):
                    continue
                targets.append({
                    'chapter': ch, 'id': f'{lid}-d{qi + 1}', 'prompt': q.get('prompt') or '',
                    'options': list(q['options']), 'answer': q['answer'], 'flag': flag,
                    'why': why_map(q), 'chapter_label': cn,
                    'ref': {'kind': 'deepq', 'file': dp, 'key': k, 'index': qi}, 'passage': '',
                })
            cs = (rec.get('extras') or {}).get('case') or {}
            passage = cs.get('passage') or ''
            for qi, q in enumerate(cs.get('questions') or []):
                if not isinstance(q, dict):
                    continue
                flag = leaks(q.get('options'), q.get('answer'))
                if not flag or is_meta(q.get('prompt')):
                    continue
                targets.append({
                    'chapter': ch, 'id': f'{lid}-x{qi + 1}', 'prompt': q.get('prompt') or '',
                    'options': list(q['options']), 'answer': q['answer'], 'flag': flag,
                    'why': why_map(q), 'chapter_label': cn,
                    'ref': {'kind': 'deepx', 'file': dp, 'key': k, 'index': qi}, 'passage': passage,
                })
    return targets


def prompt_for(chapter_label, pages, targets, grade, subject):
    qs = []
    for t in targets:
        item = {
            'id': t['id'],
            'prompt': t['prompt'],
            'options': [{'i': i, 'text': o,
                         'rewrite': i in t['flag'],
                         'why': t['why'].get(o, '')} for i, o in enumerate(t['options'])],
            'answer': t['answer'],
        }
        if t['passage']:
            item['case_passage'] = t['passage']
        qs.append(item)
    return f"""You are fixing multiple-choice questions from a Class {grade} {subject} chapter.

--- THE CHAPTER'S OWN PAGES (your only source of facts) ---
{pages}
--- END OF CHAPTER PAGES ---

A multiple-choice question leaks its answer when the correct option reads like a normal sentence and
the wrong options carry an absolute qualifier ("only", "every", "must", "always", "without", "never").
A child who did not study can then pick by tone alone. Below, each wrong option marked "rewrite": true
carries such an absolute. The other options are NOT to be touched.

For each question:
- Replace EVERY option marked "rewrite": true with a DIFFERENT wrong idea a child in this class could
  actually hold — false according to the chapter pages above, plausible (not a joke, not absurd), and
  about the same length and style as the options beside it.
- Do NOT just delete the absolute word and keep the sentence: that often turns a false distractor into
  a true one. Write a new wrong belief.
- No wrong option may contain the words: only, every, must, always, without, never — and avoid other
  sweeping qualifiers (all, none, everybody, nobody, impossible, completely, totally, guaranteed).
- Copy the correct option and its index EXACTLY. Copy every unmarked option EXACTLY as given.
- For each wrong option write the one-sentence `why` line a child sees after choosing it: what the
  choice wrongly assumes, and the fact that settles it. 8 to 26 words, plain English. State the fact
  itself and NEVER write the words "page", "text", "book", "lesson" or "chapter" in a `why` line (no
  "the page says", no "according to the page"), and never "not quite" or "try again".
- For an unmarked wrong option, repeat its existing `why` line word for word.
- If for a question an absolute really is the point of the question (the chapter's own fact is about
  something being exclusive), return {{"keep": true}} for it instead of rewriting.

Questions (JSON):

{json.dumps(qs, ensure_ascii=False, indent=1)}

Reply with ONLY this JSON object, one entry per question id:
{{"<id>": {{"answer": <same index>, "options": ["all options in the same order"], "why": {{"<exact text of each wrong option>": "<one line>"}}}}}}
or {{"<id>": {{"keep": true}}}}"""


def verify_prompt(chapter_label, pages, items, grade, subject):
    """items: question + the proposed options (new flagged marked)."""
    return f"""You are checking rewritten wrong options for Class {grade} {subject} multiple-choice questions.

--- THE CHAPTER'S OWN PAGES (the only source of facts) ---
{pages}
--- END OF CHAPTER PAGES ---

Below are questions whose wrong options were rewritten. Options marked "new": true are the rewrites;
the rest are unchanged. For each question, check every "new" option is:
  (1) false according to the chapter pages (the pages rule it out), not actually true;
  (2) believable — a mistake a child of this class might really make, not a joke or nonsense;
  (3) free of absolute qualifiers (only, every, must, always, without, never, all, none, impossible …);
  (4) paired with a `why` line that names the misconception and uses a true fact from the pages.
If every new option passes, answer ok true. If any fails, answer ok false and name it in reason.

{json.dumps(items, ensure_ascii=False, indent=1)}

Reply with ONLY JSON: {{"<id>": {{"ok": true}} , ...}} and for failures {{"<id>": {{"ok": false, "reason": "<one line>"}}}}"""


def ask(prompt, tries=2):
    last = None
    for attempt in range(tries):
        try:
            text, route = llm_route.chat([{'role': 'system', 'content': SYSTEM},
                                          {'role': 'user', 'content': prompt}],
                                         max_tokens=16000, temperature=0.25, timeout=420)
        except Exception as exc:
            last = f'{type(exc).__name__}: {str(exc)[:160]}'
            continue
        m = re.search(r'\{.*\}', text or '', re.S)
        if not m:
            last = 'reply held no JSON object'
            continue
        try:
            return json.loads(m.group(0)), route, None
        except Exception as exc:
            last = f'reply was not valid JSON ({exc})'
            continue
    return None, None, last


def check(t, got):
    """Reasons a rewritten question may NOT be written. Empty means it passed the mechanical gate."""
    opts, ans = got.get('options'), got.get('answer')
    orig, oans = t['options'], t['answer']
    if not isinstance(opts, list) or len(opts) != len(orig):
        return ['option count changed']
    if not isinstance(ans, int) or ans != oans:
        return ['answer index changed']
    if not all(isinstance(o, str) and o.strip() for o in opts):
        return ['empty or non-string option']
    if opts[ans].strip() != orig[oans].strip():
        return ['the correct option was rewritten']
    if len({o.strip().lower() for o in opts}) != len(opts):
        return ['two options became the same']
    bad = []
    for i in t['flag']:
        o = opts[i].strip()
        if o == orig[i].strip():
            bad.append(f'marked option {i} was left unchanged')
            continue
        if ABS.search(o):
            bad.append(f'new option {i} still carries an absolute')
        others = [opts[j] for j in range(len(opts)) if j != i and j != ans] + [opts[ans]]
        cap = max(80, int(1.8 * max(len(x) for x in others)))
        if len(o) > cap:
            bad.append(f'new option {i} is much longer than its siblings ({len(o)} > {cap})')
        if words(o) < 3:
            bad.append(f'new option {i} is too short')
    for i, o in enumerate(opts):
        if i == ans:
            continue
        if i not in t['flag'] and o.strip() != orig[i].strip():
            bad.append(f'untouched option {i} was rewritten')
    why = got.get('why') if isinstance(got.get('why'), dict) else {}
    wrong_idx = [i for i in range(len(opts)) if i != ans]
    seen = set()
    for i in wrong_idx:
        o = opts[i]
        line = (why.get(o) or why.get(o.strip()) or '').strip()
        if not line and i not in t['flag']:
            # an untouched distractor: its old line still applies, no need to echo it
            line = (t['why'].get(orig[i]) or '').strip()
        if not line:
            bad.append(f'no why line for "{o[:40]}"')
            continue
        bm = BANNED.search(line) or BANNED_WHY.search(line)
        if bm:
            bad.append(f'banned phrasing in why for "{o[:30]}" ({bm.group(0)})')
        if words(line) < 5:
            bad.append(f'why line too short for "{o[:30]}"')
        if words(line) > 36 or len(line) > 240:
            bad.append(f'why line too long for "{o[:30]}"')
        low = line.lower().rstrip('. ')
        if low == o.strip().lower().rstrip('. '):
            bad.append('why line just repeats the option')
        if low in seen:
            bad.append('the same why line twice in one question')
        seen.add(low)
        # a replaced option must get a fresh line, not the old belief's line
        if i in t['flag']:
            old = (t['why'].get(orig[i]) or '').strip().lower()
            if old and low == old:
                bad.append(f'why line for replaced option {i} is the old one, word for word')
    return bad


def apply_to_obj(t, got, obj):
    """Write the accepted options/why into the loaded source object for one question."""
    ref = t['ref']
    if ref['kind'] == 'ship':
        a = obj['activities'][ref['act']]
        opts = [o.strip() for o in got['options']]
        new_why = {}
        for i, o in enumerate(opts):
            if i == t['answer']:
                continue
            line = (got['why'].get(o) or got['why'].get(o.strip()) or '').strip()
            if not line and i not in t['flag']:
                line = (t['why'].get(t['options'][i]) or '').strip()
            new_why[o] = line
        a['options'] = opts
        a['why'] = new_why
    elif ref['kind'] in ('deepq', 'deepx'):
        rec = obj[ref['key']]
        if ref['kind'] == 'deepq':
            q = rec['questions'][ref['index']]
        else:
            q = rec['extras']['case']['questions'][ref['index']]
        opts = [o.strip() for o in got['options']]
        old_list = q.get('why') if isinstance(q.get('why'), list) else []
        new_list = []
        for i, o in enumerate(opts):
            if i == t['answer']:
                new_list.append(old_list[i] if i < len(old_list) and isinstance(old_list[i], str) else '')
            else:
                line = (got['why'].get(o) or got['why'].get(o.strip()) or '').strip()
                if not line and i not in t['flag']:
                    line = (t['why'].get(t['options'][i]) or '').strip()
                new_list.append(line)
        q['options'] = opts
        q['why'] = new_list


def apply_accepted(accepted):
    """Group by source file, edit each file once and save it in the repo's own JSON style."""
    byfile = {}
    for t, got in accepted:
        byfile.setdefault(t['ref']['file'], []).append((t, got))
    for f, rows in byfile.items():
        obj = json.load(open(f))
        for t, got in rows:
            apply_to_obj(t, got, obj)
        with open(f, 'w') as fh:
            json.dump(obj, fh, ensure_ascii=False, indent=1)


def run_job(ch, chunk_no, targets, args, grade, subject):
    """Author, gate and second-read ONE chunk (a few questions) of a chapter.

    Chunks, not whole chapters: the model is a reasoning model and a chapter's 20-odd questions
    burn the whole output budget mid-reply (measured: one chapter call hit 16,000 completion tokens
    and stopped inside the JSON). It returns the accepted (target, reply) pairs and does NOT write;
    the caller edits each source file once, in one thread.
    """
    chdir = f'{ROOT}/work/{args.work}/ch{ch:02d}'
    pages = chapter_pages(chdir)
    entry = {'chapter': ch, 'chunk': chunk_no, 'targets': len(targets), 'accepted': [],
             'refused': [], 'kept': 0, 'rejected_new': []}
    prompt = prompt_for(f'ch{ch}', pages, targets, grade, subject)
    if args.dry:
        return entry
    out, route, err = ask(prompt)
    if out is None:
        entry['refused'].append({'id': '(chapter)', 'why': [err or 'no reply']})
        return entry
    accepted = []
    retry_targets = []
    for t in targets:
        got = out.get(t['id'])
        if not isinstance(got, dict):
            entry['refused'].append({'id': t['id'], 'why': ['no entry in the reply']})
            continue
        if got.get('keep') is True:
            entry['kept'] += 1
            continue
        bad = check(t, got)
        if bad:
            entry['refused'].append({'id': t['id'], 'why': bad[:4]})
            # A why line that names its source ("the lesson says ...") is the gate's most common
            # refusal (106 of 109 on g10's first pass). Ask once more for just those, naming the
            # offending wording, instead of dropping the question.
            if all('banned phrasing' in w for w in bad):
                retry_targets.append(t)
            continue
        accepted.append((t, got))
    if retry_targets:
        rp = prompt_for(f'ch{ch}', pages, retry_targets, grade, subject) + RETRY_NOTE
        rout, _, rerr = ask(rp)
        if rout:
            for t in retry_targets:
                got = rout.get(t['id'])
                if not isinstance(got, dict) or got.get('keep') is True:
                    continue
                if check(t, got):
                    continue
                entry['refused'] = [x for x in entry['refused'] if x.get('id') != t['id']]
                accepted.append((t, got))
    if accepted and args.verify:
        vp = verify_prompt(f'ch{ch}', pages, [{
            'id': t['id'], 'prompt': t['prompt'], 'answer': t['options'][t['answer']],
            'options': [{'text': o, 'new': i in t['flag']} for i, o in enumerate(got['options'])],
            'why': {o: (got['why'].get(o) or got['why'].get(o.strip()) or '')
                    for i, o in enumerate(got['options']) if i != t['answer']},
        } for t, got in accepted], grade, subject)
        verdict, vroute, verr = ask(vp)
        if verdict is None:
            entry['refused'].append({'id': '(verify)', 'why': [verr or 'no verify reply']})
            return entry
        final = []
        for t, got in accepted:
            v = verdict.get(t['id'])
            if isinstance(v, dict) and v.get('ok') is True:
                final.append((t, got))
            else:
                reason = (v or {}).get('reason') if isinstance(v, dict) else 'not judged by the second read'
                entry['rejected_new'].append({'id': t['id'], 'why': reason or 'rejected by the second read'})
        accepted = final
    entry['accepted'] = accepted
    entry['route'] = route
    return entry


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('book')
    ap.add_argument('--chapter', type=int, default=None)
    ap.add_argument('--limit-chapters', type=int, default=0)
    ap.add_argument('--batch', type=int, default=5, help='questions per model call (default 5)')
    ap.add_argument('--workers', type=int, default=3)
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--no-verify', dest='verify', action='store_false')
    ap.add_argument('--grade', default='')
    ap.add_argument('--subject', default='')
    args = ap.parse_args()
    args.work = WORK_DIR.get(args.book, args.book)
    meta = {}
    try:
        m = json.load(open(f'{ROOT}/tools/subjects.json'))
        meta = m.get('subjects', m).get(args.book, {})
    except Exception:
        meta = {}
    args.grade = args.grade or str(meta.get('grade') or '')
    args.subject = args.subject or (meta.get('name') or 'Social Science')
    if not os.path.isdir(f'{ROOT}/work/{args.work}'):
        print(f'no work dir for {args.book} (looked for work/{args.work})')
        return 2
    targets = load_targets(args.book, args.work)
    if args.chapter:
        targets = [t for t in targets if t['chapter'] == args.chapter]
    chs = sorted({t['chapter'] for t in targets})
    if args.limit_chapters:
        chs = chs[:args.limit_chapters]
        targets = [t for t in targets if t['chapter'] in chs]
    print(f'{args.book}: {len(targets)} leaking mcqs in {len(chs)} chapters'
          f'{" (dry run)" if args.dry else ""}', flush=True)
    jobs = []
    for ch in chs:
        rows = [t for t in targets if t['chapter'] == ch]
        for i in range(0, len(rows), args.batch):
            jobs.append((ch, i // args.batch + 1, rows[i:i + args.batch]))
    if args.dry:
        run_job(*jobs[0][:2], jobs[0][2], args, args.grade, args.subject)
        pages = chapter_pages(f'{ROOT}/work/{args.work}/ch{jobs[0][0]:02d}')
        print(prompt_for(f'ch{jobs[0][0]}', pages, jobs[0][2], args.grade, args.subject)[:4000])
        return 0
    results = []
    if args.workers <= 1:
        for j in jobs:
            results.append(run_job(j[0], j[1], j[2], args, args.grade, args.subject))
            e = results[-1]
            print(f'ch{e["chapter"]}.{e["chunk"]}: {len(e["accepted"])}/{e["targets"]} accepted, '
                  f'{e["kept"]} kept, {len(e["refused"])} refused, {len(e["rejected_new"])} rejected', flush=True)
    else:
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            futs = {pool.submit(run_job, j[0], j[1], j[2], args, args.grade, args.subject): j for j in jobs}
            for done, fut in enumerate(concurrent.futures.as_completed(futs), 1):
                e = fut.result()
                results.append(e)
                print(f'[{done}/{len(jobs)}] ch{e["chapter"]}.{e["chunk"]}: {len(e["accepted"])}/{e["targets"]} '
                      f'accepted, {e["kept"]} kept, {len(e["refused"])} refused, '
                      f'{len(e["rejected_new"])} rejected at verify', flush=True)
    results.sort(key=lambda e: (e['chapter'], e['chunk']))
    all_accepted = []
    for e in results:
        all_accepted += e['accepted']
    apply_accepted(all_accepted)
    entries = [{'chapter': e['chapter'], 'chunk': e['chunk'], 'targets': e['targets'],
                'repaired': len(e['accepted']), 'kept': e['kept'], 'refused': e['refused'],
                'rejected_new': e['rejected_new'], 'ids': [t['id'] for t, _ in e['accepted']],
                'diffs': [{'id': t['id'], 'prompt': t['prompt'],
                           'before': {'options': t['options'], 'why': t['why']},
                           'after': {'options': [o.strip() for o in got['options']],
                                     'why': {o.strip(): (got['why'].get(o.strip()) or got['why'].get(o) or
                                                         (t['why'].get(t['options'][i]) or '')).strip()
                                             for i, o in enumerate(got['options']) if i != t['answer']}}}
                          for t, got in e['accepted']]}
               for e in results]
    rep = {'book': args.book, 'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
           'leaks_found': len(targets), 'repaired': len(all_accepted),
           'kept': sum(e['kept'] for e in results),
           'refused': sum(len(e['refused']) for e in results),
           'rejected_new': sum(len(e['rejected_new']) for e in results),
           'chapters': entries}
    os.makedirs(f'{ROOT}/work/qa', exist_ok=True)
    outpath = f'{ROOT}/work/qa/tone-repair-{args.book}.json'
    json.dump(rep, open(outpath, 'w'), ensure_ascii=False, indent=1)
    print(f"\n{rep['repaired']} repaired, {rep['kept']} kept (absolute is the point), "
          f"{rep['refused']} refused at the gate, {rep['rejected_new']} rejected by the second read")
    print('report:', outpath)
    return 0


if __name__ == '__main__':
    sys.exit(main())
