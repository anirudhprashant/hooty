#!/usr/bin/env python3
"""Fill a word-lab word's sentence from the book's own prose (#370).

A wordlab card prints "From the book: <sentence>" above the meanings, and the sentence comes from the
glossary's evidence window. When that window is empty the card drew no sentence at all, so 237 of 835
words asked a child to fit a meaning into a sentence that was not on screen. The engine no longer lies
about it (no "here", no "read the sentence again"), and this tool puts the sentence back where the book
already says it: the same lesson's prose first, then the rest of the chapter.

Nothing is invented. A sentence is accepted only when
  * it comes from the chapter's own prose (concept body / key points, explain, mcq context, reading passage),
  * it contains the headword (Latin: whole word or a plain inflection; Devanagari: the word as written),
  * it is a whole statement of a readable length, and
  * it is not Devanagari scrambled (two vowel signs on one consonant).

  python3 tools/wordlab-sentences.py --check     # what it would fill, by book
  python3 tools/wordlab-sentences.py --apply     # write work/<book>/chNN/explore.json
  --book hindi-g1                                # one book only
"""
import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, 'work')

DEV = '\u0900-\u097F'
CONS = '\u0915-\u0939\u0958-\u095f'
SIGNS = '\u093e-\u094c\u0962\u0963'
END = re.compile(r'[.!?\u0964\u0965]["\')\u201d\u2019]?$')
# A sentence that talks about the chapter ("This poem is about ...") names the word without using it in a
# situation, so it is the last choice, not the first: the card asks what the word means *here*.
META = re.compile(r'^(?:this (?:chapter|lesson|poem|story|part|song|text)\b|in this (?:chapter|poem|story|lesson)\b'
                  r'|the (?:chapter|poem|story) (?:is|has|tells|shows)\b'
                  r'|\u0907\u0938 (?:\u0915\u0935\u093f\u0924\u093e|\u092a\u093e\u0920|\u0905\u0927\u094d\u092f\u093e\u092f|\u0915\u0939\u093e\u0928\u0940)'
                  r'|\u092f\u0939 (?:\u0915\u0935\u093f\u0924\u093e|\u092a\u093e\u0920|\u0915\u0939\u093e\u0928\u0940))', re.I)


# A line from the chapter's exercise or "language work" box names the word without using it in a
# situation ("भाषा के काम में ... 'सुकुमार' बनाना ... आता है।"). It is not a sentence the word lives in,
# so it is not a book sentence for a fit-the-meaning card either.
EXERCISE = re.compile(r'(?:भाषा के काम|अभ्यास|लिखिए|बताइए|कीजिए|पढ़िए|करना आता है|याद रखिए|व्याख्या'
                      r'|\bexercise\b|answer the following|fill in the blanks|in your notebook|worksheet'
                      r'|\blet us (?:write|read|do|talk|look|find)\b)', re.I)


# A fill-in-the-blank line is a form, not a sentence: it prints a row of dots where the answer goes and
# tells a child nothing about how the word is used.
BLANK = re.compile(r'\.{4,}|…{2,}|_{3,}')


def scrambled(text):
    """Two vowel signs on one consonant is the extractor's scrambling, not Hindi."""
    for w in str(text).split():
        signs = 0
        for ch in w:
            if re.match('[' + CONS + ']', ch):
                signs = 0
            elif re.match('[' + SIGNS + ']', ch):
                signs += 1
                if signs > 1:
                    return True
            elif ch == '\u093c' or re.match('[\u0900-\u0903]', ch):
                continue
            else:
                signs = 0
    return False


def flatten(node, prose_only=True, out=None):
    """Collect prose strings. Questions, options and answers are skipped: a quiz stem is not a page."""
    if out is None:
        out = []
    if isinstance(node, str):
        out.append(node)
        return out
    if isinstance(node, list):
        for v in node:
            flatten(v, prose_only, out)
        return out
    if not isinstance(node, dict):
        return out
    typ = node.get('type')
    for key, val in node.items():
        if isinstance(val, str):
            if not prose_only and key not in ('id', 'title'):
                out.append(val)
            elif key in ('body', 'keyPoints', 'points', 'context', 'passage', 'answer', 'explanation'):
                out.append(val)
            elif typ in ('explain', 'concept', 'worked', 'case') and key in ('prompt',):
                out.append(val)
        else:
            flatten(val, prose_only, out)
    return out


def sentences(texts):
    seen, out = set(), []
    for t in texts:
        if not isinstance(t, str):
            continue
        t = re.sub(r'\s+', ' ', t).strip()
        for s in re.split(r'(?<=[.!?\u0964\u0965])\s+', t):
            s = s.strip(' "\u201c\u201d')
            if len(s) < 15 or len(s) > 170 or s in seen:
                continue
            if not END.search(s):
                continue
            if '____' in s or re.search(r'\bWhich\b.*\?$', s):
                continue
            if not re.match(r'^["\'(\u201c]?[A-Z\u0904-\u0939]', s):
                continue
            if scrambled(s):
                continue
            seen.add(s)
            out.append(s)
    return out


def contains(sentence, word, lang_hi):
    w = word.strip()
    if not w:
        return False
    if lang_hi:
        # Devanagari inflects at the tail: accept the word as written, or its stem before the last matra
        if w in sentence:
            return True
        stem = w[:-1] if len(w) > 3 and re.match('[' + SIGNS + ']', w[-1]) else w
        return re.search(re.escape(stem) + r'[\u093e-\u094c\u0900-\u0903]*(?![' + DEV + '])', sentence) is not None
    low = sentence.lower()
    esc = re.escape(w.lower()).replace(r'\ ', r'[\s-]')
    return re.search(r'(?<![\w-])' + esc + r'(?:s|es|ed|ing)?(?![\w-])', low) is not None


def chapter_sentences(chdir, lesson_key):
    """The card's own lesson first, then the rest of the chapter's prose."""
    own, rest = [], []
    lp = os.path.join(chdir, 'lessons', f'{lesson_key}.json')
    if os.path.exists(lp):
        own = sentences(flatten(json.load(open(lp, encoding='utf-8'))))
    ldir = os.path.join(chdir, 'lessons')
    if os.path.isdir(ldir):
        for f in sorted(os.listdir(ldir)):
            if not f.endswith('.json') or f[:-5] == str(lesson_key):
                continue
            rest += sentences(flatten(json.load(open(os.path.join(ldir, f), encoding='utf-8'))))
    rp = os.path.join(chdir, 'reading.json')
    if os.path.exists(rp):
        d = json.load(open(rp, encoding='utf-8'))
        rest += sentences(flatten(d))
    return own + rest


def report(apply, only_book=None):
    total_empty = total_words = filled = 0
    wrong = wrong_fixed = wrong_cleared = 0
    per_book, missed = {}, []
    changed = []
    for book in sorted(os.listdir(WORK)):
        if only_book and book != only_book:
            continue
        bdir = os.path.join(WORK, book)
        if not os.path.isdir(bdir) or not os.path.isdir(os.path.join(bdir, 'ch01')):
            continue
        lang_hi = book.startswith('hindi') or book.startswith('kannada')
        touched = False
        for ch in sorted(os.listdir(bdir)):
            chdir = os.path.join(bdir, ch)
            ep = os.path.join(chdir, 'explore.json')
            if not os.path.exists(ep):
                continue
            doc = json.load(open(ep, encoding='utf-8'))
            dirty = False
            for key, card in doc.items():
                if not isinstance(card, dict) or card.get('widget') != 'wordlab':
                    continue
                params = card.get('params') or {}
                words = params.get('words') or []
                sents = params.get('sents') or []
                labels = params.get('labels') or {}
                # the two labels the engine now uses when there is no sentence at all
                if 'pickNoSent' not in labels:
                    labels['pickNoSent'] = ('"{w}" का कौन-सा अर्थ फिट बैठता है?' if lang_hi
                                            else 'Which meaning fits "{w}"?')
                    dirty = True
                if 'tryAnother' not in labels:
                    labels['tryAnother'] = 'फिर दूसरा अर्थ चुनिए।' if lang_hi else 'Try another meaning.'
                    dirty = True
                params['labels'] = labels
                while len(sents) < len(words):
                    sents.append('')
                taken = {s for i, s in enumerate(sents) if s and i < len(words)}
                cand = None
                for i, word in enumerate(words):
                    total_words += 1
                    have = (sents[i] or '').strip()
                    if have and (not contains(have, word, lang_hi) or EXERCISE.search(have) or BLANK.search(have)):
                        # A line the word never appears in is not "from the book": it is usually the
                        # word's own gloss pasted into the sentence slot, which hands the child the
                        # answer and teaches nothing (#2 in the 13 Dec verify report). Replace it with
                        # a real book line that uses the word, or take it away so the card asks
                        # plainly, which the engine already knows how to do.
                        wrong += 1
                        taken.discard(have)
                        if cand is None:
                            cand = chapter_sentences(chdir, key)
                        pool = [s for s in cand if s not in taken and contains(s, word, lang_hi)]
                        plain = [s for s in pool if not META.search(s) and not EXERCISE.search(s)]
                        plain = plain or [s for s in pool if not EXERCISE.search(s)]
                        hit = (plain or [''])[0]
                        if hit:
                            sents[i] = hit
                            taken.add(hit)
                            wrong_fixed += 1
                        else:
                            sents[i] = ''
                            wrong_cleared += 1
                            missed.append((book, ch, key, word))
                        changed.append((book, ch, key, word, hit or '(sentence removed)'))
                        dirty = True
                        continue
                    if have:
                        continue
                    total_empty += 1
                    if cand is None:
                        cand = chapter_sentences(chdir, key)
                    pool = [s for s in cand if s not in taken and contains(s, word, lang_hi)]
                    plain = [s for s in pool if not META.search(s) and not EXERCISE.search(s)]
                    plain = plain or [s for s in pool if not EXERCISE.search(s)]
                    hit = (plain or [''])[0]
                    if hit:
                        sents[i] = hit
                        taken.add(hit)
                        filled += 1
                        per_book[book] = per_book.get(book, 0) + 1
                        changed.append((book, ch, key, word, hit))
                        dirty = True
                    else:
                        missed.append((book, ch, key, word))
                params['sents'] = sents
            if dirty and apply:
                json.dump(doc, open(ep, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
                touched = True
        if touched:
            print(f'  wrote {book}')
    print(f'words {total_words}, empty {total_empty}, fillable {filled}, still empty {total_empty - filled}')
    print(f'not from the book {wrong}: repaired {wrong_fixed}, sentences removed {wrong_cleared}')
    for b, n in sorted(per_book.items(), key=lambda x: -x[1]):
        print(f'  {b}: {n}')
    if not apply:
        for row in changed[:12]:
            print('  ', row[0], row[3], '->', row[4][:90])
    json.dump({'changed': changed, 'missed': missed},
              open(os.path.join(ROOT, 'work', 'qa', 'wordlab-sentences.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    return filled


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--book', default=None, help='one book only, e.g. hindi-g4')
    a = ap.parse_args()
    if not (a.check or a.apply):
        ap.error('pass --check or --apply')
    report(a.apply, a.book)
