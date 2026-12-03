#!/usr/bin/env python3
"""Find Devanagari that a child cannot read, and count it the same way every time.

The NCERT Hindi PDFs were read by a text extractor that reorders matras: "दूसरी दुनिया" arrives as
"दसूरी दनिया", "संध्या" as "सधं ्या", and some characters arrive as U+FFFD. The strings are already
broken in the source, so they are broken in every card that quotes the book, which is exactly where a
child is being taught to read and spell.

Three shapes, all detectable without a dictionary:
  replacement  U+FFFD somewhere in the text
  detached     a matra or halant that starts a token, or a space inside a Devanagari word followed by
               a matra ("सधं ्या", "दनि ु या")
  doubled      the same vowel sign twice ("हैंं", "रााजाा")
  reordered    two vowel signs on one letter, an anusvara before a vowel sign, or a vowel sign before a
               halant ("भरूी", "चदंा", "मसु्काते") — the same reorder, with no space to show it.
               A reorder that lands the vowel on the *next* consonant ("दसूरी" for "दूसरी") is legal-looking
               shape for shape, so this scan cannot prove it: that one needs the word matcher in
               tools/hindi-repair.py, and tools/text-gate.py tests both layers.

  danda        a combining mark sitting *after* a sentence terminator ("जाती हू।ँ", "कहते ह।ैं"). A
               danda ends a sentence and nothing attaches to it, so a mark that lands beyond one has
               been cut off the syllable it belongs to: the child reads a full stop in the middle of a
               word. The word is "हूँ" and the sentence is "… जाती हूँ।"; the extractor printed the
               danda into the middle of it.

Two more shapes need a word list (hindi-words.txt, fetched by tools/hindi-words.sh) because they are
legal Devanagari shape for shape:
  split        two adjacent words that are not words separately and are one word together ("छे द",
               "सफ़े द", "के वल"). न/क/व are never glued — they are real words on their own.
  moved-mark   an anusvara/chandrabindu one consonant to the right of its vowel ("इतंज़ार", "शखं"),
               which becomes a real word when the mark moves back.

  python3 tools/hindi-scan.py                 # every Hindi pack in public/content
  python3 tools/hindi-scan.py --json out.json # machine-readable, per lesson and per string
  python3 tools/hindi-scan.py --live          # the same against hooty.org (what a child actually gets)

Exit code 1 when anything is found, so a cron or a lane can gate on it.
"""
import collections
import glob
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPLACEMENT = '\ufffd'
CONSONANT = '\u0915-\u0939\u0958-\u095f\u0979\u097a'
MATRA = '\u093a-\u094c\u0951-\u0957\u0962\u0963'
HALANT = '\u094d'
ZERO_WIDTH = '\u200c\u200d\ufeff'

DETACHED_START = re.compile(r'[\s"\'(\\[{]+[' + MATRA + HALANT + r']')
SPACE_INSIDE = re.compile(f'[{CONSONANT}][{MATRA}]?[\\s]+[{MATRA}{HALANT}]')
DOUBLED = re.compile(f'([{MATRA}])\\1')
STRAY_ZERO_WIDTH = re.compile(f'[{CONSONANT}][{ZERO_WIDTH}][{CONSONANT}]')
# An English word left inside Hindi text ("जिसे अ unclean माना जाता है", "पद्म Shri", "Preethibhoj").
# A Hindi book names these in Devanagari (इसरो, पद्म श्री), and a child reading Hindi cannot read the
# English one. Not a matra fault, but the same kind of unreadable text.
LATIN_WORD = re.compile(r'(?<![A-Za-z])[A-Za-z]{2,}(?![A-Za-z])')
# A space the extractor left between a word and the punctuation that belongs to it ("डरे -डरे",
# "धारा ,", "न्यारा ।"). Legal Devanagari shape for shape, so only a spacing rule finds it; a child
# reads it as a gap in the sentence.
SPACE_COMMA = re.compile('[\u0900-\u097F] +[,]')
SPACE_DANDA = re.compile('[\u0900-\u097F] +[।॥]')
SPACE_HYPHEN = re.compile('[\u0900-\u097F] +[-\u2013\u2014](?=[\u0900-\u097F])')
# A combining mark cannot follow a sentence terminator: it only ever attaches to a letter. When one sits
# after the danda, the extractor printed the full stop into the middle of the word ("हू।ँ" for "हूँ।",
# "ह।ैं" for "हैं।"), and the child reads the sentence break where the syllable is. A consonant or an
# independent vowel after a danda is only a missing space, which still reads, so it is not this shape.
DANDA_MARK = re.compile('[\u0964\u0965][\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962\u0963]')
# A vowel sign belongs to the consonant on its left, one per consonant, before any anusvara, and never
# before a halant. Two vowels on one letter ("भरूी", "दसूरी"), an anusvara then a vowel ("चदंा") or a vowel
# then a halant ("मसु्काते") is the extractor's own reorder happening *inside* a word, with no space to
# give it away. `पढ़िए` is not a hit: the nukta (U+093C) is not a vowel sign.
VOWEL = '\u093e-\u094c\u0951-\u0957\u0962\u0963'
VOWEL_START = '\u0905-\u0914'   # अ-औ: an independent vowel starts a unit on its own
REORDERED = re.compile(f'[{VOWEL}][{VOWEL}]|[{VOWEL}]{HALANT}|[\u0901\u0902][{VOWEL}]')


# The same two dictionary-gated shapes tools/hindi-repair.py repairs. Kept in step with it by hand:
# the repair tool decides what to write, this one decides whether anything is still written wrong.
WORD_SPAN = re.compile(f'[{CONSONANT}\\u0900-\\u0963\\u0966-\\u097F]+')
SINGLE_CONSONANT = re.compile(f'^[{CONSONANT}]$')
MOVED_MARK = '\u0901\u0902'
NEVER_GLUE = {'न', 'क', 'व'}
PAIR_REFUSE = {('के', 'प')}


def move_mark_variants(word):
    out = set()
    for i, char in enumerate(word):
        if char in MOVED_MARK and i >= 1:
            j = i - 1
            while j > 0 and (word[j] in MOVED_MARK or word[j] in VOWEL or word[j] == HALANT
                             or word[j] == '\u093c'):
                j -= 1
            candidate = word[:j] + char + word[j:i] + word[i + 1:]
            if candidate != word:
                out.add(candidate)
    return out


PRE_BASE_I = '\u093f'   # ि: in Unicode it follows its consonant, and the font draws it before
REPH = '\u0930\u094d'     # र् : a reph belongs IN FRONT of the consonant it hangs from
NUKTA = '\u093c'


def clusters(word):
    """Split a token into the units a reorder can move: base (+nukta, +halant), then its matras.

    The split is what makes a move measurable. वर्षा is व | र् | षा, and the corrupted वषार् is the same
    three units in the order व | षा | र्.
    """
    out, i, n = [], 0, len(word)
    while i < n:
        char = word[i]
        if char == PRE_BASE_I and i + 1 < n:      # mis-placed ि already in front of a consonant
            out.append(char + word[i + 1])
            i += 2
            continue
        if re.match(f'[{VOWEL_START}]', char) or re.match(f'[{CONSONANT}]', char):
            unit = char
            i += 1
            if i < n and word[i] == NUKTA:
                unit += word[i]
                i += 1
            if i < n and word[i] == HALANT:
                unit += word[i]
                i += 1
            while i < n and (re.match(f'[{MATRA}]', word[i]) or re.match(f'[{MOVED_MARK}]', word[i])
                             or word[i] == '\u0903'):
                unit += word[i]
                i += 1
            out.append(unit)
            continue
        if out:
            out[-1] += char
        else:
            out.append(char)
        i += 1
    return out


def impossible_shapes(word):
    """The two Devanagari shapes that cannot be a word at all, so no word list is needed to see them.

    Both were measured over 43 packs after the 3 Dec repair and neither has a single legitimate hit:
      reph-at-end       a bare र् at the end of a word (वषार्, वाडर्, नसर्). A reph always hangs from the
                        consonant that follows it; at the end of a word there is nothing to hang from.
      matra-before-base an ि that does not follow a consonant (िवशेषण). The ि is a pre-base sign for the
                        font, not for the character order: in Unicode it comes after its consonant, so a
                        word that starts with ि has had the two swapped.
    """
    out = set()
    if word.endswith(REPH):
        out.add('reph-at-end')
    if word.startswith(PRE_BASE_I):
        out.add('matra-before-base')
    else:
        for i, char in enumerate(word):
            if char == PRE_BASE_I and i and not re.match(f'[{CONSONANT}{NUKTA}]', word[i - 1]):
                out.add('matra-before-base')
                break
    return out


def reorder_variants(word):
    """A halant unit one slot out of place inside a word (कनार्टक for कर्नाटक, अथार्त् for अर्थात्).

    Only ONE slot, and only the corrected form being a word in the list, because a wider permutation
    is not damage: a free reordering matched 32 tokens in these 43 books and 28 of them were real Hindi
    words the word list simply does not carry (चबेना, गिनना, हरने, बरसना).
    """
    units = clusters(word)
    n = len(units)
    out = set()
    for i, unit in enumerate(units):
        if HALANT in unit:
            for j in (i - 1, i + 1):
                if 0 <= j < n:
                    moved = units[:]
                    moved.insert(j, moved.pop(i))
                    out.add(''.join(moved))
    out.discard(word)
    return out


def letter_run(text):
    words = WORD_SPAN.findall(text)
    lone = [bool(SINGLE_CONSONANT.match(w)) for w in words]
    return any(a and b for a, b in zip(lone, lone[1:]))


def stands_alone(word, corpus):
    """Does our own text use this token as a word, rather than only as half of one broken word?

    Counting occurrences is not enough: the two places "गे" appears in 43 books are the two places the
    extractor split करेंगे, so the corpus taken as a whole would certify the fault. A word is a token
    that appears after at least two *different* words; "गे" only ever follows "करें".
    """
    return len(corpus.get('after', {}).get(word, ())) >= 2


def word_shapes(text, dictionary, corpus=None):
    """split / moved-mark, both proven against the word list; empty without one.

    `corpus` holds the word counts and the preceding words of our own Hindi packs. It decides the two
    cases an external word list gets wrong, and both were measured, not guessed:
      - a split's second half is never a word in its own right ("करें गे" for करेंगे; "गे" never follows
        anything but "करें" in 43 books). Phrases a child should read as two words — "दो पहर का समय" as
        the meaning of दोपहर, "कि तना मोटी होगी" — have a second half our books use as a word after 117
        and 95 different words, so the dictionary's silence was the dictionary's gap, not our fault.
      - a name is spelled the way our books spell it. "मेहंदी खान" occurs 8 times and "मेंहदी" zero;
        the second is a subtitle list's typo, and moving the anusvara onto it invented a defect.
    """
    found = set()
    if not dictionary:
        return found
    corpus = corpus or {}
    start = f'[{CONSONANT}\\u0905-\\u0914]'   # a word's first letter: a consonant or an independent vowel
    for match in re.finditer(f'(?<![{CONSONANT}\\u0900-\\u097F])({start}[{CONSONANT}\\u0900-\\u0963\\u0966-\\u097F]*) '
                             f'({start}[{CONSONANT}\\u0900-\\u0963\\u0966-\\u097F]*)', text):
        first, second = match.group(1), match.group(2)
        if first == 'और' or len(second) > 3 or (first, second) in PAIR_REFUSE:
            continue
        if not SINGLE_CONSONANT.match(second[0]):
            continue
        if (second in dictionary or stands_alone(second, corpus)) and not SINGLE_CONSONANT.match(second):
            continue
        if letter_run(text):
            break
        joined = first + second
        # न/क/व are words of their own, so only a mark move can prove the join ("इजं न" -> इंजन).
        if second in NEVER_GLUE:
            if move_mark_variants(joined) & dictionary:
                found.add('split')
                break
        elif joined in dictionary or move_mark_variants(joined) & dictionary:
            found.add('split')
            break
    words = corpus.get('words', {})
    for word in WORD_SPAN.findall(text):
        if word in dictionary or not (set(word) & set(MOVED_MARK)):
            continue
        variants = move_mark_variants(word) & dictionary
        if len(variants) != 1:
            continue
        variant = next(iter(variants))
        # Our own books are the authority on how a word or a name is spelled. A spelling they use two or
        # more times, with the "corrected" one used nowhere, is not our extractor's fault.
        if words.get(word, 0) >= 2 and not words.get(variant):
            continue
        found.add('moved-mark')
        break
    for word in WORD_SPAN.findall(text):
        found |= impossible_shapes(word)
        if not dictionary or word in dictionary or len(clusters(word)) < 3:
            continue
        variants = reorder_variants(word) & dictionary
        if len(variants) != 1:
            continue
        variant = next(iter(variants))
        if words.get(word, 0) >= 2 and not words.get(variant):
            continue
        found.add('reordered-cluster')
        break
    return found


def build_corpus(packs):
    """Word counts and preceding words over the packs being scanned.

    Our own authority on how a word or a name is spelled, and on whether a token is a word at all:
    see word_shapes and stands_alone. Shared with tools/text-gate.py so the publish gate measures the
    same thing this scan does.
    """
    words, after = collections.Counter(), {}
    for pack in packs:
        blob = pack if isinstance(pack, dict) else json.load(open(pack, encoding='utf-8'))
        tokens = WORD_SPAN.findall(json.dumps(blob, ensure_ascii=False))
        words.update(tokens)
        for prev, token in zip(tokens, tokens[1:]):
            after.setdefault(token, set()).add(prev)
    return {'words': words, 'after': after}


def strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for item in value.values():
            yield from strings(item)
    elif isinstance(value, list):
        for item in value:
            yield from strings(item)


def anomalies(text, dictionary=None, corpus=None):
    """Which shapes this string carries, if any."""
    found = word_shapes(text, dictionary, corpus)
    if REPLACEMENT in text:
        found.add('replacement')
    if DETACHED_START.search(text) or SPACE_INSIDE.search(text):
        found.add('detached')
    if DOUBLED.search(text):
        found.add('doubled')
    if STRAY_ZERO_WIDTH.search(text):
        found.add('zero-width')
    if REORDERED.search(text):
        found.add('reordered')
    if SPACE_COMMA.search(text) or SPACE_DANDA.search(text) or SPACE_HYPHEN.search(text):
        found.add('spacing')
    if DANDA_MARK.search(text):
        found.add('danda')
    return found


# The fields a child reads. An activity's id, type, tags, gen and src are plumbing and are full of Latin
# letters; only these carry the words the lesson is teaching, so the English-word check looks at them.
CONTENT_KEYS = {'prompt', 'options', 'body', 'text', 'explanation', 'title', 'items', 'pairs', 'points',
                'keyPoints', 'meaning', 'term', 'aka', 'answers', 'context', 'kicker', 'caption',
                'sceneCaption', 'why', 'hook', 'passage', 'steps', 'result'}


def content_texts(value, key=None):
    """Every string under a child-facing field, with the field name it came from."""
    if isinstance(value, str):
        if key in CONTENT_KEYS:
            yield key, value
    elif isinstance(value, dict):
        for k, item in value.items():
            yield from content_texts(item, k)
    elif isinstance(value, list):
        for item in value:
            yield from content_texts(item, key)


def scan_pack(path_or_dict, label, dictionary=None, corpus=None):
    data = path_or_dict
    if isinstance(path_or_dict, str):
        data = json.load(open(path_or_dict))
    rows = []
    for unit in data.get('units', []):
        for chapter in unit.get('chapters', []):
            for lesson in chapter.get('lessons', []):
                hits = []
                for activity in lesson.get('activities', []):
                    for text in strings(activity):
                        shapes = anomalies(text, dictionary, corpus)
                        if shapes:
                            hits.append({'activity': activity.get('id') or activity.get('type'),
                                         'shapes': sorted(shapes), 'text': text[:300]})
                for activity in lesson.get('activities', []):
                    for field, text in content_texts(activity):
                        if LATIN_WORD.search(text):
                            hits.append({'activity': activity.get('id') or activity.get('type'),
                                         'shapes': ['latin'], 'text': text[:300]})
                if hits:
                    rows.append({'book': label, 'lesson': lesson.get('id'), 'hits': hits})
    return rows


def scan_glossary(data, label, dictionary=None, corpus=None):
    """The pack's own glossary — what the child sees in "शब्द देखिए" — is a separate file and was not
    being measured, so a stale term kept its broken spelling while the scan read zero.

    A term's `src.ev` quote is provenance, not content: the popover renders only the chapter and page
    (`public/engine/core/glossary.js`), so a broken quote is reported apart instead of counted as a
    lesson a child cannot read. The quote still has to be fixed at the source; it is just not a child's
    reading text.
    """
    rows, provenance = [], []
    for term in (data or {}).get('terms', []):
        visible = [term.get('term'), term.get('meaning')] + list(term.get('aka') or [])
        for text in visible:
            for piece in strings(text):
                shapes = anomalies(piece, dictionary, corpus)
                if shapes:
                    rows.append({'activity': 'glossary: ' + str(term.get('term')), 'shapes': sorted(shapes),
                                 'text': piece[:300]})
        for entry in term.get('src') or []:
            for piece in strings(entry.get('ev') if isinstance(entry, dict) else None):
                shapes = anomalies(piece, dictionary, corpus)
                if shapes:
                    provenance.append({'term': term.get('term'), 'shapes': sorted(shapes),
                                       'text': piece[:160]})
    if rows:
        return [{'book': label, 'lesson': 'glossary', 'hits': rows}], provenance
    return [], provenance


def fetch_live(book):
    url = f'https://hooty.org/content/packs/{book}/pack.json?x={os.urandom(3).hex()}'
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64)'})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.loads(response.read())


def fetch_live_glossary(book):
    url = f'https://hooty.org/content/packs/{book}/glossary.json?x={os.urandom(3).hex()}'
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64)'})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return json.loads(response.read())
    except Exception:
        return {}


def self_test(dictionary):
    """Prove the scanner still sees each shape, so a green run cannot mean a blind check.

    The reorder cases are the #201 family measured in the 2 Dec pass (वषार् taught as the chapter
    title of hindi-g7 ch7, िवशेषण as the *correct* option in hindi-g7 ch3 wordlab). The negatives
    are real Hindi words that a free letter permutation would have flagged, so the narrow rule stays
    narrow.
    """
    cases = [
        ('वषार्-बहार आने पर मन उत्साहित होता है।', dictionary, 'reph-at-end', True),
        ('एक बड़े से वाडर् में पलंग लगे थे।', dictionary, 'reph-at-end', True),
        ('िवशेषण की जगह विशेषण', dictionary, 'matra-before-base', True),
        ('कनार्टक संगीत शैली', dictionary, 'reordered-cluster', True),
        ('वर्षा एक अद्भुत अनोखी प्राकृतिक घटना है।', dictionary, 'reph-at-end', False),
        ('एक बड़े से वार्ड में कई पलंग लगे थे।', dictionary, 'matra-before-base', False),
        ('कर्नाटक संगीत', dictionary, 'reordered-cluster', False),
        ('यह गिनना आसान है।', dictionary, 'reordered-cluster', False),
        ('वे हरने को तैयार थे।', dictionary, 'reordered-cluster', False),
        ('पढ़िए और चिड़िया देखिए।', dictionary, 'matra-before-base', False),
    ]
    bad = 0
    for text, dic, shape, expected in cases:
        got = shape in anomalies(text, dic, None)
        if got != expected:
            bad += 1
            print(f'  SELF-TEST FAIL: expected {shape}={"seen" if expected else "quiet"}, '
                  f'got {"seen" if got else "quiet"}: {text}')
    print(f'self-test: {len(cases) - bad}/{len(cases)} cases pass')
    return 1 if bad else 0


def main():
    args = sys.argv[1:]
    live = '--live' in args
    out = None
    if '--json' in args:
        out = args[args.index('--json') + 1]
    dictionary = set()
    dict_path = args[args.index('--dict') + 1] if '--dict' in args else f'{ROOT}/work/qa/hindi-words.txt'
    if os.path.exists(dict_path):
        for line in open(dict_path, encoding='utf-8'):
            word = line.strip().split()[0] if line.strip() else ''
            if word:
                dictionary.add(word)
    if not dictionary:
        # Without the word list, split and moved-mark cannot be proven, and this scan used to print
        # "nothing to fix" over a catalogue that had seven damaged lessons in it (30 Nov). A measuring
        # tool that cannot see must not answer green: exit 2 and name the command that builds the list.
        print(f'Devanagari scan CANNOT RUN: no word list at {dict_path}')
        print('  split and moved-mark need it; without it this scan would read green over damage.')
        print('  build it with: sh tools/hindi-words.sh')
        sys.exit(2)
    if '--self-test' in args:
        sys.exit(self_test(dictionary))
    only = None
    if '--book' in args:
        only = args[args.index('--book') + 1]

    if live:
        books = [only] if only else [f'hindi-g{i}' for i in range(1, 11)]
        packs = {book: fetch_live(book) for book in books}
        glossaries = {book: fetch_live_glossary(book) for book in books}
        source = 'live site'
    else:
        paths = sorted(glob.glob(f'{ROOT}/public/content/packs/hindi-*/pack.json'))
        if only:
            paths = [p for p in paths if f'/{only}/' in p]
        packs = {os.path.basename(os.path.dirname(p)): p for p in paths}
        glossaries = {book: json.load(open(f'{ROOT}/public/content/packs/{book}/glossary.json'))
                      for book in packs
                      if os.path.exists(f'{ROOT}/public/content/packs/{book}/glossary.json')}
        source = 'local packs'

    corpus = build_corpus(packs.values())

    all_rows = []
    per_book = {}
    provenance = []
    for book, pack in sorted(packs.items()):
        rows, prov = scan_glossary(glossaries.get(book), book, dictionary, corpus)
        rows = scan_pack(pack, book, dictionary, corpus) + rows
        all_rows.extend(rows)
        per_book[book] = rows
        if prov:
            provenance.extend({'book': book, **row} for row in prov)
    for book, gloss in sorted(glossaries.items()):
        if book not in packs:
            rows, prov = scan_glossary(gloss, book, dictionary, corpus)
            all_rows.extend(rows)
            per_book[book] = rows
            if prov:
                provenance.extend({'book': book, **row} for row in prov)

    print(f'Devanagari scan of the {source} (word list {len(dictionary)} words'
          f'{'' if dictionary else ', NOT FOUND — split/moved-mark not checked'}):')
    if not all_rows:
        print('  nothing to fix.')
    for book, rows in per_book.items():
        if rows:
            shapes = {}
            for row in rows:
                for hit in row['hits']:
                    for shape in hit['shapes']:
                        shapes[shape] = shapes.get(shape, 0) + 1
            detail = ', '.join(f'{k} {v}' for k, v in sorted(shapes.items()))
            print(f'  {book:11} {len(rows):>2} lessons  {detail}')
    lessons = len({(row["book"], row["lesson"]) for row in all_rows})
    total = len(all_rows)
    print(f'  total: {total} lessons carry unreadable Devanagari' if total else '  total: 0 lessons')

    if total:
        example = all_rows[0]
        print(f'  example: {example["book"]}/{example["lesson"]} — {example["hits"][0]["text"][:90]!r}')
    if provenance:
        print(f'  provenance quotes (a page reference, never shown to a child): {len(provenance)}')
        for row in provenance[:8]:
            print(f'    {row["book"]} {row["term"]!r}: {row["text"][:70]!r}')
    if out:
        json.dump(all_rows, open(out, 'w'), ensure_ascii=False, indent=1)
        print(f'  written to {out}')
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    main()

