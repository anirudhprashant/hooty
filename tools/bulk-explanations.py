#!/usr/bin/env python3
"""Rewrite the explanations that restate a fact instead of saying why, in bulk.

The question audit measured 17,878 questions whose feedback names no reason: "A puddle dries because the
water goes into the air" passes, "Water evaporates" does not. The critic fixes these by hand, thirty a pass,
which is five months of work. This writes candidates for the whole site in one run and leaves every one of them
in `work/qa/question-fixes/<book>/<question-id>.json`, the same queue the critic writes to, so
`tools/apply-question-fixes.py` applies them and the critic still checks them on the live site.

Two rules it will not break, because both are the difference between teaching and gaming a checker:

  * the reason must come from the page the child read. The prompt carries the lesson's own teaching text and
    a rewrite that shares no distinctive word with it is refused, not written.
  * a rewrite is refused unless it gives a reason in words a child of that class reads. Inserting "because"
    into a sentence that still explains nothing is exactly what this is not for.

  python3 tools/bulk-explanations.py --book class6-science --limit 8 --dry
  python3 tools/bulk-explanations.py --book class6-science --workers 3
  python3 tools/bulk-explanations.py --all --workers 3          # the whole site, hours not minutes
"""
import argparse
import concurrent.futures
import glob
import json
import os
import re
import subprocess
import sys
import time

ROOT = os.environ.get('HOOTY_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# A lane runs this against the shared tree (HOOTY_ROOT=~/agent-workspace/hooty-build) so the fix queue, the
# refusal caches and the applied sources stay in one place: a lane's own work/qa answers the same question
# from an older copy, which makes it re-ask questions that already have a fix and pay twice for one pool.
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import llm  # noqa: E402
import llm_route  # noqa: E402

DIRECT = False
VERIFY = True
APPLY_AFTER = False   # --no-verify turns off the second read; only for debugging   # --direct talks to the gateway itself: llm.go's two slots are the bottleneck for a bulk run


PROVIDER = 'opencode'


# One model, always: deepseek-v4.1-flash through OpenCode Go. Anirudh, 2 Dec: "i only ever want you to use
# deepseek v4.1 flash from opencode go. no other model." A second rail existed for one afternoon while the
# workspace was capped; it is gone, so nothing here can quietly drift onto another provider.


def ask(prompt, tries=4):
    """One rewrite batch. --direct goes straight at the gateway so eight can run at once; llm.go caps at two
    slots, which turns a six-hour sweep into a three-day one."""
    if not DIRECT:
        return llm.go(prompt)
    body = {'model': 'deepseek-v4.1-flash',
            'messages': [{'role': 'user', 'content': prompt}],
            'max_tokens': 16000, 'temperature': 0.3}
    for t in range(tries):
        try:
            d = llm_route.post(body, timeout=420)
            content = (((d.get('choices') or [{}])[0].get('message') or {}).get('content') or '').strip()
            if not content:
                raise ValueError('empty reply')
            return json.loads(re.search(r'\{.*\}', content, re.S).group(0))
        except Exception as e:
            if t == tries - 1:
                print(f'    give up: {str(e)[:90]}', flush=True)
                return None
            time.sleep(8 + t * 12)
    return None

REASON = re.compile(r'\b(because|since|so that|this means|that means|which means|this is why|that is why|'
                    r'which is why|therefore|as a result|reason)\b|,\s*so\b|\.\s*so\b|'
                    r'क्योंकि|इसलिए|इसीलिए|इस कारण|कारण|अतः|जिससे|ताकि|'
                    r'ಏಕೆಂದರೆ|ಆದ್ದರಿಂದ|ಕಾರಣ', re.I)
CHOICE = re.compile(r'\b(if you (chose|picked|pick)|you picked|you chose|wrong (answer|option)|'
                    r'incorrect (answer|option)|not the answer)\b|अगर आपने|गलत विकल्प', re.I)
BAD = re.compile(r'correct answer|the right option|option [abcd]\b|as an ai|note:|explanation:|'
                 r'the page (says|tells|shows)|the book (says|tells)|according to the (page|text|book)|'
                 r'the (passage|text) (says|tells)', re.I)
DISTINCT = re.compile(r'[A-Za-z\u0900-\u097F\u0C80-\u0CFF]{5,}')
# The assembler copies a lesson's top questions into its -exam lesson under a fresh "-qN" id
# (assemble-pack.py: copy['id'] = f"{lesson['id']}-q{n}"). A fix keyed to that copy can never be
# applied (apply-question-fixes matches ids in the chapter sources, where the question keeps its
# -a2 id), and the copy is regenerated from the source on every publish, so the only real fix is on
# the source question. Skip the copies instead of paying for a line that is thrown away.
GENERATED_EXAM_COPY = re.compile(r'-q\d+$')
STOP = {'about', 'after', 'again', 'their', 'there', 'these', 'those', 'which', 'while', 'where', 'would',
        'could', 'should', 'other', 'because', 'before', 'between', 'through', 'first', 'second', 'called',
        'example', 'answer', 'question', 'child', 'children', 'picture', 'shown', 'below', 'above'}


def words(text):
    return len(re.findall(r'\S+', text or ''))


def teaching_text(lesson):
    """The page as the child reads it: the concept and passage bodies, their key points, the hook's note."""
    parts = []
    for activity in lesson.get('activities', []):
        kind = activity.get('type')
        if kind in ('concept', 'passage'):
            parts.append(str(activity.get('title') or ''))
            parts.append(str(activity.get('body') or ''))
            for point in activity.get('keyPoints') or []:
                parts.append(str(point))
        elif kind in ('hook', 'explain', 'worked'):
            parts.append(str(activity.get('explanation') or ''))
    return '\n'.join(p for p in parts if p.strip())[:6000]


FILLER = re.compile(r'compare your answer with the points a marker looks for|'
                    r'write your answer|discuss (it )?with your (partner|class)|think and answer', re.I)


def page_of(lesson, chapter, pack_lessons):
    """The teaching text a child has actually read by the time they meet this question.

    A checkpoint or exam card has no page of its own: its "page" reads "Compare your answer with the points a
    marker looks for". Grounding a rewrite on that produced nothing, correctly, so a thin page borrows the
    teaching text of the lessons in the same chapter, which is what the child read before the checkpoint."""
    own = teaching_text(lesson)
    if len(own) >= 600:
        return own
    parts = [own]
    for sibling in pack_lessons:
        if sibling['id'] == lesson['id']:
            continue
        text = teaching_text(sibling)
        if text:
            parts.append(text)
        if sum(len(p) for p in parts) >= 6000:
            break
    joined = '\n'.join(p for p in parts if p)
    joined = '\n'.join(line for line in joined.splitlines() if not FILLER.search(line))
    return joined[:6000]


def needs_reason(activity):
    """True when the audit counts this card as `no-reason-given`, and only then."""
    if activity.get('type') != 'mcq':
        return False
    # Assertion-reason cards (id ends -rN) ask which of two statements is true; their "right answer" is a
    # verdict on A and R, not a fact about the world, so this writer's two-sentence shape comes out quoting A
    # or R back, the circular shape #407 was filed for. They get their own pass (#171/#397); skip them here.
    if re.search(r'-r\d+$', str(activity.get('id') or '')):
        return False
    explanation = str(activity.get('explanation') or '')
    answer = activity.get('answer')
    whys = activity.get('why') or []
    chosen = ''
    # `why` is a list parallel to the options in most cards and a map keyed by option text in others; either
    # shape counts only for the option the child actually picked.
    if isinstance(whys, dict):
        chosen = ' '.join(str(v or '') for v in whys.values())
    elif isinstance(whys, list) and isinstance(answer, int) and 0 <= answer < len(whys):
        chosen = str(whys[answer] or '')
    seen = (explanation + ' ' + chosen).strip()
    if not seen:
        return False
    return not REASON.search(seen)


def prompt_for(book_title, grade, language, lesson_title, page, batch):
    lang = 'Hindi' if language == 'hi' else ('Kannada' if language == 'kn' else 'English')
    listing = json.dumps([{'id': q['id'], 'question': q['prompt'], 'options': q['options'],
                           'answer': q['options'][q['answer']], 'explanation': q['explanation']}
                          for q in batch], ensure_ascii=False, indent=1)
    return f"""You are rewriting the feedback a child sees after answering a question in a free {lang}-medium
school book for India, Class {grade}. The book is "{book_title}", the lesson "{lesson_title}".

The page the child read:
---
{page}
---

Each question below has feedback that only restates the fact. A child who gets it right learns nothing and a
child who gets it wrong learns nothing either. Rewrite ONLY the explanation, so it says why the right answer is
right, in the page's own facts and words.

Write it in exactly two sentences, in this shape:
  Sentence 1 names what is true, using the words of the right answer and the page.
  Sentence 2 begins "This is because" (Hindi: "यह इसलिए है क्योंकि"; Kannada: "ಇದು ಏಕೆಂದರೆ") and gives the reason
  as a fact about the world. Never write "the page says", "the book tells us", "according to the text": the child
  is not being shown evidence, they are being taught. If the page gives no reason for this answer, skip it.

Rules, all of them binding:
- 1 to 2 sentences, 18 to 55 words. Class {grade} reading level: short sentences, no words the page does not use.
- Give the reason, and make the connective explicit: the sentence must contain one of "because", "so",
  "which means", "that is why" (Hindi: क्योंकि / इसलिए; Kannada: ಏಕೆಂದರೆ / ಆದ್ದರಿಂದ). A restatement without one
  of these does not count, however true it is.
- Do not invent anything the page does not say. If the page cannot support a reason, skip that question
  entirely rather than guess.
- Explain the right answer only. The child sees this line whatever they picked, so never mention the wrong
  options, never describe what someone who chose badly did, and never write a list of choices.
- Do not simply repeat the answer's wording back.
- A reason is not the answer said again. If sentence 2 only repeats the right answer, the question's own
  opening fact, or sentence 1 in different words, the page gives no reason here: skip the question. "Her
  difficulty meeting basic needs may increase. This is because lower incomes can decline." adds nothing the
  question did not already say; a real reason names the mechanism the page gives.
- If the right answer is an assertion-reason choice ("A is false but R is true" and similar), sentence 2 must
  say what the page says actually happens. Never quote A or R back.
- Same language as the question ({lang}).

Questions:
{listing}

Reply with ONE JSON object and nothing else: {{"items": [{{"id": "...", "explanation": "..."}}]}}
Include only the questions you could ground in the page."""


CHECK_PROMPT = """You are checking feedback lines written for a free school book, Class {grade}, lesson "{title}".

The page the child read:
---
{page}
---

For each item judge the NEW line only. It passes only if ALL of these are true:
1. Sentence 2 gives a REAL reason: a cause, mechanism or consequence the page states that is NOT already in
   the right answer, in the question, or in sentence 1. Cover sentence 2 and ask whether the line still
   teaches the child something new; if it does not, the item FAILS. These circular lines were really written
   by earlier runs, and every one of them fails:
   - "Her difficulty meeting basic needs may increase. This is because lower incomes can decline." (the
     question already says her income is declining: nothing new.)
   - "Pipelines cost much to lay but little to run. This is because pipelines cost much to lay but little to
     run." (word for word; no reason at all.)
   - "A hotter body has a higher temperature. This is because a hotter body is hotter." (circular by
     definition.)
   A citation is not a reason, and neither is a definition. "Treating illness and giving food matches the case.
   This is because Faxian recorded that people received care and medicine." FAILS: it says where the fact is
   written, not why it happened. "The farmer should rotate crops. This is because farmers rotate crops so the
   field does not carry the same crop." FAILS: it restates what rotation is. Sentence 2 must say why it happens
   or what it causes.
2. It never mentions, names or describes any of the other options, and never addresses the child's choice.
3. It invents nothing the page does not support, and it never cites the page ("the page says" fails: teach the
   fact, do not point at where it came from).
4. It is 18 to 55 words and reads at Class {grade} level.
5. If the right answer is about an assertion (A) and a reason (R), sentence 2 must state what the page says
   actually happens; quoting A or R back fails rule 1.

Items:
{items}

Reply with ONE JSON object: {{"results": [{{"id": "…", "pass": true|false, "why": "3-8 words"}}]}}
Be strict. A line that is true but teaches nothing fails. When you are unsure, fail it: refusing one good line
costs one question, shipping one circular line teaches a child nothing."""


def verified(batch, candidates, grade, title):
    """A second read of every rewrite, on the page again, before any of it reaches a child.

    The first run of this tool produced lines that were true, grammatical and useless: one explained why the
    wrong options were wrong, one said "a hotter body has a higher temperature" as its reason. A writer marking
    its own work does not catch that, so a separate call judges each line against the page."""
    if not candidates:
        return []
    items = json.dumps([{'id': c['question_id'], 'question': c['question'],
                         'right answer': c['answer'], 'new line': c['text']} for c in candidates],
                       ensure_ascii=False, indent=1)
    reply = ask(CHECK_PROMPT.format(grade=grade, title=title, page=batch['page'][:5000], items=items))
    if not reply or not isinstance(reply.get('results'), list):
        return []
    keep = {str(r.get('id')) for r in reply['results'] if r.get('pass') is True}
    return [c for c in candidates if c['question_id'] in keep]


def split_reason(text):
    """The line before the last connective, and what follows it. The bulk shape is "S1. This is because S2.";
    a connective inside S1 must not be mistaken for the start of the reason clause."""
    last = None
    for m in REASON.finditer(text):
        last = m
    if not last:
        return text, ''
    return text[:last.start()], text[last.end():].strip(' .,;:')


def reason_tokens(text):
    """Word tokens of one clause, with the connective's scaffolding ("This is") removed from the end."""
    text = re.sub(r'\b(?:this|that|it)\s+is\s*$', '', text.strip(), flags=re.I)
    text = re.sub(r'[.।]$', '', text.strip())
    return re.findall(r'[\w\u0900-\u097F\u0C80-\u0CFF]+', text.lower())


def acceptable(question, new_explanation, page):
    """Refuse a rewrite that would pass a checker without teaching anything."""
    text = ' '.join(str(new_explanation).split())
    if not (18 <= words(text) <= 55):
        return 'length', text
    if BAD.search(text):
        return 'meta-wording', text
    if text.lower() == str(question['explanation']).lower():
        return 'unchanged', text
    if not REASON.search(text):
        return 'still-no-reason', text
    # The same sentence twice is not a reason, however true it is: "Pipelines cost much to lay but little to
    # run. This is because pipelines cost much to lay but little to run." was written by an earlier run and
    # passed its second read. This exact shape is refused here; the subtler restatements are the judge's job.
    before, reason = split_reason(text)
    if len(reason_tokens(reason)) >= 4 and reason_tokens(reason) == reason_tokens(before):
        return 'circular', text
    page_words = {w.lower() for w in DISTINCT.findall(page)}
    new_words = {w.lower() for w in DISTINCT.findall(text)} - STOP
    if not (new_words & page_words):
        return 'not-from-the-page', text
    answer = str(question['options'][question['answer']])
    answer_words = {w.lower() for w in DISTINCT.findall(answer)}
    # The line must actually answer the question that was asked. A page-faithful paragraph about solids and
    # liquids that never says "ice" leaves the child where they were.
    if answer_words and not (new_words & answer_words):
        return 'ignores-the-answer', text
    # A line that addresses the child's own pick ("if you chose the other one") belongs in the per-option
    # feedback. Merely naming something the page compares (a lodestone against an iron magnet) is good teaching,
    # so only the explicit second-person shapes are refused.
    if CHOICE.search(text):
        return 'talks-about-the-pick', text
    # Saying the same thing twice is a line a child skips: "watch without touching them and watch living
    # things without bothering them" was one of the first lines this wrote. The first rule counted any word
    # three times, which killed good reasons that must name the answer's key noun in both sentences; what
    # actually reads as repetition is a four-word phrase repeated verbatim, or one word used five times.
    if repetitive(text):
        return 'repeats-itself', text
    return None, text


def repetitive(text):
    tokens = [re.sub(r"'s$", '', t) for t in
              re.findall(r"[a-z0-9\u0900-\u097F\u0C80-\u0CFF]+(?:'s)?", text.lower())]
    seen = set()
    for i in range(len(tokens) - 3):
        gram = tuple(tokens[i:i + 4])
        if gram in seen:
            return True
        seen.add(gram)
    counts = {}
    for token in tokens:
        if len(token) < 4:
            continue
        counts[token] = counts.get(token, 0) + 1
        if counts[token] >= 5:
            return True
    return False


def refused_cache_path(book_slug):
    return f'{ROOT}/work/qa/bulk-refused-{book_slug}.json'


def collect(book_slug, limit=None, force=False):
    path = f'{ROOT}/public/content/packs/{book_slug}/pack.json'
    pack = json.load(open(path))
    fixes = f'{ROOT}/work/qa/question-fixes/{book_slug}'
    # A question the second read refused is not re-asked on every pass: without this, the richest pages
    # (exam lessons) sit at the front of the sort forever and each pass pays for the same refusals while
    # fresh questions wait behind them. --force re-asks everything for a deliberate retry.
    try:
        cached = json.load(open(refused_cache_path(book_slug))).get('ids') or {}
    except Exception:
        cached = {}
    todo = []
    skipped_cached = 0
    skipped_generated = 0
    for unit in pack.get('units', []):
        for chapter in unit.get('chapters', []):
            chapter_lessons = chapter.get('lessons', [])
            for lesson in chapter_lessons:
                page = page_of(lesson, chapter, chapter_lessons)
                batch = []
                for activity in lesson.get('activities', []):
                    if not needs_reason(activity):
                        continue
                    if GENERATED_EXAM_COPY.search(activity['id']) and lesson['id'].endswith('-exam'):
                        skipped_generated += 1
                        continue
                    if not force and os.path.exists(f'{fixes}/{activity["id"]}.json'):
                        continue
                    if not force and activity['id'] in cached:
                        skipped_cached += 1
                        continue
                    batch.append(activity)
                for i in range(0, len(batch), 10):
                    todo.append({'lesson': lesson['id'], 'title': lesson['title'], 'page': page,
                                 'questions': batch[i:i + 10]})
    if skipped_cached:
        print(f'{book_slug}: {skipped_cached} known refusals skipped (--force re-asks them)', flush=True)
    if skipped_generated:
        print(f'{book_slug}: {skipped_generated} generated exam copies skipped '
              f'(they are rebuilt from the source question, which is where the fix goes)', flush=True)
    # Richest pages first: a batch grounded in a full page comes back with real reasons, and the thin ones are
    # left for last instead of poisoning the run's first impressions.
    todo.sort(key=lambda t: (len(t['page']), len(t['questions'])), reverse=True)
    return pack, todo[:limit] if limit else todo


def run_book(book_slug, workers, limit, dry, force):
    pack, todo = collect(book_slug, limit, force)
    if not todo:
        print(f'{book_slug}: nothing waiting')
        return {'book': book_slug, 'written': 0, 'refused': 0, 'calls': 0}
    print(f'{book_slug}: {sum(len(t["questions"]) for t in todo)} questions in {len(todo)} batches', flush=True)

    def parse(reply, batch):
        """One model reply -> (written fixes, refusals, questions matched, items answered)."""
        if not reply or not isinstance(reply.get('items'), list):
            return [], [], 0, 0
        by_id = {q['id']: q for q in batch['questions']}
        written, refused, candidates = [], [], []
        matched = 0
        for item in reply['items']:
            question = by_id.get(str(item.get('id')))
            if not question:
                continue
            matched += 1
            why, text = acceptable(question, item.get('explanation'), batch['page'])
            if why:
                refused.append({'id': question['id'], 'why': why, 'text': text})
                continue
            candidates.append({'question_id': question['id'], 'question': question['prompt'],
                               'answer': question['options'][question['answer']], 'text': text})
            fix = {'book': book_slug, 'lesson': batch['lesson'], 'id': question['id'],
                   'fails': ['no-reason-given'],
                   'before': {'prompt': question['prompt'], 'options': question['options'],
                              'answer': question['answer'], 'explanation': question['explanation']},
                   'after': {'prompt': question['prompt'], 'options': question['options'],
                             'answer': question['answer'], 'explanation': text},
                   'why': 'the old feedback restated the fact; this gives the reason the page gives'}
            written.append(fix)
        if not VERIFY:
            return written, refused, matched, len(reply['items'])
        passed = {c['question_id'] for c in verified(batch, candidates, pack['grade'], batch['title'])}
        kept = [fix for fix in written if fix['id'] in passed]
        for fix in written:
            if fix['id'] not in passed:
                refused.append({'id': fix['id'], 'why': 'failed-the-second-read',
                                'text': fix['after']['explanation']})
        return kept, refused, matched, len(reply['items'])

    def work(batch):
        prompt = prompt_for(pack['title'], pack['grade'], pack.get('language', 'en'),
                            batch['title'], batch['page'], batch['questions'])
        reply = ask(prompt)
        if not reply or not isinstance(reply.get('items'), list):
            reply = ask(prompt)  # a dropped call is not a verdict on ten questions
        written, refused, matched, answered = parse(reply, batch)
        if answered and not matched:
            # Every id the model returned was unknown: a formatting slip, not a refusal. Retry once so the
            # batch gets a real attempt; whatever is still unmatched is cached below instead of being re-paid.
            reply = ask(prompt)
            written, refused, matched, answered = parse(reply, batch)
        # Every question in the batch carries a verdict into the refusal cache. Before this, a reply whose ids
        # matched no question (seen 3 times on 14 Dec) was neither written nor cached, so the next pass paid
        # for the same questions again; so was a batch that produced no reply at all.
        seen = {r['id'] for r in refused} | {f['id'] for f in written}
        missing = [q['id'] for q in batch['questions'] if q['id'] not in seen]
        declined = bool(reply and isinstance(reply.get('items'), list) and not reply['items'])
        for qid in missing:
            refused.append({'id': qid, 'why': 'model-declined' if declined else 'not-in-reply', 'text': None})
        if missing:
            print(f'  {batch["lesson"]}: {len(missing)} question(s) not returned, cached as refusals', flush=True)
        return batch, written, refused

    written_total, refused_total = 0, []
    if dry:
        batch = todo[0]
        prompt = prompt_for(pack['title'], pack['grade'], pack.get('language', 'en'),
                            batch['title'], batch['page'], batch['questions'])
        reply = ask(prompt)
        print('--- reply sample ---')
        print(json.dumps(reply, ensure_ascii=False, indent=1)[:2500])
        return {'book': book_slug, 'written': 0, 'refused': 0, 'calls': 1, 'dry': True}

    fixes_dir = f'{ROOT}/work/qa/question-fixes/{book_slug}'
    os.makedirs(fixes_dir, exist_ok=True)
    written_ids = set()
    cache_path = refused_cache_path(book_slug)

    def remember(new_refused, new_written):
        """Write the cache after every batch, not only at the end.

        A batch that overran its window has already paid for those verdicts; losing the file made the next pass
        pay for them again (14 Dec: a 24-batch run died at 600 s and lost 48 refusals with it)."""
        try:
            cache = json.load(open(cache_path))
        except Exception:
            cache = {'ids': {}}
        ids = cache.get('ids') or {}
        now = time.strftime('%Y-%m-%dT%H:%M:%S')
        for r in new_refused:
            if isinstance(r, dict) and r.get('id'):
                ids[r['id']] = {'why': r.get('why'), 'at': now}
        for fix_id in new_written:
            ids.pop(fix_id, None)
        cache['ids'] = ids
        cache['at'] = now
        json.dump(cache, open(cache_path, 'w'), ensure_ascii=False, indent=1)

    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        futs = [pool.submit(work, b) for b in todo]
        for fut in concurrent.futures.as_completed(futs):
            batch, written, refused = fut.result()
            for fix in written:
                json.dump(fix, open(f'{fixes_dir}/{fix["id"]}.json', 'w'), ensure_ascii=False, indent=1)
                written_ids.add(fix['id'])
            remember(refused, [fix['id'] for fix in written])
            written_total += len(written)
            refused_total.extend(refused)
            print(f'  {batch["lesson"]}: {len(written)} written, {len(refused)} refused', flush=True)
    remember(refused_total, written_ids)
    log = {'book': book_slug, 'written': written_total, 'refused': refused_total,
           'at': time.strftime('%Y-%m-%dT%H:%M:%S')}
    json.dump(log, open(f'{ROOT}/work/qa/bulk-explanations-{book_slug}.json', 'w'), ensure_ascii=False, indent=1)
    print(f'{book_slug}: {written_total} written, {len(refused_total)} refused', flush=True)
    return log


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--book')
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--limit', type=int)
    parser.add_argument('--workers', type=int, default=3)
    parser.add_argument('--dry', action='store_true')
    parser.add_argument('--force', action='store_true')
    parser.add_argument('--direct', action='store_true', help='bypass the two-slot helper for a bulk sweep')
    parser.add_argument('--no-verify', action='store_true', help='skip the second-read check (debugging only)')

    parser.add_argument('--apply-after', action='store_true', help='apply each book and commit as it finishes')
    args = parser.parse_args()
    global DIRECT, VERIFY, APPLY_AFTER
    DIRECT = args.direct
    VERIFY = not args.no_verify
    APPLY_AFTER = args.apply_after
    books = [args.book] if args.book else [os.path.basename(os.path.dirname(p))
                                           for p in sorted(glob.glob(f'{ROOT}/public/content/packs/*/pack.json'))]
    if not args.book and not args.all:
        print('name a book, or --all'); sys.exit(2)
    summary = []
    for book in books:
        result = run_book(book, args.workers, args.limit, args.dry, args.force)
        summary.append(result)
        if APPLY_AFTER and result.get('written'):
            # The fixes are only worth anything in a lesson source. Applying per book keeps the commit small
            # enough for the integrator to gate, instead of one mountain at the end.
            r = subprocess.run(['python3', f'{ROOT}/tools/apply-question-fixes.py', book],
                               capture_output=True, text=True)
            print(f'  applied {book}: exit {r.returncode} {(r.stdout or "").strip().splitlines()[-1][:100] if r.stdout.strip() else ""}', flush=True)
            subprocess.run(['git', '-C', ROOT, 'add', '-A', 'work', 'public/content/packs'])
            subprocess.run(['git', '-C', ROOT, '-c', 'user.name=Ella', '-c', 'user.email=ella@hooty.org',
                            'commit', '-q', '-m', f'bulk explanations: {book}, {result["written"]} feedback lines that give a reason'])
            subprocess.run(['git', '-C', ROOT, 'push', '-q', 'origin', 'main'])
    written = sum(s.get('written', 0) for s in summary)
    refused = sum(len(s.get('refused') or []) for s in summary)
    print(f'total: {written} explanations written, {refused} refused')
    sys.exit(0 if written or not refused else 1)


if __name__ == '__main__':
    main()
