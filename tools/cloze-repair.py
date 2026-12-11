#!/usr/bin/env python3
"""Rebuild the sentence around a cloze gap, from the chapter's own text.

Defect #127: 120 `clozeline` cards print half a sentence — the gap starts
mid-clause or the tail dangles ("composed by rishis (male seers or sages)").
The generator cut `before`/`after` around the answer word without finding the
sentence it lived in.

This tool looks for the whole sentence, in the chapter's own text, that best
matches the words around the gap; it writes that sentence into `before`/`after`
with the answer word still the gap, and rewrites the lesson's scripted "The
sentence is: …" line so the spoken line matches the card. It never invents a
sentence: candidates come from the chapter sources only (facts, ship bodies,
deep explanations, glossary), and an item with no good match is left alone and
listed as MISS for the teach lane.

  python3 tools/cloze-repair.py --check     # report only, prints every pick
  python3 tools/cloze-repair.py --apply     # rewrite explore.json sources
"""
import json, os, re, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIST = os.path.join(ROOT, 'work/qa/cloze-fragments.json')
FIT = 46 * 3                      # the card draws at most three lines of 46 characters
BOUND = '.!?।॥'
CLOSERS = '”’"\')] '
# book prose first: a ship body or the extracted facts is the book's own sentence;
# deep.json is app-written explanation text, so it only fills in when the book is silent
CORPUS = (('ship/*.json', 0), ('facts_raw.json', 1), ('facts.json', 1), ('glossary.json', 2), ('deep.json', 3))
SKIP_PREFIX = ('The sentence is:', 'Sentence:')
WEAK = 'WEAK'
STOP = set('''a an the and or but if then than that this these those of in on at to for with from by as is are was
were be been being it its his her their our your my we you they he she i not no do does did can could would should
will shall may might must there here when which who whom whose what how why all any some each every both more most
other into over under about also very just only so such own same too then once'''.split())


def norm(s):
    return re.sub(r'\s+', ' ', str(s or '')).replace('\u00a0', ' ').strip()


def strings(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from strings(v)
    elif isinstance(o, list):
        for v in o:
            yield from strings(v)
    elif isinstance(o, str):
        yield o


def tokens(s):
    s = re.sub(r'[^\w\u0900-\u097F\u0C80-\u0CFF\u0100-\u024F]+', ' ', str(s or '').lower())
    return [t for t in s.split() if t and t not in STOP and len(t) > 1]


def sentences(text):
    """split one source string into sentences, keeping the terminal mark"""
    out, start = [], 0
    for i, ch in enumerate(text):
        if ch in BOUND:
            if ch in '।॥':                      # a danda always ends a sentence
                out.append((start, i + 1))
                start = i + 1
                continue
            end = i + 1
            while end < len(text) and text[end] in CLOSERS:
                end += 1
            if end >= len(text) or text[end].isupper() or not text[end].isalpha():
                out.append((start, end))
                start = end
    if start < len(text):
        out.append((start, len(text)))
    return out


BAD_LEAD = {'example', 'incorrect', 'wrong', 'correct', 'why', 'answer', 'hint', 'note', 'tip', 'e.g', 'i.e', 'for example',
            'circle', 'choose', 'fill', 'match', 'tick', 'underline', 'read', 'write', 'say', 'tell'}

BAD_START = {'because', 'and', 'but', 'so', 'which', 'that', 'while', 'when', 'where', 'who', 'whom',
             'क्योंकि', 'कि', 'पर', 'और', 'लेकिन', 'तथा', 'जो', 'जब', 'जहाँ', 'वह', 'यह'}


def is_complete(sent):
    """a child can read this as a sentence: it opens a sentence and closes one"""
    s = norm(sent).strip()
    if not s or len(s.split()) < 4:
        return False
    if re.search(r'_{3,}', s):        # a blank already in the sentence: the card would show two gaps
        return False
    lead = re.split(r'[\s:]', s, 1)[0].lower().strip(',;:.')
    if lead in BAD_LEAD:             # app scaffolding ("Example: a ____ dog."), not the book
        return False
    body = s.lstrip('"\'“‘([—- ')
    if not body:
        return False
    if body[0].isascii() and body[0].isalpha():
        if not body[0].isupper():
            return False
        if body.split()[0].lower().strip(',;:') in BAD_START:
            return False
    elif body.split()[0] in BAD_START:
        return False
    if not (s[-1] in BOUND or (s[-1] in CLOSERS and len(s) > 1 and s[-2] in BOUND)):
        return False
    # no floating punctuation: "unit ." and " ," are the cut, not the book
    if re.search(r'\s[.,;:!?।॥]', s):
        return False
    if not re.search(r'\s', s):
        return False
    return True


def corpus(book, chapter):
    seen, out = set(), []
    for pat, rank in CORPUS:
        for f in sorted(glob.glob(os.path.join(ROOT, 'work', book, chapter, pat))):
            try:
                d = json.load(open(f, encoding='utf-8'))
            except Exception:
                continue
            for s in strings(d):
                n = norm(s)
                if not n or n in seen or n.startswith(SKIP_PREFIX):
                    continue
                seen.add(n)
                out.append((n, rank))
    return out


def options_from(item, book, chapter):
    """every whole sentence of the chapter that contains the answer word, scored by word overlap"""
    before, after = norm(item.get('before')), norm(item.get('after'))
    opts = item.get('options') or []
    ai = item.get('answer')
    if not opts or ai is None or ai >= len(opts):
        return [], 'no answer word'
    ans = norm(opts[ai])
    # the answer word itself is the strongest link between the cut and the sentence
    want = set(tokens(before)) | set(tokens(after)) | set(tokens(ans))
    if not want:
        return [], 'no context words'
    out = []
    for text, rank in corpus(book, chapter):
        for s, e in sentences(text):
            sent = norm(text[s:e])
            if not is_complete(sent):
                continue
            m = None
            for cand in re.finditer(r'(?<!\w)' + re.escape(ans), sent, re.I):
                after_ch = sent[cand.end():cand.end() + 1]
                # भैंसों: the answer भैंस must not be cut out of the middle of its own word
                if after_ch and (after_ch.isspace() is False and after_ch not in '.,;:!?।॥”’"\')]'):
                    import unicodedata
                    if unicodedata.category(after_ch).startswith('M') or after_ch.isalnum():
                        continue
                m = cand
                break
            if not m:
                continue
            if len(sent) > FIT or len(sent.split()) < 4:
                continue
            have = set(tokens(sent))
            hit = want & have
            score = len(hit) / max(1, len(want))
            if not hit:
                continue
            nb, na = norm(sent[:m.start()]), norm(sent[m.end():])
            if nb.endswith(('-', '—', '/')) or na.startswith(('-', '—')):
                continue                # road- safety: the word is glued into a compound
            whole = norm(f'{nb} ____ {na}')
            if len(whole) > FIT or not nb or not na:
                continue
            out.append({'before': nb, 'after': na, 'whole': whole, 'score': round(score, 2),
                        'len': len(whole), 'sent': sent, 'hit': sorted(hit), 'rank': rank})
    out.sort(key=lambda c: (c['rank'], -c['score'], c['len']))
    return out, None


DANGLE = {'of', 'in', 'on', 'at', 'to', 'with', 'from', 'by', 'for', 'and', 'or', 'but', 'as', 'that', 'which',
          'का', 'की', 'के', 'में', 'से', 'और', 'पर', 'को', 'था', 'थी', 'है', 'हैं'}


def fragment(before, after, answer):
    """the same shape #127 describes: opens mid-clause, or the tail dangles"""
    before, after = norm(before), norm(after)
    filled = norm(f'{before} {answer} {after}')
    if before:
        head = filled.lstrip('"\'“‘([')
        if head[:1].isascii() and head[:1].islower():
            return 'opens mid-clause'
    if after:
        tail = after.rstrip('"\'”’)] ').split()
        if tail and tail[-1].lower().strip(',;:') in DANGLE:
            return 'tail dangles on "%s"' % tail[-1]
        if filled[-1:] not in BOUND:
            return 'no sentence end'
    return None


def scan(packsdir):
    total = flagged = 0
    rows = []
    for f in sorted(glob.glob(os.path.join(packsdir, '*', 'pack.json'))):
        try:
            pack = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        for unit in pack.get('units') or []:
            for ch in unit.get('chapters') or []:
                for ls in ch.get('lessons') or []:
                    for act in ls.get('activities') or []:
                        if act.get('type') != 'explore' and act.get('widget') != 'clozeline':
                            continue
                        pr = act.get('params') or {}
                        if (act.get('widget') or pr.get('widget')) != 'clozeline':
                            continue
                        for i, it in enumerate(pr.get('items') or []):
                            total += 1
                            opts = it.get('options') or []
                            if it.get('answer') is None or it['answer'] >= len(opts):
                                continue
                            why = fragment(it.get('before'), it.get('after'), opts[it['answer']])
                            if why:
                                flagged += 1
                                rows.append((os.path.basename(os.path.dirname(f)), ls.get('id'), i, why,
                                             norm(f"{it.get('before')} ____ {it.get('after')}")))
    print('%d clozeline items, %d fragment(s)' % (total, flagged))
    for r in rows:
        print('  %-22s %-26s i%-2d %s | %s' % (r[0], r[1], r[2], r[3], r[4][:90]))


def sync_tasks(dry=False):
    """a clozeline task says the sentence of the item it names, not another item's"""
    changed = files = 0
    for f in sorted(glob.glob(os.path.join(ROOT, 'work', '*', 'ch*', 'explore.json'))):
        d = json.load(open(f, encoding='utf-8'))
        dirty = False
        for key, ex in d.items():
            if not isinstance(ex, dict) or ex.get('widget') != 'clozeline':
                continue
            items = ex['params']['items']
            for t in ex.get('tasks') or []:
                then = str(t.get('then') or '')
                m = re.search(r'item\s*==\s*(\d+)', str(t.get('when') or ''))
                if not m or 'sentence is:' not in then.lower():
                    continue
                i = int(m.group(1))
                if i >= len(items):
                    continue
                it = items[i]
                card = norm(f"{it.get('before')} ____ {it.get('after')}")
                lead = re.split(r'sentence is:', then, flags=re.I)[0]
                new = lead + 'sentence is: ' + card
                if norm(new) != norm(then):
                    changed += 1
                    dirty = True
                    t['then'] = new
        if dirty:
            files += 1
            if not dry:
                json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('%d scripted line(s) %s in %d file(s)' % (changed, 'would change' if dry else 'rewritten', files))


def main():
    if '--sync-tasks' in sys.argv:
        sync_tasks('--dry' in sys.argv)
        return
    if '--scan' in sys.argv:
        i = sys.argv.index('--scan')
        scan(sys.argv[i + 1] if len(sys.argv) > i + 1 else os.path.join(ROOT, 'public/content/packs'))
        return
    apply = '--apply' in sys.argv
    items = json.load(open(LIST, encoding='utf-8'))['items']
    ok = miss = 0
    per_file = {}
    for it in items:
        book, ch, key, idx = it['book'], it['chapter'], str(it['lesson_key']), it['item']
        p = os.path.join(ROOT, 'work', book, ch, 'explore.json')
        d = json.load(open(p, encoding='utf-8'))
        ex = d.get(key) or {}
        if ex.get('widget') != 'clozeline':
            print('SKIP', book, ch, key, idx, 'widget is', ex.get('widget')); miss += 1; continue
        items_list = (ex.get('params') or {}).get('items') or []
        if idx < 0 or idx >= len(items_list):
            print('SKIP', book, ch, key, idx, f'index out of range (len={len(items_list)})'); miss += 1; continue
        clo = items_list[idx]
        cands, why = options_from(clo, book, ch)
        if not cands:
            print('MISS', book, ch, 'l%s' % key, 'i%d' % idx, '-', why or 'no sentence in the chapter uses it',
                  '|', it['sentence'][:55]); miss += 1; continue
        pick = cands[0]
        weak = WEAK if pick['score'] < 0.5 else 'FIX '
        print(weak, book, ch, 'l%s' % key, 'i%d' % idx, '%.2f' % pick['score'], 'r%d' % pick['rank'], '| was:',
              it['sentence'][:48], '| now:', pick['whole'])
        per_file.setdefault(p, []).append((key, idx, pick['before'], pick['after'], pick['whole']))
        ok += 1
    print('\n%d repaired, %d left' % (ok, miss))
    if apply:
        for p, rows in per_file.items():
            d = json.load(open(p, encoding='utf-8'))
            for key, idx, nb, na, whole in rows:
                d[key]['params']['items'][idx]['before'] = nb
                d[key]['params']['items'][idx]['after'] = na
                # the scripted spoken line has to read the sentence on the card
                for t in d[key].get('tasks') or []:
                    then = str(t.get('then') or '')
                    if re.search(r'sentence is:', then, re.I):
                        lead = re.split(r'sentence is:', then, flags=re.I)[0]
                        t['then'] = lead + 'sentence is: ' + whole
            json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('wrote', len(per_file), 'explore.json files')


if __name__ == '__main__':
    main()
