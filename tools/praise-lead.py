#!/usr/bin/env python3
"""Measure what a wrong pick shows under a graded card's explanation.

The feedback sheet prints `activity.explanation` under both verdicts, so a card written as praise
("Well done! ...", "बहुत बढ़िया! ...") congratulated a child underneath a red Wrong heading. The engine
now takes those clauses out on a miss (`withoutPraise` in public/engine/app.js) and keeps them on the right
sheet. This tool reads the clause list straight out of app.js, so the measurement is the engine's own
contract rather than a second copy that can drift.

    python3 tools/praise-lead.py            # counts, top books, no exit code
    python3 tools/praise-lead.py --check    # exit 1 if a praise-ish clause is NOT in the engine's list

The second mode is the gate: new content that opens or closes with a compliment in words the engine does
not know would otherwise ship silently and go un-stripped on a miss. It deliberately over-reports (a marker
word inside a clause it cannot confirm) so a human reads it, and it never reports zero by hiding work.
"""
import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
APP = os.path.join(ROOT, 'public/engine/app.js')
PACKS = os.path.join(ROOT, 'public/content/packs')

# Words that mark a clause as a compliment rather than a statement of fact. Broad on purpose: the gate is
# allowed to ask a human, it is not allowed to miss a card.
MARKERS = re.compile(
    r"(correct|right|yes|well done|well spotted|well thought|good\b|great\b|nice\b|perfect|exactly|spot on|"
    r"brilliant|amazing|excellent|superb|lovely|clever|sharp observation|you got|you found|you spotted|"
    r"you chose|that is right|that's right|that\u2019s right|that's it|keep going|"
    r"सही|शाबाश|बढ़िया|बढिया|अच्छ|वाह|शानदार|बिलकुल|बिल्कुल|खूब|ठीक|ध्यान से)",
    re.I,
)

SENTENCE = re.compile(r'[^!।.]+[!।.]?')

# Words that, on their own, are a compliment and nothing else. A clause built only from these is praise even if
# the engine's list has not met its exact wording yet; that is the residue the gate exists to catch. Whole words
# only, so "Correct simplification makes all three methods give the same answer" is not mistaken for "Correct!".
PRAISE_ONLY = re.compile(
    r'^((great|good|nice|excellent|well|done|perfect|brilliant|superb|amazing|lovely|clever|right|exactly|'
    r'correct|yes|spot|on|that|it|is|you|got|found|spotted|chose|memory|recall|remembering|remember|'
    r'job|work|thinking|choice|start|keep|going|listening|measuring|spotting|sharing|counting|'
    r'बहुत|बढ़िया|बढिया|शाबाश|सही|वाह|शानदार|बिलकुल|अच्छा|अच्छे|खूब|ठीक|सोचा|पहचाना|किया|दिया)'
    r'(?![a-z])[!\s.,;:।…]*)+$',
    re.I,
)

# Clauses the marker words flag but a human has read and ruled out: statements of fact that happen to contain
# "right", "good" or "अच्छा", not compliments. Each one is named, so adding to this set is a decision, never a
# way to make the gate quiet.
REVIEWED_NOT_PRAISE = {
    'She devoured everything with her eyes!',
    "The spectacles were right there on Papa's head all along!",
    'उनका शक सही निकला!',
    'जड़ मज़बूत हो तो फल अच्छा मिलता है!',
    'Lovely colour change!',
    'Good microbes at work!',
    'Good microbes help us digest our food, so chew well and thank them!',
}


def praise_key(s):
    """The comparison key the engine uses: punctuation and Devanagari joiners dropped, case folded."""
    return re.sub('[!।.,;:…"\'‘’“”\\s\u200c\u200d\u093c]+', '', str(s)).lower()


def without_praise(text, known):
    """The engine's withoutPraise(), in Python: whole clauses whose key is a known compliment come out, and the
    reason they were wrapped around stays. Read off public/engine/app.js so the two cannot drift."""
    parts = SENTENCE.findall(str(text))
    return re.sub(r'\s+', ' ', ''.join(p for p in parts if praise_key(p) not in known)).strip()


def engine_clauses():
    src = open(APP, encoding='utf-8').read()
    m = re.search(r'const PRAISE_CLAUSES = new Set\(\[(.*?)\]\.map', src, re.S)
    if not m:
        sys.exit('praise-lead: PRAISE_CLAUSES not found in public/engine/app.js')
    return {praise_key(json.loads(s)) for s in re.findall(r'"[^"]*"', m.group(1))}


def cards():
    for path in sorted(glob.glob(os.path.join(PACKS, '*', 'pack.json'))):
        book = os.path.basename(os.path.dirname(path))
        pack = json.load(open(path, encoding='utf-8'))
        for unit in pack.get('units', []):
            for chapter in unit.get('chapters', []):
                lessons = list(chapter.get('lessons', []))
                if chapter.get('boss'):
                    lessons.append(chapter['boss'])
                for lesson in lessons:
                    for act in lesson.get('activities', []):
                        # The defect only exists where the sheet can be reached with a wrong pick: a card with
                        # options and no per-option why line to teach from instead.
                        if 'options' in act and 'why' not in act and act.get('explanation'):
                            yield book, lesson['id'], act['id'], act['explanation']


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='exit 1 on a praise-ish clause the engine does not strip')
    args = ap.parse_args()

    known = engine_clauses()
    stripped = 0          # cards whose wrong sheet loses at least one clause
    unknown = []          # (book, lesson, card, clause) the gate wants a human to see
    residue = []          # (book, lesson, card, clause) praise still standing after the engine's own strip
    books = {}
    seen = 0
    for book, lesson, card, explanation in cards():
        seen += 1
        parts = [p for p in SENTENCE.findall(explanation) if p.strip()]
        hit = [p for p in parts if praise_key(p) in known]
        if hit:
            stripped += 1
            books[book] = books.get(book, 0) + 1
        for p in parts:
            clause = p.strip()
            if praise_key(clause) in known or not clause.endswith('!'):
                continue
            if clause in REVIEWED_NOT_PRAISE:
                continue
            if MARKERS.search(clause):
                unknown.append((book, lesson, card, clause))
        # What a miss actually shows: the engine's own strip, run against the list it reads from app.js. A clause
        # left behind that is nothing but praise is the defect, whatever wording it uses.
        for rest in SENTENCE.findall(without_praise(explanation, known)):
            rest = rest.strip()
            if rest and PRAISE_ONLY.match(rest) and rest not in REVIEWED_NOT_PRAISE:
                residue.append((book, lesson, card, rest))

    print('praise-lead: %d graded no-why cards keep an explanation; %d lose a praise clause on a miss'
          % (seen, stripped))
    top = ', '.join(sorted(books, key=lambda b: books[b], reverse=True)[:5])
    print('books touched: %d  top: %s' % (len(books), top))
    if residue:
        print('\n%d praise clause(s) still standing after the engine\'s strip (a miss would show these):' % len(residue))
        for book, lesson, card, clause in residue[:40]:
            print('  %s %s %s  %r' % (book, lesson, card, clause))
        if len(residue) > 40:
            print('  ... %d more' % (len(residue) - 40))
        if args.check:
            sys.exit(1)
    if unknown:
        print('\n%d praise-ish clause(s) the engine does not know (a miss would still show these):' % len(unknown))
        for book, lesson, card, clause in unknown[:40]:
            print('  %s %s %s  %r' % (book, lesson, card, clause))
        if len(unknown) > 40:
            print('  ... %d more' % (len(unknown) - 40))
        if args.check:
            sys.exit(1)
    else:
        print('\nevery praise-ish clause on a graded card is stripped on a miss')


if __name__ == '__main__':
    main()
