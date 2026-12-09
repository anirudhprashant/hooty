#!/usr/bin/env python3
"""Give a glossary term the sentence it actually lives in.

Defect #237: the `src.ev` quote a glossary term carries was written as a term-centred *window*
("India offers immense diversity in its landscapes, people,"), a run of words cut at a character
count rather than a sentence. The cloze card prints that window as if it were prose, so a child reads
"…immense ____ in its landscapes, people," with a comma where a full stop belongs. 133 items in 81
lessons came off that shape.

The chapter's own text is already on disk (reading.json: passage.body per lesson), so the honest fix is
to re-extract: for every term whose ev is not a whole sentence, find the sentence in the chapter text
that contains the term and use that verbatim. Nothing is rewritten by hand, and a term whose sentence
is not in the text keeps its old ev and simply loses its card at build time.

  python3 tools/regen-ev.py --check   # report, change nothing
  python3 tools/regen-ev.py           # rewrite glossary.json for the chapters that need it
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = f'{ROOT}/work'
sys.path.insert(0, HERE)
from subjects import SUBJECTS  # noqa: E402

MINLEN, MAXLEN = 15, 110

END_EN = re.compile(r'[.!?][\"\'”’)]?$')
END_HI = re.compile(r'(?:[।॥]|[!?.])[\"’\']?$')
FINITE_HI = re.compile('(है|हैं|था|थी|थे|गा|गी|गे|या|यी|ये|ता|ती|ते|रहा|रही|रहे|चला|चली|चले|सकते|देते|लेते|जानते|कहते|लगाया|कीजिए|करें|करो|किया|गए|गई|हुआ|हुई|हुए)$')
SENT_HI = re.compile(r'([^।॥!?\n]+[।॥!?])')
SENT_EN = re.compile(r'([^.!?\n]+[.!?])')
WORD = re.compile(r'[\w\u0900-\u097F\u200c\u200d]+', re.U)


def clean(s):
    return re.sub(r'\s+', ' ', str(s or '')).strip()


def broken(ev, hindi):
    t = clean(ev)
    if not t:
        return True
    if t.endswith(('–', '—', '-', ',', ';', ':')):
        return True
    if hindi:
        return not END_HI.search(t) and not FINITE_HI.search(t)
    return not END_EN.search(t)


def norm(s):
    return re.sub(r'[\W_]+', '', str(s)).lower()


def sentences(prose):
    out = []
    for chunk in re.split(r'\n+', prose):
        chunk = clean(chunk)
        if not chunk:
            continue
        # A dot inside a number ("1.4 billion") is not a sentence end: the tail after a dot has to open
        # like a sentence (whitespace, then a capital or a quote).
        for s in re.split(r'(?<=[।॥!?])\s*|(?<=\.)\s+(?=[A-Z“"\'‘])', chunk):
            s = clean(s)
            if len(s) >= MINLEN:
                out.append(s)
    return out


def term_forms(t):
    forms = [t.get('term')] + list(t.get('aka') or [])
    out = []
    for f in (clean(x) for x in forms):
        if not f or len(norm(f)) < 2:
            continue
        out += [f, f + 's', f + 'es']
        if f.lower().endswith('s') and len(f) > 3:
            out.append(f[:-1])
    return list(dict.fromkeys(out))


def best_sentence(forms, sents):
    best = None
    for s in sents:
        low = s.lower()
        counts = sum(low.count(f.lower()) for f in forms)
        # the word has to appear as a word, not inside a longer word
        hit = any(re.search(r'(?<![\w\u0900-\u097F])' + re.escape(f.lower()) + r'(?![\w\u0900-\u097F])', low) for f in forms)
        if not hit or counts > 2:
            continue
        if len(s) > MAXLEN:
            continue
        score = (0 if counts == 1 else 1, len(s))
        if best is None or score < best[0]:
            best = (score, s)
    return best[1] if best else None


def chapter_prose(ch):
    """The chapter's own words, nothing written for teaching. facts.json holds rewritten `say` lines
    ("The head moves."), which are not the book's sentence and must never be quoted as one."""
    texts = []
    rp = f'{ch}/reading.json'
    if os.path.exists(rp):
        try:
            d = json.load(open(rp, encoding='utf-8'))
            for v in d.values():
                body = ((v or {}).get('passage') or {}).get('body')
                if body:
                    texts.append(body)
        except Exception:
            pass
    return '\n'.join(texts)


def main(dry):
    changed_terms = fixed_chapters = unfixable = 0
    per_book = {}
    for book, sub in sorted(SUBJECTS.items()):
        for ch in sorted(glob.glob(f'{ROOT}/{sub["work"]}/ch*')):
            gp = f'{ch}/glossary.json'
            if not os.path.exists(gp):
                continue
            try:
                g = json.load(open(gp, encoding='utf-8'))
            except Exception:
                continue
            terms = g.get('terms') if isinstance(g, dict) else g
            if not terms:
                continue
            hindi = sub.get('language') == 'hi'
            prose = None
            sents = None
            touched = 0
            for t in terms:
                for src in t.get('src') or []:
                    ev = src.get('ev')
                    if not broken(ev, hindi):
                        continue
                    if prose is None:
                        prose = chapter_prose(ch)
                        if not prose:
                            break
                        sents = sentences(prose)
                    forms = term_forms(t)
                    good = best_sentence(forms, sents or [])
                    if not good:
                        unfixable += 1
                        print(f'  no sentence: {book} {os.path.basename(ch)} {t.get("term")!r} (ev {ev!r})')
                        continue
                    if dry:
                        print(f'  {book} {os.path.basename(ch)} {t.get("term")!r}\n    old: {ev}\n    new: {good}')
                    else:
                        src['ev'] = good
                    changed_terms += 1
                    touched += 1
            if touched and not dry:
                json.dump(g, open(gp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
                changed_terms += 0
            if touched:
                fixed_chapters += 1
                per_book[book] = per_book.get(book, 0) + touched
    print(f'\n{changed_terms} ev rewritten in {fixed_chapters} chapters; {unfixable} terms have no sentence in the text')
    print('by book:', per_book)


if __name__ == '__main__':
    main('--check' in sys.argv)
