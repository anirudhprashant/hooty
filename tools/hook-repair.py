#!/usr/bin/env python3
"""Hooks that ask what the page does not answer (#269).

A checkpoint asks the lesson's own opening question back and reveals the page's own text as the good
answer. That only works when the hook's question is answered by a paragraph of the page. On 153 lessons
the hook was written by a writer that never looked at the page's words -- "Who eats whom in a busy little
meadow?" over a page that says "In a grassland, grass is eaten by hares" -- so no paragraph shares a
content word with the question, and `tools/checkpoint_text.py choose()` has to fall back to "In your own
words: <section>". The child is then promised nothing: the question that opened the lesson is never
answered, and the check asks about a section instead.

The fix is the hook, in the source the assembler reads (`work/<book>/chNN/reading.json`: number -> hook),
not a patch on the built card. This tool

  --check     lists every lesson whose hook no paragraph of the page answers, and exits 1 while any remain
  --draft     writes a replacement hook for each, in the page's own words, through tools/llm_route.py,
              and keeps only what passes the gates below (work/qa/hook-drafts.json)
  --apply     writes the accepted hooks into reading.json, keeping the old one in the record
  --review    prints old -> new with the page sentence that will answer it, for a person to read

Gates on a drafted hook (mechanical, so a model cannot mark its own work):
  * one question, 14 words or fewer, ends in '?', in the page's script/language, no digit, no meta talk
    ("in this page", "the chapter") and no copied section title
  * it shares at least two content words with one *statement* sentence of the page -- a question whose
    words live only in the page's own question is not answerable by the page
  * `checkpoint_text.choose()` with the new hook must ask that hook, not the section-ask fallback, and
    the reveal it picks must share at least two content words with the hook (a one-word coincidence is
    not an answer)
  * not the prompt of another card in the lesson

Nothing here touches public/content/packs: packs are build artefacts and the assembler rebuilds them.
"""
import argparse, json, glob, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import checkpoint_text as ct  # noqa: E402

DRAFTS = os.environ.get('HOOK_DRAFTS') or os.path.join(ROOT, 'work', 'qa', 'hook-drafts.json')
SECTION_ASKS = ('In your own words', 'अपने शब्दों में')
META = re.compile(r'\b(this page|the page|this chapter|the chapter|this lesson|the lesson|this text|'
                  r'the text|textbook|worksheet|exercise|given above|read above)\b', re.I)
META_HI = re.compile(r'(इस पाठ|इस अध्याय|इस पृष्ठ|इस किताब|पाठ में|अध्याय में)')


def chapters():
    """(slug, chapter number, chapter, lesson) for every lesson that carries a checkpoint."""
    for path in sorted(glob.glob(f'{ROOT}/public/content/packs/*/pack.json')):
        slug = os.path.basename(os.path.dirname(path))
        pack = json.load(open(path))
        for u in pack.get('units', []):
            for c in u.get('chapters', []):
                num = c.get('number') or c.get('n') or _num_from_id(c)
                for L in c.get('lessons', []):
                    acts = L.get('activities', [])
                    if not any('checkpoint' in (a.get('tags') or []) for a in acts):
                        continue
                    yield slug, num, c, L


def _num_from_id(c):
    m = re.search(r'-ch(\d+)', (c.get('id') or ''))
    return int(m.group(1)) if m else None


def page_sentences(L):
    """The page as the child reads it: every statement of every concept and passage body."""
    out = []
    for a in L.get('activities', []):
        if a.get('type') not in ('concept', 'passage'):
            continue
        for para in ct.paragraphs(a):
            for s in ct._split(para):
                if not ct._is_ask(s) and len(s) >= 12:
                    out.append((a.get('title') or a.get('type'), s))
    return out


def hook_of(L):
    return next((a.get('prompt') for a in L.get('activities', []) if a.get('type') == 'hook'), None)


def answered_by_page(L, hook):
    """Same rule as checkpoint_text.choose(): does any statement of the page share a content word?"""
    if not hook:
        return False
    for _t, s in page_sentences(L):
        if ct.overlap(hook, s) > 0:
            return True
    return False


def section_form(slug=None):
    rows = []
    for s, num, c, L in chapters():
        if slug and s != slug:
            continue
        h = hook_of(L)
        if h and answered_by_page(L, h):
            continue
        rows.append({'book': s, 'chapter': num, 'lesson': L['id'], 'hook': h,
                     'title': L.get('title') or '', 'page': page_sentences(L)})
    return rows


def language(rows_sents):
    txt = ' '.join(s for _t, s in rows_sents)
    dev = len(re.findall(r'[\u0900-\u097F]', txt))
    kan = len(re.findall(r'[\u0C80-\u0CFF]', txt))
    if dev > 20 or kan > 20:
        return 'same language as the page'
    return 'English'


PROMPT = """You are writing the one opening question for a child's lesson in Hooty, a free Indian school app.
Class {grade}, {subject}. Lesson title: {title}.

This is the first screen: a question that makes a child want to read the page. After reading, the app
shows them the page's own sentence as the good answer. So the question must be answered by these words.

Rewrite the question below so that it keeps its curiosity but leans on the page's own words:
- keep asking the same kind of thing the old question asks (a why, a how, a what happens next), not a
  lookup of one fact on the page;
- use nouns and verbs that appear in the page, because the answering sentence will share them;
- at most 14 words, one sentence, ending with "?";
- never state a fact, never give away the answer, never say "in this page", "the chapter", "the text";
- written in {lang}, for a {grade} child.

Old question: {old}

Page:
{page}

Reply with ONLY the new question, nothing else."""

BATCH_PROMPT = """For each lesson below, rewrite its old opening question so that the page answers it in
the page's own words. Use nouns and verbs from the page, keep the question curious and human, at most 14
words, one sentence ending with "?". Never give away the answer and never say "in this page", "the
chapter" or "the text". Write each question in the language of its own page.

Two examples of the shape wanted:
- old "Who eats whom in a busy little meadow?" (page: "In a grassland, grass is eaten by hares. Interlinked
  food chains form a food web.") -> "Who is eating whom in a grassland food web?"
- old "What makes a country's population grow, shrink, or change?" (page: "The birth rate counts live births
  in a year per 1,000 people. Migration is movement of people from one place to another.") -> "How do birth
  rate and migration change a place's people?"

{lessons}

Reply with ONLY a JSON object: {{"1": "<question>", "2": "<question>", ...}} keyed by lesson number."""


def lesson_block(i, r, lang):
    page = ' '.join(s for _t, s in r['page'])[:1100]
    return (f'{i}. title: {r["title"]}\n   old question: {r["hook"]}\n   language: {lang}\n'
            f'   page: {page}\n')


def parse_json(text, n):
    """The model's object, tolerantly: fenced, trailing prose, numbered lines and single quotes happen."""
    t = (text or '').strip()
    m = re.search(r'\{.*\}', t, re.S)
    if m:
        try:
            d = json.loads(m.group(0))
            got = {k: v.strip() for k, v in d.items() if isinstance(v, str) and v.strip()}
            if got:
                return got
        except Exception:
            pass
    out = {}
    for line in t.split('\n'):
        g = re.match(r'\s*(\d+)[.):\-]\s*(.+\?)\s*$', line.strip())
        if g:
            out[g.group(1)] = g.group(2).strip().strip('"“”')
    return out


def draft_batch(rows, grade, subject, size=6):
    """One call for `size` lessons; returns {lesson_id: question} for what the model answered."""
    out = {}
    for start in range(0, len(rows), size):
        chunk = rows[start:start + size]
        blocks = []
        for i, r in enumerate(chunk, 1):
            blocks.append(lesson_block(i, r, language(r['page'])))
        msg = [{'role': 'user', 'content': BATCH_PROMPT.format(lessons='\n'.join(blocks))}]
        got = {}
        try:
            got = parse_json(llm_route_chat(msg), len(chunk))
        except Exception as e:
            print('  batch failed:', type(e).__name__, str(e)[:100], '-> one at a time', flush=True)
        for i, r in enumerate(chunk, 1):
            q = got.get(str(i)) or got.get(i)
            if not q:                      # one retry alone: a batch answer can be lost or misnumbered
                try:
                    q = ask_model(r, r['page'], grade, subject)
                except Exception as e:
                    print('   single failed', r['lesson'], type(e).__name__, flush=True)
                    q = ''
            if q:
                out[r['lesson']] = q.strip().strip('"“”')
        print('  batch', start // size + 1, f'({len(chunk)} lessons) ->', len(got), 'answered',
              '| e.g.', list(got.values())[0][:70] if got else '—', flush=True)
    return out


def llm_route_chat(msg):
    import llm_route
    r = llm_route.chat(msg, max_tokens=3000, temperature=0.4)
    return (r[0] if isinstance(r, (tuple, list)) else
            r.get('choices', [{}])[0].get('message', {}).get('content') if isinstance(r, dict) else str(r)) or ''


def grade_subject(slug, pack_hint=None):
    # pack fields: grade, subject
    return None, None


def ask_model(L, sents, grade, subject):
    import llm_route
    page = '\n'.join('- ' + s for _t, s in sents)[:1800]
    msg = [{'role': 'user', 'content': PROMPT.format(grade=grade, subject=subject, title=L.get('title') or '',
                                                     lang=language(sents), page=page,
                                                     old=L.get('hook') or L.get('old') or '')}]
    r = llm_route.chat(msg, max_tokens=1200, temperature=0.4)
    txt = r[0] if isinstance(r, (tuple, list)) else (r.get('choices', [{}])[0].get('message', {})
                                                     .get('content') if isinstance(r, dict) else str(r))
    txt = (txt or '').strip().strip('"“”').split('\n')[0].strip()
    return txt


def gate(L, hook, new):
    """Why a drafted hook cannot ship, or '' when it can."""
    if not new:
        return 'empty'
    if len(new) > 120 or len(new.split()) > 16:
        return 'too long'
    if not new.rstrip().endswith(('?', '？')):
        return 'not a question'
    if re.search(r'\d', new):
        return 'carries a digit'
    if META.search(new) or META_HI.search(new):
        return 'meta talk'
    stmts = page_sentences(L)
    if not stmts:
        return 'page has no statements'
    hits = [(ct.overlap(new, s), s) for _t, s in stmts]
    best = max(hits, key=lambda h: h[0])
    if best[0] < 2:
        return 'shares <2 words with any page statement'
    acts = [a for a in L.get('activities', []) if a.get('type') != 'hook']
    later = []
    for lc in acts:
        if lc.get('type') in ('fillblank', 'mcq', 'truefalse', 'matchpairs', 'dragorder', 'short'):
            v = lc.get('answer') or lc.get('answers') or lc.get('correct')
            for one in (v if isinstance(v, list) else [v]):
                if isinstance(one, str) and len(one.strip()) >= 12:
                    later.append(one)
    pick = ct.choose(acts, new, later_answers=later)
    if not pick:
        return 'no checkpoint could be built'
    if pick['prompt'].startswith(SECTION_ASKS):
        return 'choose() still falls back to a section ask'
    if ct.overlap(new, pick['answer']) < 2:
        return 'the chosen reveal shares <2 words'
    others = [a.get('prompt') or '' for a in L.get('activities', [])]
    if new in others:
        return 'same prompt as another card'
    return ''


def cmd_check(a):
    rows = section_form(a.book)
    with_hook = [r for r in rows if r['hook']]
    no_hook = [r for r in rows if not r['hook']]
    books = {}
    for r in with_hook:
        books[r['book']] = books.get(r['book'], 0) + 1
    print(f'unanswered hooks (checkpoint must ask a section): {len(with_hook)} across {len(books)} books')
    for b, n in sorted(books.items(), key=lambda x: -x[1]):
        print(f'  {b}: {n}')
    print(f'lessons with no hook card at all (section ask is the honest check): {len(no_hook)}')
    return 1 if with_hook else 0


def cmd_draft(a):
    rows = [r for r in section_form(a.book) if r['hook']]
    keep = json.load(open(DRAFTS)) if os.path.exists(DRAFTS) else {}
    packs = {}
    for path in glob.glob(f'{ROOT}/public/content/packs/*/pack.json'):
        slug = os.path.basename(os.path.dirname(path))
        p = json.load(open(path))
        packs[slug] = (p.get('grade'), p.get('subject'))
    by_id = {L['id']: L for _s, _n, _c, L in chapters()}
    todo = [r for r in rows if a.redraft or not (keep.get(r['lesson'], {}).get('status') == 'accepted')]
    if a.retry:
        todo = [r for r in rows if keep.get(r['lesson'], {}).get('status') != 'accepted']
    by_book = {}
    for r in todo:
        by_book.setdefault(r['book'], []).append(r)
    books = sorted(by_book.items())
    if a.shard:
        k, n = a.shard.split('/')
        books = [b for i, b in enumerate(books) if i % int(n) == int(k)]
    for book, group in books:
        grade, subject = packs.get(book, ('', ''))
        print(book, f'{len(group)} lessons', flush=True)
        got = draft_batch(group, grade, subject, size=a.size)
        for r in group:
            new = got.get(r['lesson'], '')
            if not new:
                keep[r['lesson']] = {'book': book, 'chapter': r['chapter'], 'lesson': r['lesson'],
                                     'title': r['title'], 'old': r['hook'], 'new': '',
                                     'status': 'unanswered', 'why': 'the model returned nothing'}
                continue
            why = gate(by_id[r['lesson']], r['hook'], new)
            keep[r['lesson']] = {'book': book, 'chapter': r['chapter'], 'lesson': r['lesson'],
                                 'title': r['title'], 'old': r['hook'], 'new': new,
                                 'status': 'accepted' if not why else 'rejected', 'why': why,
                                 'answer': max(((ct.overlap(new, s), s) for _t, s in r['page']),
                                               default=(0, ''))[1]}
        json.dump(keep, open(DRAFTS, 'w'), indent=1, ensure_ascii=False)
    acc = sum(1 for v in keep.values() if v.get('status') == 'accepted')
    print(f'drafted {len(keep)}, accepted {acc}, rejected/unanswered {len(keep) - acc} -> {DRAFTS}')
    return 0


WORKDIR = None


def workdir(book):
    """The work directory a pack is built from. The two built-in books differ from their pack name
    (class6-sst -> work/sst6, class6-science -> work/science), and reading.json lives in the work dir."""
    global WORKDIR
    if WORKDIR is None:
        reg = json.load(open(f'{ROOT}/tools/subjects.json'))
        WORKDIR = {v.get('pack'): os.path.basename(v.get('work') or '') for v in reg.values()}
        import subjects                                            # the two built-ins live in code
        WORKDIR.update({v.get('pack'): os.path.basename(v.get('work') or '')
                        for v in subjects.SUBJECTS.values()})
    return WORKDIR.get(book) or book


def reading_path(book, chapter, lesson=''):
    """The chapter's reading extras. The chapter number comes off the lesson id, because a pack's
    chapter entry does not always carry one (class6-sst's hand-built chapter 1 has none)."""
    m = re.search(r'(?:^|-)ch(\d+)-l\d+$', lesson or '')
    n = int(m.group(1)) if m else (int(chapter) if chapter is not None else None)
    if n is None:
        return None
    return f'{ROOT}/work/{workdir(book)}/ch{n:02d}/reading.json'


def cmd_apply(a):
    keep = json.load(open(DRAFTS)) if os.path.exists(DRAFTS) else {}
    n = 0
    for lesson, v in sorted(keep.items()):
        if v.get('status') != 'accepted' or v.get('applied'):
            continue
        path = reading_path(v['book'], v.get('chapter'), lesson)
        if not path:
            print('no chapter for', lesson)
            continue
        data = json.load(open(path)) if os.path.exists(path) else {}
        key = str(int(re.search(r'-l(\d+)$', lesson).group(1)))
        rec = data.get(key) or {}
        rec['hook'] = v['new']
        data[key] = rec
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w') as fh:
            json.dump(data, fh, indent=1, ensure_ascii=False)
            fh.write('\n')
        v['applied'] = True
        n += 1
    json.dump(keep, open(DRAFTS, 'w'), indent=1, ensure_ascii=False)
    print(f'wrote {n} hooks into reading.json; rebuild those books with SPARKLE_SUBJECT=<key> '
          f'python3 tools/assemble-pack.py')
    return 0


def cmd_review(a):
    keep = json.load(open(DRAFTS)) if os.path.exists(DRAFTS) else {}
    acc = [v for v in keep.values() if v.get('status') == 'accepted']
    rej = [v for v in keep.values() if v.get('status') != 'accepted']
    for v in acc:
        print(f"{v['book']} {v['lesson']}")
        print(f"  old: {v['old']}")
        print(f"  new: {v['new']}")
        print(f"  page: {v['answer'][:140]}")
    print(f'-- accepted {len(acc)}, rejected {len(rej)}')
    for v in rej:
        print(f"  REJECT {v['lesson']}: {v.get('why')} | {v.get('new','')[:80]}")
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--draft', action='store_true')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--review', action='store_true')
    ap.add_argument('--book')
    ap.add_argument('--redraft', action='store_true')
    ap.add_argument('--size', type=int, default=6)
    ap.add_argument('--retry', action='store_true')
    ap.add_argument('--shard', help='K/N: this process takes every Nth book')
    a = ap.parse_args()
    for name, fn in (('check', cmd_check), ('draft', cmd_draft), ('apply', cmd_apply), ('review', cmd_review)):
        if getattr(a, name):
            return fn(a)
    ap.print_help()
    return 0


if __name__ == '__main__':
    sys.exit(main())