#!/usr/bin/env python3
"""Give every multiple-choice question in a book a line a child can learn from when they pick a wrong option.

`learning-design` rule 2: feedback must explain, and come at once. Today a child who picks a wrong option
usually gets the verdict and nothing else, because the app only shows a per-option line from `why`
(`public/engine/app.js`, `showFeedback`: `activity.why[activity.options[response.choice]]`) and most
question cards in `work/<book>/chNN/ship/*.json` carry no `why` at all. The deep questions do carry one;
the written ones never got one.

The line has to name the misconception, not restate the fact ("You counted one drum too few."). So this
reads the page the child read — the lesson's own concept bodies — and writes one line per wrong option
from that text only, and swaps a distractor that is a joke rather than a belief (`To plan a grand sports
festival`) for a wrong idea the child could actually hold, which the page rules out. That swap is the
`distractors-nobody-believes` fault the question audit measures; writing "why" for a joke option would
be inventing a misconception nobody has.

  python3 tools/distractor-why.py social-science-g10 --dry --limit 3
  python3 tools/distractor-why.py social-science-g10 --workers 3
  python3 tools/distractor-why.py social-science-g10 --chapter 4 --workers 2

It edits the lesson sources only (never `public/content/packs`), is idempotent (a card whose every wrong
option already has a line is skipped unless `--force`), and refuses to write a question that does not
pass the checks below. Everything it wrote, swapped or refused lands in `work/qa/distractor-why-<book>.json`
so the next pass can read what happened without re-running it.

Exit 0 every discovered question handled (written or already complete), 1 something was refused after
retries, 2 usage.
"""
import argparse
import concurrent.futures
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK_DIR = {'class6-science': 'science', 'class6-sst': 'sst6'}
DEFAULT_META = {'class6-sst': ('6', 'Social Science'), 'class6-science': ('6', 'Science')}
import llm_route  # noqa: E402  the shared route (Open Design, then OpenCode Go)

BANNED = re.compile(r'not quite|try again|try it again|incorrect|that is wrong|wrong answer|'
                    r'read (the page|the text|the lesson|it) again|you are wrong', re.I)
# A line that admits the page does not hold the answer is not a misconception explained: it is a
# question the page cannot answer, which `learning-design` forbids ("answerable from what the child
# just read"). Those questions are held back for the question critic instead of teaching a child that
# the test is broken.
UNSUPPORTED = re.compile(
    r'the page (?:never|does not|doesn\'t|says nothing)|'
    r'not (?:mentioned|described|recorded|stated|given|shown) (?:on|in) the page|'
    r'the page (?:has|gives|contains|offers) no |'
    r'(?:records|mentions|states|names|lists|gives) only', re.I)
FILLER = re.compile(r'^(this is )?(a )?(good|nice|great) (try|attempt)', re.I)
DEVA = re.compile(r'[\u0900-\u097F]')
SYSTEM = ('You are an experienced NCERT teacher writing the one line a child reads after a wrong answer. '
          'You never invent a fact and never flatter.')


def page_body(lesson, path=None):
    body = '\n\n'.join((a.get('body') or a.get('text') or '').strip()
                       for a in lesson['activities']
                       if a['type'] in ('concept', 'hook', 'passage') and (a.get('body') or a.get('text')))
    if not body.strip() and path:
        # A chapter challenge and an exam card carry questions and no page: the child read the
        # chapter, so the chapter's own concept cards are the source, not an empty string.
        import glob
        chapter = os.path.dirname(path)
        pages = []
        for f in sorted(glob.glob(f'{chapter}/*.json')):
            if os.path.basename(f).startswith('boss'):
                continue
            other = json.load(open(f))
            pages.append(page_body(other) if other is not lesson else '')
        body = '\n\n'.join(p for p in pages if p.strip())
    return body


def norm(s):
    return re.sub(r'\s+', ' ', (s or '').replace('\u2019', "'").replace('\u2018', "'")
                  .replace('\u201c', '"').replace('\u201d', '"').replace('\u00a0', ' ')).strip().lower()


def quote_on_page(quote, page):
    """Is this the page's own sentence? Normalised substring, so a curly apostrophe is not a fail."""
    q = norm(quote)
    return len(q) >= 30 and q in norm(page)


def prompt_for(lesson, mcqs, grade='', subject='Social Science', path=None, hindi=False):
    body = page_body(lesson, path)
    questions = json.dumps([{'id': a['id'], 'prompt': a['prompt'], 'options': a['options'], 'answer': a['answer']}
                            for a in mcqs], ensure_ascii=False, indent=1)
    if hindi:
        lang_rules = f"""- Write EVERY `why` line (and any replaced absurd distractor option) in simple Hindi using **Devanagari script** (सरल हिंदी, देवनागरी लिपि में) appropriate for Class {grade or "this class"}. **Never write English or Romanized Hindi.**
- 8 to 26 words. One sentence in natural teacher tone (e.g., "यह तो पाठ की दूसरी घटना है, यहाँ ...", "इसमें ... मान लिया गया है, जबकि ..."). Vary sentence openings across lines.
- Never use filler/scolding phrases (like not quite, try again, incorrect, wrong answer, अच्छा प्रयास, या पाठ दोबारा पढ़ें)."""
    else:
        lang_rules = """- 8 to 26 words. One sentence. Plain English a 15-year-old reads without stopping.
- Vary the shape between lines: "This treats ... but the children play ... outside", "Close, except the rain falls in ...", "That is what happened after ... not what the summit was for". At most one line in three may begin with "You".
- Never say not quite, try again, incorrect, wrong answer, or tell the child to read again."""

    return f"""The child has just read this page of a Class {grade} {subject} lesson, "{lesson['title']}":

--- PAGE THEY READ (your only source of facts) ---
{body}
--- END OF PAGE ---

These questions follow the page. `answer` is the index of the correct option:

{questions}

Write, for every WRONG option of every question, the one line the child sees after choosing it.

How the line must work:
- It names what the child's choice assumes and the one fact on the page that settles it. "You counted one drum too few" style: the specific slip, not the topic.
- Do NOT simply repeat the option back. Say the idea behind it, then the fact that rules it out.
{lang_rules}
- Never mention the page, book, text, lesson or picture: state the fact itself, the way a teacher speaks.
- Use no fact that is not in the lesson above. If it does not settle the point, say the closest true thing it does show.
- If an option is a joke or an absurdity rather than something a child could believe, replace that option with a wrong idea a child could plausibly hold, built from the page's own words, no longer than the other options and clearly ruled out by the page. Keep the number of options, keep the correct option's text exactly.

Reply with ONLY this JSON, one entry per question id:
{{"<id>": {{"options": ["all options in the same order, with any absurd one replaced"], "answer": <same correct index>, "why": {{"<exact text of each wrong option>": "<the line>"}}}}}}"""


def words(s):
    return len(re.findall(r"[A-Za-z\u0900-\u097F']+", s or ''))


def check(q, out, hindi):
    """Every reason a reply may not be written. Empty list means it may."""
    bad = []
    if not isinstance(out, dict):
        return ['reply was not an object']
    options, answer, why = out.get('options'), out.get('answer'), out.get('why')
    if not isinstance(options, list) or len(options) != len(q['options']):
        return [f'returned {len(options) if isinstance(options, list) else "no"} options, expected {len(q["options"])}']
    if not isinstance(answer, int) or not 0 <= answer < len(options):
        return ['answer is not a valid index']
    if options[answer].strip() != q['options'][q['answer']].strip():
        bad.append('moved the correct option, or rewrote it')
    if len({o.strip().lower() for o in options}) != len(options):
        bad.append('two options are the same')
    if not isinstance(why, dict) or not why:
        return bad + ['no why lines']
    wrong = [o for i, o in enumerate(options) if i != answer]
    seen = set()
    for o in wrong:
        text = (why.get(o) or why.get(o.strip()) or '').strip()
        if not text:
            bad.append(f'no line for "{o[:40]}"')
            continue
        low = text.lower()
        if BANNED.search(text) or FILLER.search(text):
            bad.append(f'banned phrase in "{text[:40]}"')
        if words(text) < 6:
            bad.append(f'too short: {text!r}')
        elif words(text) > 34 or len(text) > 200:
            bad.append(f'too long for a card: {len(text)} chars / {words(text)} words')
        if low.rstrip('. ') == o.strip().lower().rstrip('. '):
            bad.append('the line just repeats the option')
        if hindi and not DEVA.search(text):
            bad.append('Hindi book, but the line is not in Devanagari')
        if not hindi and DEVA.search(text):
            bad.append('English book, but the line is in Devanagari')
        if low in seen:
            bad.append('the same line twice in one lesson')
        seen.add(low)
    return bad


def ask(lesson, mcqs, hindi, grade='', subject='Social Science', tries=2, path=None):
    prompt = prompt_for(lesson, mcqs, grade, subject, path, hindi=hindi)
    last = None
    for attempt in range(tries):
        try:
            text, route = llm_route.chat([{'role': 'system', 'content': SYSTEM},
                                          {'role': 'user', 'content': prompt}],
                                         max_tokens=16000, temperature=0.25, timeout=420)
        except Exception as exc:  # every route failed: report it, do not write anything
            last = f'{type(exc).__name__}: {str(exc)[:160]}'
            continue
        match = re.search(r'\{.*\}', text, re.S)
        if not match:
            last = 'reply held no JSON object'
            continue
        try:
            return json.loads(match.group(0)), route, None
        except Exception as exc:
            last = f'reply was not valid JSON ({exc})'
            continue
    return None, None, last


def needs(lesson, force, skip=()):
    """The mcqs in this lesson that are missing at least one per-option line.

    `skip` holds (id, prompt) pairs already known to be questions the page cannot answer: retrying
    them writes nothing new and burns a call per pass, and a question the critic has rewritten is a
    different prompt, so its new wording is attempted normally.
    """
    out = []
    for a in lesson['activities']:
        if a.get('type') != 'mcq' or not isinstance(a.get('options'), list) or len(a['options']) < 2:
            continue
        if (a.get('id'), a.get('prompt')) in skip:
            continue
        if not isinstance(a.get('answer'), int) or not 0 <= a['answer'] < len(a['options']):
            continue
        wrong = [o for i, o in enumerate(a['options']) if i != a['answer']]
        have = a.get('why') if isinstance(a.get('why'), dict) else {}
        if force or any(not (have.get(o) or '').strip() for o in wrong):
            out.append(a)
    return out


def verify_support(lesson, a, page):
    """Is the correct answer actually on the page? Returns (ok, quote) — ok None means unconfirmed.

    Called only for a question whose own why lines hedge ("the page only records…"): that phrasing
    usually means the page does not hold the answer, and a question a child cannot answer from the
    page is a fault in the question. Two of five flagged lines in one chapter were real; the other
    three were good lines that merely said what the page lists, so the hedge is a suspect, not proof.
    The decision is a quote of the page, checked as a substring, never an opinion.
    """
    prompt = f"""A Class child has just read this page, and was then asked one question.

--- PAGE ---
{page}
--- END ---

QUESTION: {a['prompt']}
CORRECT ANSWER: {a['options'][a['answer']]}

Does the page say, in its own words, something that shows the correct answer is true? If it does,
reply with that one sentence copied exactly from the page and nothing else. If the page does not
show it, reply with exactly: UNSETTLED"""
    try:
        text, _route = llm_route.chat([{'role': 'system', 'content': SYSTEM},
                                       {'role': 'user', 'content': prompt}],
                                      max_tokens=300, temperature=0, timeout=180)
    except Exception:
        return None, None
    text = (text or '').strip().strip('"').strip()
    if 'UNSETTLED' in text.upper():
        return False, None
    if quote_on_page(text, page):
        return True, text
    return None, text


def answer_absent(a, page):
    """Do none of the correct answer's own words appear anywhere on the page?

    Not proof of anything — an option can be an inference ("High extraction cost" for a page that
    says treasures cannot be reached) — so it only makes the question a suspect for the quote check.
    It caught a question asking for the name of a process the page never mentions at all.
    """
    toks = [t for t in re.findall(r'[a-z]{5,}', norm(a['options'][a['answer']]))
            if t not in ('which', 'there', 'these', 'those', 'their', 'about', 'other', 'every',
                         'people', 'things', 'because', 'called', 'state', 'place', 'makes')]
    return bool(toks) and not any(t in norm(page) for t in toks)


def run_file(path, args, hindi, skip=()):
    lesson = json.load(open(path))
    mcqs = needs(lesson, args.force, skip)
    if not mcqs:
        return {'path': path, 'status': 'complete', 'questions': 0, 'lines': 0, 'swaps': [],
                'unanswerable': []}
    entry = {'path': path, 'lesson': lesson.get('id'), 'questions': len(mcqs), 'lines': 0, 'swaps': [],
             'refused': [], 'unanswerable': []}
    if args.dry:
        entry['status'] = 'would-ask'
        entry['prompt'] = prompt_for(lesson, mcqs, args.grade, args.subject, path, hindi=hindi)
        return entry
    out, route, err = ask(lesson, mcqs, hindi, args.grade, args.subject, path=path)
    if out is None:
        entry['status'] = 'refused'; entry['refused'].append(err); return entry
    page = page_body(lesson, path)
    ok, refused, suspects = 0, [], []
    for a in mcqs:
        got = out.get(a['id'])
        if not isinstance(got, dict):
            refused.append({'id': a['id'], 'why': ['no entry in the reply']}); continue
        bad = check(a, got, hindi)
        if bad:
            refused.append({'id': a['id'], 'why': bad[:4]}); continue
        new_options = [o.strip() for o in got['options']]
        for old, new in zip(a['options'], new_options):
            if old.strip() != new and old.strip().lower() not in {n.lower() for n in new_options}:
                entry['swaps'].append({'id': a['id'], 'was': old, 'now': new})
        a['options'] = new_options
        a['answer'] = got['answer']
        a['why'] = {(o if o in got['why'] else o.strip()): got['why'].get(o) or got['why'].get(o.strip())
                    for i, o in enumerate(new_options) if i != a['answer']}
        ok += 1
        if (any(UNSUPPORTED.search((v or '')) for v in a['why'].values())
                or answer_absent(a, page)):
            suspects.append(a)
    for a in suspects:
        settled, quote = verify_support(lesson, a, page)
        if settled is False:
            # No honest line exists: the child cannot answer this from the page. Hold it back for
            # the question critic (work/qa/unanswerable-<book>.json) rather than invent a reason.
            entry['unanswerable'].append({'id': a['id'], 'prompt': a['prompt'],
                                          'answer': a['options'][a['answer']],
                                          'options': a['options'],
                                          'lines': a.get('why')})
            a.pop('why', None)
            ok -= 1
        elif settled is None:
            entry.setdefault('unverified', []).append({'id': a['id'], 'quote': quote})
    entry['lines'] = sum(len(a.get('why') or {}) for a in lesson['activities'] if a.get('type') == 'mcq')
    if ok:
        json.dump(lesson, open(path, 'w'), ensure_ascii=False, indent=1)
        entry['status'] = 'written' if not refused else 'written-partial'
    else:
        entry['status'] = 'held-back' if entry['unanswerable'] else 'refused'
    entry['written'] = ok
    entry['refused'] += refused
    entry['route'] = route
    return entry


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('book')
    ap.add_argument('--chapter', type=int, default=None)
    ap.add_argument('--limit', type=int, default=0, help='stop after N lessons that need work')
    ap.add_argument('--workers', type=int, default=3)
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--grade', default='', help='the class, for the prompt')
    ap.add_argument('--subject', default='Social Science', help='the subject name, for the prompt')
    args = ap.parse_args()

    work_name = WORK_DIR.get(args.book, args.book)
    pattern = f'{ROOT}/work/{work_name}/ch*/ship/*.json'
    files = sorted(glob.glob(pattern))
    if args.chapter:
        files = [f for f in files if re.search(rf'/ch0*{args.chapter}/', f)]
    if not files:
        print(f'no lesson sources for {args.book} under {pattern}'); return 2
    hindi = args.book.startswith('hindi')
    if not args.grade or args.subject == 'Social Science':
        # the prompt names the class and subject; guessing them wrong makes the lines read for the
        # wrong child ("Class  Social Science"). subjects.json already knows both.
        try:
            meta = json.load(open(f'{ROOT}/tools/subjects.json'))
            meta = meta.get('subjects', meta).get(args.book, {})
            def_grade, def_subj = DEFAULT_META.get(args.book, ('', args.subject))
            args.grade = args.grade or str(meta.get('grade') or def_grade)
            if args.subject == 'Social Science':
                args.subject = meta.get('name') or def_subj
        except Exception:
            def_grade, def_subj = DEFAULT_META.get(args.book, ('', args.subject))
            args.grade = args.grade or def_grade
            if args.subject == 'Social Science':
                args.subject = def_subj
    side = f'{ROOT}/work/qa/unanswerable-{args.book}.json'
    known = set()
    if os.path.exists(side):
        try:
            known = {(q.get('id'), q.get('prompt')) for q in json.load(open(side)).get('questions', [])}
        except Exception:
            known = set()
    todo = [f for f in files if needs(json.load(open(f)), args.force, known)]
    total = len(todo)
    if args.limit:
        todo = todo[:args.limit]
    print(f'{args.book}: {len(files)} lessons, {total} need a per-option line'
          f'{" (dry run)" if args.dry else f", {args.workers} workers"}'
          f'{f", first {len(todo)} this run" if len(todo) != total else ""}', flush=True)

    entries = []
    if args.dry:
        for f in todo:
            entries.append(run_file(f, args, hindi, known))
    else:
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            futures = {pool.submit(run_file, f, args, hindi, known): f for f in todo}
            for done, fut in enumerate(concurrent.futures.as_completed(futures), 1):
                e = fut.result()
                entries.append(e)
                print(f'{done}/{len(todo)} {os.path.basename(os.path.dirname(os.path.dirname(e["path"])))}/'
                      f'{os.path.basename(e["path"])}: {e["status"]} {e.get("written", 0)}/{e["questions"]}'
                      f'{" swaps:%d" % len(e["swaps"]) if e.get("swaps") else ""}'
                      f'{" refused:%d" % len(e.get("refused") or []) if e.get("refused") else ""}', flush=True)

    written = [e for e in entries if e['status'].startswith('written')]
    lines = sum(e['lines'] for e in written)
    swaps = sum(len(e['swaps']) for e in entries)
    refused = sum(len(e.get('refused') or []) for e in entries)
    unans = sum(len(e.get('unanswerable') or []) for e in entries)
    if args.dry:
        first = next((e for e in entries if e.get('prompt')), None)
        if first: print('\n--- prompt for', first['lesson'], '---\n' + first['prompt'])
        return 0
    report = f'{ROOT}/work/qa/distractor-why-{args.book}.json'
    json.dump({'book': args.book, 'lessons': len(entries), 'lines': lines, 'swaps': swaps,
               'refused': refused, 'unanswerable': unans, 'entries': entries}, open(report, 'w'),
              ensure_ascii=False, indent=1)
    print(f'\n{len(written)} lessons written, {lines} lines, {swaps} distractors replaced, {refused} refusals,'
          f' {unans} questions the page cannot answer')
    print('report:', report)
    held = [{'book': args.book, **{k: u.get(k) for k in ('id', 'prompt', 'answer', 'options')}}
            for e in entries for u in (e.get('unanswerable') or [])]
    # merge with what earlier passes found, and drop entries for questions that no longer exist here
    # (the critic rewrote or removed them), so the list stays a live list and not a graveyard.
    # Every lesson of the book, not just this run's chapter: a `--chapter 3` pass used to filter the
    # side list against chapter 3 alone and drop every other chapter's held questions, so running the
    # book chapter by chapter lost the list it had just built.
    alive = set()
    for f in sorted(glob.glob(f'{ROOT}/work/{work_name}/ch*/ship/*.json')):
        for a in json.load(open(f)).get('activities', []):
            if a.get('type') == 'mcq':
                alive.add((a.get('id'), a.get('prompt')))
    old = []
    if os.path.exists(side):
        try:
            old = [q for q in json.load(open(side)).get('questions', [])
                   if (q.get('id'), q.get('prompt')) in alive]
        except Exception:
            old = []
    merged = {(q['id'], q['prompt']): q for q in old + held}
    if merged:
        json.dump({'book': args.book,
                   'at': __import__('time').strftime('%Y-%m-%dT%H:%M:%SZ', __import__('time').gmtime()),
                   'note': 'questions whose correct answer the lesson page does not state; feedback cannot be '
                           'honest here and the question needs rewriting from the source (question critic)',
                   'questions': list(merged.values())}, open(side, 'w'), ensure_ascii=False, indent=1)
        print(f'unanswerable: {side} ({len(merged)} questions)')
    return 0 if not refused else 1


if __name__ == '__main__':
    sys.exit(main())
